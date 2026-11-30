import assert from 'node:assert/strict';
import test from 'node:test';
import { extractCandidateAssetsFromHtml, isSafePublicUrl } from '../src/server/assetCollector.js';
import { updateAssetDecision, upsertBatch } from '../src/server/store.js';
import { verifyTelegramWebhookAuth } from '../src/server/telegramService.js';
import { DailyBatch } from '../src/server/types.js';

test('isSafePublicUrl blokuje adresy wewnętrzne i zezwala na publiczne HTTPS', () => {
  assert.equal(isSafePublicUrl('https://www.mbank.pl/indywidualny/konta'), true);
  assert.equal(isSafePublicUrl('https://tmlead.pl/redirect/388900_1498'), true);
  assert.equal(isSafePublicUrl('http://localhost:3000/api'), false);
  assert.equal(isSafePublicUrl('http://127.0.0.1/admin'), false);
  assert.equal(isSafePublicUrl('http://169.254.169.254/latest/meta-data'), false);
  assert.equal(isSafePublicUrl('http://192.168.1.10/secret'), false);
  assert.equal(isSafePublicUrl('file:///etc/passwd'), false);
});

test('extractCandidateAssetsFromHtml wyodrębnia og:image, logo i bannery oraz pomija piksele śledzące', () => {
  const html = `
    <html>
      <head>
        <meta property="og:image" content="/assets/promo-og.jpg" />
        <link rel="apple-touch-icon" href="/apple-icon.png" />
      </head>
      <body>
        <header><img src="/img/bank-logo.svg" alt="mBank Logo" /></header>
        <img src="https://www.facebook.com/tr?id=123" alt="" />
        <img src="/assets/hero-ekonto.png" alt="Hero promocja 550 zł" />
        <a href="/files/regulamin-promocji.pdf">Regulamin promocji</a>
      </body>
    </html>
  `;

  const candidates = extractCandidateAssetsFromHtml(html, 'https://www.mbank.pl/konto');
  const urls = candidates.map((c) => c.url);

  assert.ok(urls.includes('https://www.mbank.pl/assets/promo-og.jpg'));
  assert.ok(urls.includes('https://www.mbank.pl/img/bank-logo.svg'));
  assert.ok(urls.includes('https://www.mbank.pl/assets/hero-ekonto.png'));
  assert.ok(urls.includes('https://www.mbank.pl/files/regulamin-promocji.pdf'));
  assert.equal(urls.some((u) => u.includes('facebook.com/tr')), false);
});

test('verifyTelegramWebhookAuth weryfikuje sekret nagłówka i chat_id właściciela', () => {
  const prevSecret = process.env.TELEGRAM_WEBHOOK_SECRET;
  const prevChat = process.env.TELEGRAM_CHAT_ID;

  try {
    process.env.TELEGRAM_WEBHOOK_SECRET = 'tajny-token-123';
    process.env.TELEGRAM_CHAT_ID = '99887766';

    assert.equal(verifyTelegramWebhookAuth('tajny-token-123', '99887766').authorized, true);
    assert.equal(verifyTelegramWebhookAuth('zly-token', '99887766').authorized, false);
    assert.equal(verifyTelegramWebhookAuth('tajny-token-123', '11111111').authorized, false);
  } finally {
    process.env.TELEGRAM_WEBHOOK_SECRET = prevSecret;
    process.env.TELEGRAM_CHAT_ID = prevChat;
  }
});

test('updateAssetDecision zapisuje status discarded i kept dla materiału w paczce', async () => {
  const batch: DailyBatch = {
    id: 'batch-test-unit',
    dateLabel: '2026-11-14',
    createdAt: new Date().toISOString(),
    trigger: 'manual-ui',
    status: 'draft',
    categoriesIncluded: ['konta-osobiste'],
    offers: [],
    assets: [
      {
        id: 'asset-1',
        offerId: 'mbank-ekonto',
        offerName: 'eKonto',
        category: 'konta-osobiste',
        bankName: 'mBank',
        kind: 'banner',
        decision: 'kept',
        sourceUrl: 'https://www.mbank.pl/banner.png',
        mimeType: 'image/png',
        fileName: 'mbank_banner.png',
        aiScore: 90,
        aiNote: 'Banner',
      },
    ],
  };

  await upsertBatch(batch);
  const discarded = await updateAssetDecision('batch-test-unit', 'asset-1', 'discarded');
  assert.equal(discarded?.asset.decision, 'discarded');

  const kept = await updateAssetDecision('batch-test-unit', 'asset-1', 'kept');
  assert.equal(kept?.asset.decision, 'kept');
});
