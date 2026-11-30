import * as cheerio from 'cheerio';
import net from 'net';
import { v4 as uuidv4 } from 'uuid';
import { AssetKind, CatalogOffer, OfferAsset } from './types.js';

const USER_AGENT =
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36';

const MAX_DOWNLOAD_BYTES = 12 * 1024 * 1024; // 12 MB
const MIN_IMAGE_BYTES = 900; // odrzucamy piksele śledzące 1x1 i puste ikony

const KNOWN_BANKS = [
  'PKO Bank Polski',
  'PKO BP',
  'Bank Pekao',
  'Pekao',
  'mBank',
  'ING Bank Śląski',
  'ING',
  'Santander',
  'Bank Millennium',
  'Millennium',
  'VeloBank',
  'Alior Bank',
  'BNP Paribas',
  'Citi Handlowy',
  'Credit Agricole',
  'Revolut',
  'Nest Bank',
  'BOŚ Bank',
  'Smartney',
  'Provident',
  'Wonga',
  'Vivus',
  'Kuki',
  'Finbo',
  'Avior',
  'Rankomat',
  'Mubi',
];

export function inferBankName(offerName: string, landingUrl?: string): string {
  const lower = offerName.toLowerCase();
  for (const bank of KNOWN_BANKS) {
    if (lower.includes(bank.toLowerCase())) {
      return bank;
    }
  }
  if (landingUrl) {
    try {
      const host = new URL(landingUrl).hostname.replace(/^www\./, '');
      const root = host.split('.')[0];
      if (root && root.length >= 2) {
        return root.charAt(0).toUpperCase() + root.slice(1);
      }
    } catch {
      // ignore invalid URL
    }
  }
  return offerName.split(/[–\-:|]/)[0]?.trim() || 'Instytucja Finansowa';
}

export function isSafePublicUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return false;
    }
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      host === '0.0.0.0' ||
      host === '::1'
    ) {
      return false;
    }

    const ipVersion = net.isIP(host);
    if (ipVersion === 4) {
      const octets = host.split('.').map(Number);
      if (
        octets[0] === 10 ||
        octets[0] === 127 ||
        (octets[0] === 169 && octets[1] === 254) ||
        (octets[0] === 192 && octets[1] === 168) ||
        (octets[0] === 172 && octets[1] >= 16 && octets[1] <= 31)
      ) {
        return false;
      }
    } else if (ipVersion === 6) {
      if (host.startsWith('fc') || host.startsWith('fd') || host.startsWith('fe80')) {
        return false;
      }
    }
    return true;
  } catch {
    return false;
  }
}

export interface RedirectResolution {
  active: boolean;
  finalUrl: string;
  httpStatus: number;
  html?: string;
  note?: string;
}

export async function resolveOfferLandingPage(startUrl: string): Promise<RedirectResolution> {
  if (!isSafePublicUrl(startUrl)) {
    return {
      active: false,
      finalUrl: startUrl,
      httpStatus: 400,
      note: 'Niedozwolony lub nieprawidłowy adres URL oferty.',
    };
  }

  let currentUrl = startUrl;
  let lastStatus = 0;

  for (let hop = 0; hop < 8; hop += 1) {
    try {
      const response = await fetch(currentUrl, {
        method: 'GET',
        redirect: 'manual',
        headers: {
          'User-Agent': USER_AGENT,
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'pl-PL,pl;q=0.9,en-US;q=0.7',
        },
        signal: AbortSignal.timeout(12000),
      });

      lastStatus = response.status;

      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location');
        if (!location) {
          break;
        }
        const nextUrl = new URL(location, currentUrl).toString();
        if (!isSafePublicUrl(nextUrl)) {
          return {
            active: false,
            finalUrl: currentUrl,
            httpStatus: 403,
            note: 'Przekierowanie prowadziło na niedozwolony adres wewnętrzny.',
          };
        }
        currentUrl = nextUrl;
        continue;
      }

      if (response.status === 409 || response.status === 410 || response.status === 404) {
        return {
          active: false,
          finalUrl: currentUrl,
          httpStatus: response.status,
          note: `Kampania wygasła lub niedostępna (HTTP ${response.status}).`,
        };
      }

      const contentType = (response.headers.get('content-type') || '').toLowerCase();
      if (response.ok && (contentType.includes('text/html') || contentType.includes('application/xhtml'))) {
        const html = await response.text();
        return {
          active: true,
          finalUrl: currentUrl,
          httpStatus: response.status,
          html,
        };
      }

      return {
        active: response.status >= 200 && response.status < 400,
        finalUrl: currentUrl,
        httpStatus: response.status,
        note: response.status === 403
          ? 'Strona banku blokuje automatyczne pobieranie (HTTP 403) — wymagany ręczny zrzut lub MCP.'
          : `Zakończono na HTTP ${response.status}.`,
      };
    } catch (err) {
      return {
        active: hop > 0,
        finalUrl: currentUrl,
        httpStatus: lastStatus || 504,
        note: `Nie udało się pobrać strony docelowej: ${(err as Error).message}`,
      };
    }
  }

  return {
    active: true,
    finalUrl: currentUrl,
    httpStatus: lastStatus || 200,
    note: 'Osiągnięto limit przekierowań — zapisano ostatni adres docelowy.',
  };
}

export interface CandidateAsset {
  url: string;
  hintKind: AssetKind;
  contextText: string;
}

export function extractCandidateAssetsFromHtml(html: string, baseUrl: string): CandidateAsset[] {
  const $ = cheerio.load(html);
  const seen = new Set<string>();
  const candidates: CandidateAsset[] = [];

  const pushCandidate = (rawSrc: string | undefined, hintKind: AssetKind, contextText: string) => {
    if (!rawSrc) return;
    const trimmed = rawSrc.trim();
    if (!trimmed || trimmed.startsWith('data:') || trimmed.startsWith('javascript:')) return;
    try {
      const resolved = new URL(trimmed, baseUrl).toString();
      if (!isSafePublicUrl(resolved)) return;
      const lower = resolved.toLowerCase();
      if (
        lower.includes('facebook.com/tr') ||
        lower.includes('google-analytics.com') ||
        lower.includes('doubleclick.net') ||
        lower.includes('googletagmanager.com') ||
        lower.includes('pixel') ||
        lower.includes('1x1')
      ) {
        return;
      }
      if (seen.has(resolved)) return;
      seen.add(resolved);
      candidates.push({ url: resolved, hintKind, contextText: contextText.slice(0, 140) });
    } catch {
      // ignore invalid URLs
    }
  };

  // 1. OpenGraph / Twitter hero promo images
  pushCandidate($('meta[property="og:image"]').attr('content'), 'og_image', 'og:image');
  pushCandidate($('meta[property="og:image:secure_url"]').attr('content'), 'og_image', 'og:image:secure_url');
  pushCandidate($('meta[name="twitter:image"]').attr('content'), 'og_image', 'twitter:image');

  // 2. High-res icons & logos
  $('link[rel*="apple-touch-icon"], link[rel="icon"], link[rel="shortcut icon"]').each((_, el) => {
    pushCandidate($(el).attr('href'), 'logo', $(el).attr('rel') || 'site-icon');
  });

  // 3. Header / Nav logos first
  $('header img, nav img, [class*="logo"] img, img[alt*="logo" i], img[src*="logo" i]').each((_, el) => {
    const src = $(el).attr('src') || $(el).attr('data-src');
    pushCandidate(src, 'logo', $(el).attr('alt') || 'header-logo');
  });

  // 4. Hero & promo banners
  $('img, source[srcset]').each((_, el) => {
    const tag = el.tagName?.toLowerCase();
    let src = tag === 'source' ? $(el).attr('srcset')?.split(',')[0]?.trim().split(' ')[0] : ($(el).attr('src') || $(el).attr('data-src') || $(el).attr('data-lazy-src'));
    const alt = $(el).attr('alt') || $(el).attr('class') || '';
    const altLower = alt.toLowerCase();
    let kind: AssetKind = 'promo_card';
    if (altLower.includes('hero') || altLower.includes('kv') || altLower.includes('main')) {
      kind = 'hero';
    } else if (altLower.includes('banner') || altLower.includes('promo') || altLower.includes('bonus')) {
      kind = 'banner';
    } else if (altLower.includes('logo')) {
      kind = 'logo';
    }
    pushCandidate(src, kind, alt || 'page-image');
  });

  // 5. Promotional PDF / info sheets
  $('a[href$=".pdf"], a[href*=".pdf?"]').each((_, el) => {
    const text = $(el).text().trim();
    if (text.length > 0 && (text.toLowerCase().includes('regulamin') || text.toLowerCase().includes('karta') || text.toLowerCase().includes('promocj'))) {
      pushCandidate($(el).attr('href'), 'sheet', text);
    }
  });

  return candidates.slice(0, 18);
}

function guessExtensionFromMime(mimeType: string, fallbackUrl: string): string {
  const mime = mimeType.toLowerCase();
  if (mime.includes('png')) return 'png';
  if (mime.includes('jpeg') || mime.includes('jpg')) return 'jpg';
  if (mime.includes('webp')) return 'webp';
  if (mime.includes('svg')) return 'svg';
  if (mime.includes('pdf')) return 'pdf';
  if (mime.includes('gif')) return 'gif';
  if (mime.includes('icon')) return 'ico';
  const match = fallbackUrl.split('?')[0].match(/\.([a-zA-Z0-9]{2,5})$/);
  return match ? match[1].toLowerCase() : 'png';
}

function sanitizeSlug(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40) || 'asset';
}

export interface FetchedAssetBinary {
  buffer: Buffer;
  mimeType: string;
  sizeBytes: number;
}

export async function fetchAssetBytes(url: string): Promise<FetchedAssetBinary | null> {
  if (!isSafePublicUrl(url)) return null;

  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'image/avif,image/webp,image/apng,image/svg+xml,image/*,application/pdf;q=0.8,*/*;q=0.5',
      },
      signal: AbortSignal.timeout(10000),
    });

    if (!res.ok) return null;

    const contentType = (res.headers.get('content-type') || 'application/octet-stream').split(';')[0].trim().toLowerCase();
    const isAllowedMime =
      contentType.startsWith('image/') ||
      contentType === 'application/pdf';

    if (!isAllowedMime) return null;

    const arrayBuf = await res.arrayBuffer();
    if (arrayBuf.byteLength > MAX_DOWNLOAD_BYTES) return null;
    if (contentType !== 'image/svg+xml' && arrayBuf.byteLength < MIN_IMAGE_BYTES) return null;

    return {
      buffer: Buffer.from(arrayBuf),
      mimeType: contentType,
      sizeBytes: arrayBuf.byteLength,
    };
  } catch {
    return null;
  }
}

export async function collectAssetsForOffer(offer: CatalogOffer): Promise<{
  bankName: string;
  resolvedLandingUrl: string;
  campaignActive: boolean;
  httpStatus: number;
  requiresManualScreenshot: boolean;
  note?: string;
  assets: OfferAsset[];
}> {
  const resolution = await resolveOfferLandingPage(offer.url);
  const bankName = inferBankName(offer.name, resolution.finalUrl);

  if (!resolution.active) {
    return {
      bankName,
      resolvedLandingUrl: resolution.finalUrl,
      campaignActive: false,
      httpStatus: resolution.httpStatus,
      requiresManualScreenshot: false,
      note: resolution.note,
      assets: [],
    };
  }

  if (!resolution.html) {
    return {
      bankName,
      resolvedLandingUrl: resolution.finalUrl,
      campaignActive: true,
      httpStatus: resolution.httpStatus,
      requiresManualScreenshot: true,
      note: resolution.note || 'Strona wymaga renderowania JS lub ręcznego zrzutu 9:16.',
      assets: [],
    };
  }

  const candidates = extractCandidateAssetsFromHtml(resolution.html, resolution.finalUrl);
  const verifiedAssets: OfferAsset[] = [];

  for (let i = 0; i < candidates.length && verifiedAssets.length < 6; i += 1) {
    const candidate = candidates[i];
    const probe = await fetchAssetBytes(candidate.url);
    if (!probe) continue;

    const ext = guessExtensionFromMime(probe.mimeType, candidate.url);
    const bankSlug = sanitizeSlug(bankName);
    const kindSlug = sanitizeSlug(candidate.hintKind);

    verifiedAssets.push({
      id: uuidv4(),
      offerId: offer.id,
      offerName: offer.name,
      category: offer.category,
      bankName,
      kind: candidate.hintKind,
      decision: 'pending',
      sourceUrl: candidate.url,
      mimeType: probe.mimeType,
      fileName: `${bankSlug}_${kindSlug}_${i + 1}.${ext}`,
      sizeBytes: probe.sizeBytes,
      aiScore: candidate.hintKind === 'og_image' || candidate.hintKind === 'logo' ? 80 : 65,
      aiNote: candidate.contextText || 'Wykryto na stronie docelowej oferty',
    });
  }

  return {
    bankName,
    resolvedLandingUrl: resolution.finalUrl,
    campaignActive: true,
    httpStatus: resolution.httpStatus,
    requiresManualScreenshot: verifiedAssets.length === 0,
    note: verifiedAssets.length === 0 ? 'Brak bezpośrednich grafik w HTML — zalecany zrzut 9:16.' : undefined,
    assets: verifiedAssets,
  };
}
