import { v4 as uuidv4 } from 'uuid';
import { collectAssetsForOffer } from './assetCollector.js';
import { fetchOffersCatalog } from './catalogClient.js';
import { classifyAssetsWithGemini } from './geminiClassifier.js';
import { isGoogleDriveConfigured, uploadApprovedBatchToDrive } from './googleDriveService.js';
import {
  getBatchById,
  loadState,
  markOffersProcessed,
  recordDriveHistory,
  resetProcessedCycle,
  saveState,
  upsertBatch,
} from './store.js';
import {
  isTelegramConfigured,
  sendBatchToTelegram,
  sendTelegramNotice,
} from './telegramService.js';
import { BatchOfferSummary, CatalogOffer, DailyBatch, OfferAsset } from './types.js';

export interface CollectBatchOptions {
  category?: string;
  offerId?: string;
  limit?: number;
  sendToTelegram?: boolean;
  trigger?: DailyBatch['trigger'];
}

function getPolandDateLabel(): string {
  try {
    return new Intl.DateTimeFormat('sv-SE', {
      timeZone: 'Europe/Warsaw',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

export async function collectDailyBatch(options: CollectBatchOptions = {}): Promise<DailyBatch> {
  const limit = Math.max(1, Math.min(options.limit || Number(process.env.DAILY_BATCH_LIMIT || 8), 25));
  const catalog = await fetchOffersCatalog(options.category);
  const state = await loadState();
  state.lastCatalogSyncAt = new Date().toISOString();
  if (options.trigger === 'cron-1200') {
    state.lastCronRunAt = new Date().toISOString();
  }

  let selectedOffers: CatalogOffer[] = [];
  if (options.offerId) {
    selectedOffers = catalog.offers.filter((o) => o.id === options.offerId);
  } else {
    const processedSet = new Set(state.processedOfferIds);
    let pendingOffers = catalog.offers.filter((o) => !processedSet.has(o.id));
    if (pendingOffers.length === 0 && catalog.offers.length > 0 && !options.category) {
      await resetProcessedCycle();
      pendingOffers = catalog.offers;
    }
    selectedOffers = pendingOffers.slice(0, limit);
  }

  const offerSummaries: BatchOfferSummary[] = [];
  const rawAssets: OfferAsset[] = [];

  for (const offer of selectedOffers) {
    const collected = await collectAssetsForOffer(offer);
    offerSummaries.push({
      offerId: offer.id,
      offerName: offer.name,
      category: offer.category,
      bankName: collected.bankName,
      partnerUrl: offer.url,
      resolvedLandingUrl: collected.resolvedLandingUrl,
      campaignActive: collected.campaignActive,
      httpStatus: collected.httpStatus,
      requiresManualScreenshot: collected.requiresManualScreenshot,
      assetsCount: collected.assets.length,
      note: collected.note,
    });
    rawAssets.push(...collected.assets);
  }

  const classifiedAssets = await classifyAssetsWithGemini(rawAssets);
  for (const summary of offerSummaries) {
    summary.assetsCount = classifiedAssets.filter((a) => a.offerId === summary.offerId).length;
  }

  const categoriesIncluded = Array.from(new Set(selectedOffers.map((o) => o.category)));

  let batch: DailyBatch = {
    id: `batch-${getPolandDateLabel()}-${uuidv4().slice(0, 6)}`,
    dateLabel: getPolandDateLabel(),
    createdAt: new Date().toISOString(),
    trigger: options.trigger || 'manual-ui',
    status: 'draft',
    categoriesIncluded,
    offers: offerSummaries,
    assets: classifiedAssets,
  };

  await saveState(state);
  await upsertBatch(batch);

  if (options.sendToTelegram && isTelegramConfigured() && batch.assets.length > 0) {
    try {
      batch = await sendBatchToTelegram(batch);
      await upsertBatch(batch);
    } catch (err) {
      batch.errorMessage = `Błąd wysyłki na Telegrama: ${(err as Error).message}`;
      await upsertBatch(batch);
    }
  }

  return batch;
}

export async function approveAndUploadBatch(batchId: string): Promise<DailyBatch> {
  const batch = await getBatchById(batchId);
  if (!batch) {
    throw new Error(`Nie znaleziono paczki: ${batchId}`);
  }

  if (!isGoogleDriveConfigured()) {
    throw new Error('Google Service Account nie jest jeszcze skonfigurowany w zmiennych środowiskowych.');
  }

  batch.status = 'approved_uploading';
  batch.errorMessage = undefined;
  await upsertBatch(batch);

  try {
    const result = await uploadApprovedBatchToDrive(batch);
    batch.driveResult = result;
    batch.status = result.failedCount > 0 && result.uploadedCount === 0 ? 'failed' : 'completed';
    if (result.errors.length > 0) {
      batch.errorMessage = result.errors.join(' | ');
    }

    await upsertBatch(batch);
    await recordDriveHistory(result);
    await markOffersProcessed(batch.offers.map((o) => o.offerId));

    if (isTelegramConfigured()) {
      await sendTelegramNotice(
        [
          `✅ Paczka ${batch.dateLabel} zapisana na Google Drive!`,
          `📤 Wgrano plików: ${result.uploadedCount} · Pominięto (odrzucone): ${result.skippedCount}`,
          result.failedCount > 0 ? `⚠️ Błędy przy ${result.failedCount} plikach.` : '',
          `📁 Link do folderu: ${result.folderUrl}`,
        ]
          .filter(Boolean)
          .join('\n')
      );
    }

    return batch;
  } catch (err) {
    batch.status = 'failed';
    batch.errorMessage = (err as Error).message;
    await upsertBatch(batch);

    if (isTelegramConfigured()) {
      await sendTelegramNotice(`❌ Błąd wysyłki paczki ${batch.dateLabel} na Google Drive: ${batch.errorMessage}`);
    }
    throw err;
  }
}
