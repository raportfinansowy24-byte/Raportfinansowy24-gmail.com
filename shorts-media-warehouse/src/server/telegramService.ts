import fs from 'fs/promises';
import path from 'path';
import { fetchAssetBytes } from './assetCollector.js';
import { getUploadsDir } from './store.js';
import { DailyBatch, OfferAsset } from './types.js';

export function isTelegramConfigured(): boolean {
  const token = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  const chatId = (process.env.TELEGRAM_CHAT_ID || '').trim();
  return Boolean(token && chatId);
}

function getBotBaseUrl(): string {
  const token = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  if (!token) {
    throw new Error('Brak TELEGRAM_BOT_TOKEN w zmiennych środowiskowych.');
  }
  return `https://api.telegram.org/bot${token}`;
}

function getOwnerChatId(): string {
  const chatId = (process.env.TELEGRAM_CHAT_ID || '').trim();
  if (!chatId) {
    throw new Error('Brak TELEGRAM_CHAT_ID w zmiennych środowiskowych.');
  }
  return chatId;
}

async function telegramPostJson<T = any>(method: string, body: Record<string, any>): Promise<T> {
  const res = await fetch(`${getBotBaseUrl()}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
  const json = (await res.json()) as { ok: boolean; result?: T; description?: string };
  if (!json.ok) {
    throw new Error(`Telegram ${method}: ${json.description || `HTTP ${res.status}`}`);
  }
  return json.result as T;
}

function buildAssetCaption(asset: OfferAsset, index: number, total: number): string {
  const sizeKb = asset.sizeBytes ? `${Math.round(asset.sizeBytes / 1024)} KB` : 'rozmiar nieznany';
  return [
    `📦 Materiał ${index}/${total} · ${asset.kind.toUpperCase()}`,
    `🏦 ${asset.bankName} — ${asset.offerName}`,
    `🗂️ Kategoria: ${asset.category}`,
    `📄 ${asset.fileName} (${sizeKb})`,
    `💡 ${asset.aiNote}`,
  ].join('\n');
}

function buildAssetKeyboard(batchId: string, assetId: string, decision: OfferAsset['decision']) {
  return {
    inline_keyboard: [
      [
        {
          text: decision === 'discarded' ? '❌ Odrzucony (nie trafi na Dysk)' : '🗑️ Wyrzuć',
          callback_data: `discard:${batchId}:${assetId}`,
        },
        {
          text: decision === 'kept' ? '✅ Zostaje do wysyłki' : '✅ Zostaw',
          callback_data: `keep:${batchId}:${assetId}`,
        },
      ],
    ],
  };
}

async function resolveAssetBinary(asset: OfferAsset): Promise<{ buffer: Buffer; mimeType: string } | null> {
  if (asset.localUploadFile) {
    try {
      const buf = await fs.readFile(path.join(getUploadsDir(), path.basename(asset.localUploadFile)));
      return { buffer: buf, mimeType: asset.mimeType || 'image/png' };
    } catch {
      return null;
    }
  }
  const fetched = await fetchAssetBytes(asset.sourceUrl);
  return fetched ? { buffer: fetched.buffer, mimeType: fetched.mimeType } : null;
}

async function sendAssetCardToTelegram(
  chatId: string,
  batch: DailyBatch,
  asset: OfferAsset,
  index: number,
  total: number
): Promise<number | undefined> {
  const caption = buildAssetCaption(asset, index, total);
  const replyMarkup = buildAssetKeyboard(batch.id, asset.id, asset.decision);
  const binary = await resolveAssetBinary(asset);

  const isRasterPhoto =
    binary &&
    (binary.mimeType === 'image/png' ||
      binary.mimeType === 'image/jpeg' ||
      binary.mimeType === 'image/webp');

  if (binary && isRasterPhoto) {
    const form = new FormData();
    form.append('chat_id', chatId);
    form.append('caption', caption);
    form.append('reply_markup', JSON.stringify(replyMarkup));
    form.append(
      'photo',
      new Blob([new Uint8Array(binary.buffer)], { type: binary.mimeType }),
      asset.fileName
    );

    const res = await fetch(`${getBotBaseUrl()}/sendPhoto`, {
      method: 'POST',
      body: form,
      signal: AbortSignal.timeout(20000),
    });
    const json = (await res.json()) as { ok: boolean; result?: { message_id: number } };
    if (json.ok && json.result) {
      return json.result.message_id;
    }
  }

  if (binary) {
    const form = new FormData();
    form.append('chat_id', chatId);
    form.append('caption', caption);
    form.append('reply_markup', JSON.stringify(replyMarkup));
    form.append(
      'document',
      new Blob([new Uint8Array(binary.buffer)], { type: binary.mimeType }),
      asset.fileName
    );

    const res = await fetch(`${getBotBaseUrl()}/sendDocument`, {
      method: 'POST',
      body: form,
      signal: AbortSignal.timeout(20000),
    });
    const json = (await res.json()) as { ok: boolean; result?: { message_id: number } };
    if (json.ok && json.result) {
      return json.result.message_id;
    }
  }

  const fallbackMsg = await telegramPostJson<{ message_id: number }>('sendMessage', {
    chat_id: chatId,
    text: `${caption}\n🔗 ${asset.sourceUrl}`,
    reply_markup: replyMarkup,
    disable_web_page_preview: false,
  });
  return fallbackMsg.message_id;
}

export async function sendBatchToTelegram(batch: DailyBatch): Promise<DailyBatch> {
  const chatId = getOwnerChatId();

  const headerText = [
    `🎬 Paczka Dnia ${batch.dateLabel} · Shorts Media Warehouse`,
    `📊 Oferty: ${batch.offers.length} · Wykryte materiały: ${batch.assets.length}`,
    `🗂️ Kategorie: ${batch.categoriesIncluded.join(', ') || 'wszystkie'}`,
    '',
    'Zaznacz pod zdjęciami co wyrzucić, a następnie zatwierdź wysyłkę reszty na Google Drive.',
  ].join('\n');

  await telegramPostJson('sendMessage', {
    chat_id: chatId,
    text: headerText,
  });

  for (let i = 0; i < batch.assets.length; i += 1) {
    const asset = batch.assets[i];
    const msgId = await sendAssetCardToTelegram(chatId, batch, asset, i + 1, batch.assets.length);
    asset.telegramMessageId = msgId;
    // Krótka pauza respektująca limity Telegram Bot API
    await new Promise((r) => setTimeout(r, 120));
  }

  const summaryMsg = await telegramPostJson<{ message_id: number }>('sendMessage', {
    chat_id: chatId,
    text: `🏁 Koniec paczki ${batch.dateLabel}. Kliknij poniżej, aby wysłać zaakceptowane pliki (${batch.assets.filter((a) => a.decision !== 'discarded').length}/${batch.assets.length}) do Google Drive.`,
    reply_markup: {
      inline_keyboard: [
        [
          {
            text: '🚀 Zatwierdź i wyślij resztę na Google Drive',
            callback_data: `approve:${batch.id}`,
          },
        ],
        [
          {
            text: '🛑 Anuluj paczkę',
            callback_data: `cancel:${batch.id}`,
          },
        ],
      ],
    },
  });

  batch.status = 'sent_to_telegram';
  batch.telegramSummaryMessageId = summaryMsg.message_id;
  return batch;
}

export async function sendTelegramNotice(text: string): Promise<void> {
  if (!isTelegramConfigured()) return;
  const chatId = getOwnerChatId();
  await telegramPostJson('sendMessage', {
    chat_id: chatId,
    text,
    disable_web_page_preview: true,
  });
}

export async function answerTelegramCallback(callbackQueryId: string, text: string): Promise<void> {
  await telegramPostJson('answerCallbackQuery', {
    callback_query_id: callbackQueryId,
    text,
  });
}

export async function updateTelegramAssetButtons(
  chatId: string | number,
  messageId: number,
  batchId: string,
  assetId: string,
  decision: OfferAsset['decision']
): Promise<void> {
  await telegramPostJson('editMessageReplyMarkup', {
    chat_id: chatId,
    message_id: messageId,
    reply_markup: buildAssetKeyboard(batchId, assetId, decision),
  });
}

export async function updateTelegramSummaryButtons(
  chatId: string | number,
  messageId: number,
  newText: string
): Promise<void> {
  await telegramPostJson('editMessageText', {
    chat_id: chatId,
    message_id: messageId,
    text: newText,
  });
}

export function verifyTelegramWebhookAuth(secretHeader: string | undefined, chatId: string | number | undefined): {
  authorized: boolean;
  reason?: string;
} {
  const expectedSecret = (process.env.TELEGRAM_WEBHOOK_SECRET || '').trim();
  if (expectedSecret && secretHeader !== expectedSecret) {
    return { authorized: false, reason: 'Nieprawidłowy X-Telegram-Bot-Api-Secret-Token' };
  }

  const ownerChatId = (process.env.TELEGRAM_CHAT_ID || '').trim();
  if (ownerChatId && chatId !== undefined && String(chatId) !== ownerChatId) {
    return { authorized: false, reason: 'Nieautoryzowany chat_id użytkownika' };
  }

  return { authorized: true };
}
