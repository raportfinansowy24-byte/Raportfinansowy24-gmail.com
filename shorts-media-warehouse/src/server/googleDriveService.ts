import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { fetchAssetBytes } from './assetCollector.js';
import { getUploadsDir } from './store.js';
import { DailyBatch, DriveUploadLog } from './types.js';

const DEFAULT_ROOT_FOLDER_ID = '10XLTEtkBiJzynNXAvUPqSIb6ZzUr6Bch';
const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive';

let cachedToken: { accessToken: string; expiresAtMs: number } | null = null;

function base64UrlEncode(input: Buffer | string): string {
  const buf = typeof input === 'string' ? Buffer.from(input, 'utf-8') : input;
  return buf
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

export function getGoogleDriveFolderId(): string {
  return (process.env.GOOGLE_DRIVE_FOLDER_ID || DEFAULT_ROOT_FOLDER_ID).trim() || DEFAULT_ROOT_FOLDER_ID;
}

export function isGoogleDriveConfigured(): boolean {
  const email = (process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || '').trim();
  const key = (process.env.GOOGLE_PRIVATE_KEY || '').trim();
  return Boolean(email && key && key.includes('BEGIN') && key.includes('PRIVATE KEY'));
}

export async function getServiceAccountAccessToken(): Promise<string> {
  if (cachedToken && Date.now() < cachedToken.expiresAtMs - 60_000) {
    return cachedToken.accessToken;
  }

  const email = (process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || '').trim();
  const rawKey = (process.env.GOOGLE_PRIVATE_KEY || '').trim();
  if (!email || !rawKey) {
    throw new Error('Brak GOOGLE_SERVICE_ACCOUNT_EMAIL lub GOOGLE_PRIVATE_KEY w zmiennych środowiskowych.');
  }

  const privateKey = rawKey.replace(/\\n/g, '\n');
  const nowSec = Math.floor(Date.now() / 1000);

  const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const payload = base64UrlEncode(
    JSON.stringify({
      iss: email,
      scope: DRIVE_SCOPE,
      aud: 'https://oauth2.googleapis.com/token',
      iat: nowSec,
      exp: nowSec + 3600,
    })
  );

  const signingInput = `${header}.${payload}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(signingInput);
  signer.end();
  const signature = base64UrlEncode(signer.sign(privateKey));
  const assertion = `${signingInput}.${signature}`;

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }).toString(),
    signal: AbortSignal.timeout(12000),
  });

  if (!tokenRes.ok) {
    const errBody = await tokenRes.text();
    throw new Error(`Błąd autoryzacji Google Service Account (HTTP ${tokenRes.status}): ${errBody.slice(0, 200)}`);
  }

  const tokenData = (await tokenRes.json()) as { access_token: string; expires_in?: number };
  cachedToken = {
    accessToken: tokenData.access_token,
    expiresAtMs: Date.now() + (tokenData.expires_in || 3600) * 1000,
  };
  return cachedToken.accessToken;
}

function escapeDriveQueryValue(val: string): string {
  return val.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

async function ensureDriveFolder(
  accessToken: string,
  name: string,
  parentId: string
): Promise<string> {
  const q = `name = '${escapeDriveQueryValue(name)}' and '${escapeDriveQueryValue(parentId)}' in parents and mimeType = 'application/vnd.google-apps.folder' and trashed = false`;
  const searchUrl = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id,name)&supportsAllDrives=true&includeItemsFromAllDrives=true`;

  const searchRes = await fetch(searchUrl, {
    headers: { Authorization: `Bearer ${accessToken}` },
    signal: AbortSignal.timeout(10000),
  });

  if (searchRes.ok) {
    const found = (await searchRes.json()) as { files?: Array<{ id: string; name: string }> };
    if (found.files && found.files.length > 0) {
      return found.files[0].id;
    }
  }

  const createRes = await fetch('https://www.googleapis.com/drive/v3/files?supportsAllDrives=true', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name,
      mimeType: 'application/vnd.google-apps.folder',
      parents: [parentId],
    }),
    signal: AbortSignal.timeout(10000),
  });

  if (!createRes.ok) {
    const errText = await createRes.text();
    throw new Error(`Nie udało się utworzyć folderu "${name}" na Google Drive (HTTP ${createRes.status}): ${errText.slice(0, 200)}`);
  }

  const created = (await createRes.json()) as { id: string };
  return created.id;
}

async function uploadMultipartToDrive(
  accessToken: string,
  parentId: string,
  fileName: string,
  mimeType: string,
  fileBuffer: Buffer
): Promise<{ id: string; webViewLink?: string }> {
  const boundary = `shorts_media_${crypto.randomBytes(12).toString('hex')}`;
  const metadata = JSON.stringify({
    name: fileName,
    parents: [parentId],
  });

  const head = Buffer.from(
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadata}\r\n--${boundary}\r\nContent-Type: ${mimeType}\r\n\r\n`,
    'utf-8'
  );
  const tail = Buffer.from(`\r\n--${boundary}--\r\n`, 'utf-8');
  const body = Buffer.concat([head, fileBuffer, tail]);

  const res = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink&supportsAllDrives=true',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
        'Content-Length': String(body.byteLength),
      },
      body,
      signal: AbortSignal.timeout(25000),
    }
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Błąd wysyłki pliku ${fileName} (HTTP ${res.status}): ${errText.slice(0, 180)}`);
  }

  return (await res.json()) as { id: string; webViewLink?: string };
}

function cleanFolderName(raw: string): string {
  return raw
    .replace(/[/\\:*?"<>|]/g, '_')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 65) || 'Oferta';
}

export async function uploadApprovedBatchToDrive(batch: DailyBatch): Promise<DriveUploadLog> {
  const rootFolderId = getGoogleDriveFolderId();
  const accessToken = await getServiceAccountAccessToken();

  const dateFolderId = await ensureDriveFolder(accessToken, batch.dateLabel, rootFolderId);
  const categoryFolders = new Map<string, string>();
  const offerFolders = new Map<string, string>();
  const writtenInfoOffers = new Set<string>();

  const keptAssets = batch.assets.filter((a) => a.decision !== 'discarded');
  const skippedCount = batch.assets.length - keptAssets.length;
  let uploadedCount = 0;
  let failedCount = 0;
  const errors: string[] = [];

  for (const asset of keptAssets) {
    try {
      let categoryFolderId = categoryFolders.get(asset.category);
      if (!categoryFolderId) {
        categoryFolderId = await ensureDriveFolder(accessToken, cleanFolderName(asset.category), dateFolderId);
        categoryFolders.set(asset.category, categoryFolderId);
      }

      const offerFolderKey = `${asset.category}::${asset.offerId}`;
      let offerFolderId = offerFolders.get(offerFolderKey);
      if (!offerFolderId) {
        const folderTitle = cleanFolderName(`${asset.bankName} - ${asset.offerName}`);
        offerFolderId = await ensureDriveFolder(accessToken, folderTitle, categoryFolderId);
        offerFolders.set(offerFolderKey, offerFolderId);
      }

      if (!writtenInfoOffers.has(asset.offerId)) {
        const offerSummary = batch.offers.find((o) => o.offerId === asset.offerId);
        if (offerSummary) {
          const infoText = [
            `Oferta: ${offerSummary.offerName}`,
            `Bank / Partner: ${offerSummary.bankName}`,
            `Kategoria: ${offerSummary.category}`,
            `Link partnerski: ${offerSummary.partnerUrl}`,
            `Strona docelowa: ${offerSummary.resolvedLandingUrl || offerSummary.partnerUrl}`,
            `Data paczki: ${batch.dateLabel}`,
          ].join('\n');
          await uploadMultipartToDrive(
            accessToken,
            offerFolderId,
            'oferta_link.txt',
            'text/plain; charset=utf-8',
            Buffer.from(infoText, 'utf-8')
          );
        }
        writtenInfoOffers.add(asset.offerId);
      }

      let fileBuffer: Buffer | null = null;
      let mimeType = asset.mimeType;

      if (asset.localUploadFile) {
        const fullPath = path.join(getUploadsDir(), path.basename(asset.localUploadFile));
        fileBuffer = await fs.readFile(fullPath);
      } else {
        const fetched = await fetchAssetBytes(asset.sourceUrl);
        if (fetched) {
          fileBuffer = fetched.buffer;
          mimeType = fetched.mimeType;
        }
      }

      if (!fileBuffer) {
        failedCount += 1;
        errors.push(`Nie udało się pobrać pliku ${asset.fileName}`);
        continue;
      }

      const uploaded = await uploadMultipartToDrive(
        accessToken,
        offerFolderId,
        asset.fileName,
        mimeType,
        fileBuffer
      );

      asset.uploadedToDrive = true;
      asset.driveFileId = uploaded.id;
      asset.driveWebViewLink = uploaded.webViewLink;
      uploadedCount += 1;
    } catch (err) {
      failedCount += 1;
      errors.push(`${asset.fileName}: ${(err as Error).message}`);
    }
  }

  return {
    batchId: batch.id,
    batchDate: batch.dateLabel,
    folderId: dateFolderId,
    folderUrl: `https://drive.google.com/drive/folders/${dateFolderId}`,
    uploadedCount,
    skippedCount,
    failedCount,
    completedAt: new Date().toISOString(),
    errors: errors.slice(0, 10),
  };
}
