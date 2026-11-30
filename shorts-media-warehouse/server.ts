import cors from 'cors';
import express from 'express';
import fs from 'fs/promises';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { fetchAssetBytes, isSafePublicUrl } from './src/server/assetCollector.js';
import { approveAndUploadBatch, collectDailyBatch } from './src/server/batchEngine.js';
import { DEFAULT_CATEGORIES, fetchOffersCatalog } from './src/server/catalogClient.js';
import { getGoogleDriveFolderId, isGoogleDriveConfigured } from './src/server/googleDriveService.js';
import {
  getBatchById,
  getUploadsDir,
  loadState,
  resetProcessedCycle,
  updateAssetDecision,
  upsertBatch,
} from './src/server/store.js';
import {
  answerTelegramCallback,
  isTelegramConfigured,
  sendBatchToTelegram,
  sendTelegramNotice,
  updateTelegramAssetButtons,
  updateTelegramSummaryButtons,
  verifyTelegramWebhookAuth,
} from './src/server/telegramService.js';
import { IntegrationStatus, OfferAsset } from './src/server/types.js';

function maskEmail(email: string): string | null {
  const trimmed = email.trim();
  if (!trimmed || !trimmed.includes('@')) return null;
  const [user, domain] = trimmed.split('@');
  return `${user.slice(0, 6)}***@${domain}`;
}

export function getIntegrationStatus(): IntegrationStatus {
  const raportApiUrl = (
    process.env.RAPORT_API_BASE_URL ||
    'https://ais-pre-wcica52vlfxdydssgpt4n7-970396927092.europe-west2.run.app'
  ).trim();

  return {
    raportApiConfigured: Boolean(raportApiUrl),
    raportApiUrl,
    geminiConfigured: Boolean((process.env.GEMINI_API_KEY || '').trim()),
    telegramConfigured: isTelegramConfigured(),
    telegramWebhookSecretSet: Boolean((process.env.TELEGRAM_WEBHOOK_SECRET || '').trim()),
    googleDriveConfigured: isGoogleDriveConfigured(),
    googleDriveFolderId: getGoogleDriveFolderId(),
    serviceAccountEmailPreview: maskEmail(process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || ''),
    cronSecretSet: Boolean((process.env.CRON_SECRET || '').trim()),
  };
}

export async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  const PORT = process.env.PORT ? Number(process.env.PORT) : 3000;

  app.use(cors());
  app.use(express.json({ limit: '15mb' }));

  app.get(['/health', '/api/health'], (_req, res) => {
    res.json({ status: 'healthy', timestamp: new Date().toISOString() });
  });

  // Podsumowanie dla mobilnego ekranu startowego Menu
  app.get('/api/menu-summary', async (_req, res) => {
    try {
      const state = await loadState();
      const latestBatch = state.batches[0] || null;
      const pendingAssetsCount = latestBatch
        ? latestBatch.assets.filter((a) => a.decision !== 'discarded').length
        : 0;

      res.json({
        integrations: getIntegrationStatus(),
        stats: {
          categoriesCount: DEFAULT_CATEGORIES.length,
          batchesCount: state.batches.length,
          processedOffersCount: state.processedOfferIds.length,
          driveUploadsCount: state.driveHistory.reduce((sum, item) => sum + item.uploadedCount, 0),
          latestBatchId: latestBatch?.id || null,
          latestBatchStatus: latestBatch?.status || null,
          latestBatchDate: latestBatch?.dateLabel || null,
          latestBatchAssetsCount: pendingAssetsCount,
          lastCatalogSyncAt: state.lastCatalogSyncAt || null,
          lastCronRunAt: state.lastCronRunAt || null,
        },
        batches: state.batches,
        driveHistory: state.driveHistory,
      });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // Katalog ofert z RaportFinansowy24
  app.get('/api/catalog', async (req, res) => {
    try {
      const category = typeof req.query.category === 'string' ? req.query.category : undefined;
      const catalog = await fetchOffersCatalog(category);
      const state = await loadState();
      const processedSet = new Set(state.processedOfferIds);

      res.json({
        ...catalog,
        offers: catalog.offers.map((o) => ({
          ...o,
          processedInCycle: processedSet.has(o.id),
        })),
      });
    } catch (err) {
      res.status(502).json({ error: (err as Error).message });
    }
  });

  // Lista i szczegóły paczek
  app.get('/api/batches', async (_req, res) => {
    const state = await loadState();
    res.json({ batches: state.batches, processedOfferIds: state.processedOfferIds });
  });

  // Ręczne utworzenie paczki z UI 9:16
  app.post('/api/batches/collect', async (req, res) => {
    try {
      const { category, offerId, limit, sendToTelegram } = req.body || {};
      const batch = await collectDailyBatch({
        category: typeof category === 'string' && category.trim() ? category.trim() : undefined,
        offerId: typeof offerId === 'string' && offerId.trim() ? offerId.trim() : undefined,
        limit: typeof limit === 'number' ? limit : undefined,
        sendToTelegram: Boolean(sendToTelegram),
        trigger: 'manual-ui',
      });
      res.status(201).json(batch);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // Wyzwalacz harmonogramu GitHub Actions na godzinę 12:00 czasu polskiego
  app.post('/api/cron/daily', async (req, res) => {
    const expectedSecret = (process.env.CRON_SECRET || '').trim();
    const providedSecret =
      ((req.headers['x-cron-secret'] as string) || '').trim() ||
      ((req.headers.authorization as string) || '').replace(/^Bearer\s+/i, '').trim();

    if (expectedSecret && providedSecret !== expectedSecret) {
      res.status(401).json({ error: 'Brak lub nieprawidłowy CRON_SECRET.' });
      return;
    }

    try {
      const { category, limit, sendToTelegram } = req.body || {};
      const batch = await collectDailyBatch({
        category: typeof category === 'string' && category.trim() ? category.trim() : undefined,
        limit: typeof limit === 'number' ? limit : undefined,
        sendToTelegram: sendToTelegram !== false,
        trigger: 'cron-1200',
      });
      res.status(201).json({
        success: true,
        batchId: batch.id,
        dateLabel: batch.dateLabel,
        offersCount: batch.offers.length,
        assetsCount: batch.assets.length,
        status: batch.status,
      });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // Przełączenie decyzji Zostaw / Wyrzuć w UI 9:16
  app.post('/api/batches/:batchId/assets/:assetId/decision', async (req, res) => {
    const { batchId, assetId } = req.params;
    const { decision } = req.body || {};
    if (decision !== 'kept' && decision !== 'discarded') {
      res.status(400).json({ error: 'Dozwolone decyzje: kept lub discarded.' });
      return;
    }

    const updated = await updateAssetDecision(batchId, assetId, decision);
    if (!updated) {
      res.status(404).json({ error: 'Nie znaleziono paczki lub materiału.' });
      return;
    }
    res.json(updated.batch);
  });

  // Ręczna wysyłka istniejącej paczki na Telegrama
  app.post('/api/batches/:batchId/send-telegram', async (req, res) => {
    try {
      const batch = await getBatchById(req.params.batchId);
      if (!batch) {
        res.status(404).json({ error: 'Nie znaleziono paczki.' });
        return;
      }
      const sent = await sendBatchToTelegram(batch);
      await upsertBatch(sent);
      res.json(sent);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // Zatwierdzenie i wysyłka zaakceptowanych assetów na Google Drive (z potwierdzeniem po stronie UI przy ponownym wysłaniu)
  app.post('/api/batches/:batchId/approve-drive', async (req, res) => {
    try {
      const completed = await approveAndUploadBatch(req.params.batchId);
      res.json(completed);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.post('/api/batches/:batchId/cancel', async (req, res) => {
    const batch = await getBatchById(req.params.batchId);
    if (!batch) {
      res.status(404).json({ error: 'Nie znaleziono paczki.' });
      return;
    }
    batch.status = 'cancelled';
    await upsertBatch(batch);
    res.json(batch);
  });

  app.post('/api/cycle/reset', async (_req, res) => {
    await resetProcessedCycle();
    res.json({ success: true });
  });

  // Testowe powiadomienie na Telegrama
  app.post('/api/telegram/test', async (_req, res) => {
    try {
      if (!isTelegramConfigured()) {
        res.status(400).json({ error: 'Brak TELEGRAM_BOT_TOKEN lub TELEGRAM_CHAT_ID w sekretach.' });
        return;
      }
      await sendTelegramNotice('🤖 Test połączenia z aplikacją Shorts Media Warehouse — bot gotowy na paczkę o 12:00!');
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // Bezpieczny webhook Telegrama obsługujący przyciski Wyrzuć / Zostaw oraz Zatwierdź
  app.post('/api/telegram/webhook', async (req, res) => {
    const secretHeader = req.headers['x-telegram-bot-api-secret-token'] as string | undefined;
    const callback = req.body?.callback_query;
    const incomingChatId = callback?.message?.chat?.id ?? req.body?.message?.chat?.id;

    const auth = verifyTelegramWebhookAuth(secretHeader, incomingChatId);
    if (!auth.authorized) {
      res.status(403).json({ error: auth.reason });
      return;
    }

    if (!callback?.data) {
      res.json({ ok: true });
      return;
    }

    const parts = String(callback.data).split(':');
    const action = parts[0];
    const batchId = parts[1];
    const assetId = parts[2];

    try {
      if ((action === 'discard' || action === 'keep') && batchId && assetId) {
        const decision = action === 'discard' ? 'discarded' : 'kept';
        const updated = await updateAssetDecision(batchId, assetId, decision);

        if (updated && callback.message?.message_id) {
          await updateTelegramAssetButtons(
            callback.message.chat.id,
            callback.message.message_id,
            batchId,
            assetId,
            decision
          );
        }
        await answerTelegramCallback(
          callback.id,
          decision === 'discarded' ? '❌ Odrzucono z wysyłki na Dysk' : '✅ Zostaje do wysyłki'
        );
        res.json({ ok: true });
        return;
      }

      if (action === 'approve' && batchId) {
        await answerTelegramCallback(callback.id, '🚀 Wysyłam zaakceptowane pliki na Google Drive...');
        if (callback.message?.message_id) {
          await updateTelegramSummaryButtons(
            callback.message.chat.id,
            callback.message.message_id,
            `⏳ Paczka ${batchId}: trwa automatyczna wysyłka zatwierdzonych plików na Google Drive...`
          );
        }
        // Wykonujemy wysyłkę w tle, aby webhook odpowiedział Telegramowi w <2s
        void approveAndUploadBatch(batchId).catch((err) => {
          console.error('[TelegramWebhook] Błąd wysyłki w tle na Drive:', err);
        });
        res.json({ ok: true });
        return;
      }

      if (action === 'cancel' && batchId) {
        const batch = await getBatchById(batchId);
        if (batch) {
          batch.status = 'cancelled';
          await upsertBatch(batch);
        }
        if (callback.message?.message_id) {
          await updateTelegramSummaryButtons(
            callback.message.chat.id,
            callback.message.message_id,
            `🛑 Paczka ${batchId} została anulowana. Nic nie trafi na Google Drive.`
          );
        }
        await answerTelegramCallback(callback.id, '🛑 Anulowano paczkę');
        res.json({ ok: true });
        return;
      }

      await answerTelegramCallback(callback.id, 'Nieznana akcja');
      res.json({ ok: true });
    } catch (err) {
      console.error('[TelegramWebhook] Błąd obsługi callbacka:', err);
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // Ręczne lub MCP dogranie zrzutu ekranu 9:16 (base64 data URL lub czyste base64)
  app.post('/api/screenshots/upload', async (req, res) => {
    try {
      const ingestSecret = (process.env.MCP_INGEST_SECRET || '').trim();
      const providedSecret = ((req.headers['x-ingest-secret'] as string) || '').trim();
      if (ingestSecret && providedSecret && providedSecret !== ingestSecret) {
        res.status(401).json({ error: 'Nieprawidłowy X-Ingest-Secret.' });
        return;
      }

      const { batchId, offerId, offerName, bankName, category, fileName, dataBase64, mimeType } = req.body || {};
      if (!dataBase64 || typeof dataBase64 !== 'string') {
        res.status(400).json({ error: 'Wymagane dane obrazu (dataBase64).' });
        return;
      }

      const cleanedBase64 = dataBase64.replace(/^data:[^;]+;base64,/, '');
      const buffer = Buffer.from(cleanedBase64, 'base64');
      if (buffer.byteLength === 0 || buffer.byteLength > 10 * 1024 * 1024) {
        res.status(400).json({ error: 'Nieprawidłowy rozmiar pliku (maks. 10 MB).' });
        return;
      }

      const resolvedMime = typeof mimeType === 'string' && mimeType.startsWith('image/') ? mimeType : 'image/png';
      const ext = resolvedMime.includes('jpeg') ? 'jpg' : resolvedMime.includes('webp') ? 'webp' : 'png';
      const safeName = `${uuidv4()}.${ext}`;
      const uploadsDir = getUploadsDir();
      await fs.mkdir(uploadsDir, { recursive: true });
      await fs.writeFile(path.join(uploadsDir, safeName), buffer);

      const state = await loadState();
      let targetBatch = batchId ? state.batches.find((b) => b.id === batchId) : state.batches[0];
      if (!targetBatch) {
        const today = new Date().toISOString().slice(0, 10);
        targetBatch = {
          id: `batch-${today}-manual`,
          dateLabel: today,
          createdAt: new Date().toISOString(),
          trigger: 'manual-ui',
          status: 'draft',
          categoriesIncluded: [category || 'konta-osobiste'],
          offers: [
            {
              offerId: offerId || 'manual-offer',
              offerName: offerName || 'Zrzut ekranu oferty 9:16',
              category: category || 'konta-osobiste',
              bankName: bankName || 'Bank / Partner',
              partnerUrl: '',
              campaignActive: true,
              requiresManualScreenshot: false,
              assetsCount: 0,
            },
          ],
          assets: [],
        };
      }

      const newAsset: OfferAsset = {
        id: uuidv4(),
        offerId: offerId || targetBatch.offers[0]?.offerId || 'manual-offer',
        offerName: offerName || targetBatch.offers[0]?.offerName || 'Oferta finansowa',
        category: category || targetBatch.offers[0]?.category || 'konta-osobiste',
        bankName: bankName || targetBatch.offers[0]?.bankName || 'Bank',
        kind: 'screenshot_9_16',
        decision: 'kept',
        sourceUrl: `/api/uploads/${safeName}`,
        localUploadFile: safeName,
        mimeType: resolvedMime,
        fileName: typeof fileName === 'string' && fileName.trim() ? fileName.trim() : `zrzut_9_16_${Date.now()}.${ext}`,
        sizeBytes: buffer.byteLength,
        aiScore: 95,
        aiNote: 'Zrzut 9:16 dołączony ręcznie / MCP',
      };

      targetBatch.assets.unshift(newAsset);
      await upsertBatch(targetBatch);
      res.status(201).json({ asset: newAsset, batch: targetBatch });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // Serwowanie lokalnie dogranych zrzutów 9:16
  app.get('/api/uploads/:filename', async (req, res) => {
    try {
      const safeFile = path.basename(req.params.filename);
      const fullPath = path.join(getUploadsDir(), safeFile);
      const buf = await fs.readFile(fullPath);
      const ext = path.extname(safeFile).toLowerCase();
      const mime = ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : ext === '.webp' ? 'image/webp' : 'image/png';
      res.setHeader('Content-Type', mime);
      res.setHeader('Cache-Control', 'private, max-age=3600');
      res.send(buf);
    } catch {
      res.status(404).end();
    }
  });

  // Bezpieczny proxy miniatur dla grafik zewnętrznych banków (ochrona przed hotlinkingiem i SSRF)
  app.get('/api/assets/proxy', async (req, res) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
    if (!rawUrl) {
      res.status(400).end();
      return;
    }

    if (rawUrl.startsWith('/api/uploads/')) {
      res.redirect(rawUrl);
      return;
    }

    if (!isSafePublicUrl(rawUrl)) {
      res.status(403).end();
      return;
    }

    const asset = await fetchAssetBytes(rawUrl);
    if (!asset) {
      res.status(404).end();
      return;
    }

    res.setHeader('Content-Type', asset.mimeType);
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(asset.buffer);
  });

  // Frontend Vite w trybie dev lub statyczny build w produkcji
  const isProd = process.env.NODE_ENV === 'production' || import.meta.url.includes('dist-server');
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({ server: { middlewareMode: true }, appType: 'spa' });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.use((_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Shorts Media Warehouse running on http://localhost:${PORT}`);
  });
}

if (!process.env.VITEST && !process.argv.some((arg) => arg.includes('--test'))) {
  void startServer();
}
