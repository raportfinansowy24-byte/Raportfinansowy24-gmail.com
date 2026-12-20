import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { supabase, getIsSupabaseAvailable } from '../lib/supabase.js';

export type ClickStatus = 'click' | 'approved' | 'conversion';

export interface ClickRecord {
  id: string; // clickid (UUIDv4)
  offer_id: string;
  offer_name: string;
  category?: string;
  source: string;
  ip_address: string;
  user_agent: string;
  created_at: string;
  status: ClickStatus;
  payout?: number | null;
  approved_at?: string | null;
  converted_at?: string | null;
}

export interface ConversionResult {
  success: boolean;
  status: number;
  message: string;
  duplicate?: boolean;
  clickid?: string;
  payout?: number;
  offerId?: string;
  conversionType?: 'approved' | 'conversion';
}

export interface AffiliateMetricsSummary {
  clicks: number;
  approvedActions: number;
  confirmedProvisions: number;
  totalConfirmedPayout: number;
  revenuePerClick: number | null;
  staleOfferShare: number | null;
  byCategory: Record<string, { clicks: number; approvedActions: number; confirmedProvisions: number; confirmedPayout: number }>;
  bySource: Record<string, { clicks: number; approvedActions: number; confirmedProvisions: number; confirmedPayout: number }>;
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const CLICKS_FILE = path.join(DATA_DIR, 'clicks.json');

const clicksStore = new Map<string, ClickRecord>();

function ensureDir() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
  } catch (err) {
    console.warn('[Tracker] Błąd tworzenia katalogu .data:', err);
  }
}

function loadClicksFromDisk() {
  ensureDir();
  try {
    if (fs.existsSync(CLICKS_FILE)) {
      const data: Record<string, ClickRecord> = JSON.parse(fs.readFileSync(CLICKS_FILE, 'utf-8'));
      for (const [k, v] of Object.entries(data)) {
        if (v && typeof v === 'object' && v.id && v.offer_id) {
          clicksStore.set(k, v);
        }
      }
      console.log(`[Tracker] Załadowano ${clicksStore.size} kliknięć afiliacyjnych z pliku.`);
    }
  } catch (err) {
    console.warn('[Tracker] Błąd odczytu clicks.json:', err);
  }
}

function saveClicksToDisk() {
  try {
    ensureDir();
    const obj: Record<string, ClickRecord> = {};
    for (const [k, v] of clicksStore.entries()) {
      obj[k] = v;
    }
    const tmpPath = `${CLICKS_FILE}.${process.pid}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(obj, null, 2), 'utf-8');
    fs.renameSync(tmpPath, CLICKS_FILE);
  } catch (err) {
    console.warn('[Tracker] Błąd zapisu clicks.json:', err);
  }
}

loadClicksFromDisk();

/** Porównanie tokenów odporne na ataki czasowe. */
export function verifySecretTimingSafe(provided: string | undefined, expected: string | undefined): boolean {
  if (!provided || !expected) return false;
  const a = Buffer.from(provided.trim(), 'utf-8');
  const b = Buffer.from(expected.trim(), 'utf-8');
  if (a.length !== b.length || a.length === 0) return false;
  return crypto.timingSafeEqual(a, b);
}

function sanitizeSource(raw: string | undefined): string {
  const cleaned = String(raw || 'raport-finansowy')
    .replace(/[^a-zA-Z0-9_.-]/g, '')
    .slice(0, 50);
  return cleaned || 'raport-finansowy';
}

function sanitizeCategory(raw: string | undefined): string {
  const cleaned = String(raw || 'uncategorized')
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '')
    .slice(0, 60);
  return cleaned || 'uncategorized';
}

/**
 * Rejestruje unikalne kliknięcie oferty (bez danych osobowych ani profilu kredytowego).
 */
export async function trackClick(req: any, offer: any, source?: string): Promise<string> {
  const clickid = uuidv4();

  const ip = req?.headers?.['x-forwarded-for'] || req?.socket?.remoteAddress || 'unknown';
  const userAgent = req?.headers?.['user-agent'] || 'unknown';
  const cleanSource = sanitizeSource(source);
  const cleanCategory = sanitizeCategory(offer?.category);

  const record: ClickRecord = {
    id: clickid,
    offer_id: String(offer.id),
    offer_name: String(offer.name),
    category: cleanCategory,
    source: cleanSource,
    ip_address: typeof ip === 'string' ? ip.split(',')[0].trim() : 'unknown',
    user_agent: typeof userAgent === 'string' ? userAgent.slice(0, 300) : 'unknown',
    created_at: new Date().toISOString(),
    status: 'click',
    payout: null,
    approved_at: null,
    converted_at: null,
  };

  clicksStore.set(clickid, record);
  saveClicksToDisk();

  if (getIsSupabaseAvailable()) {
    try {
      const { error } = await supabase
        .from('clicks')
        .insert([{
          id: record.id,
          offer_id: record.offer_id,
          offer_name: record.offer_name,
          source: record.source,
          ip_address: record.ip_address,
          user_agent: record.user_agent,
          created_at: record.created_at,
          status: record.status,
        }]);

      if (error && !error.message?.includes('schema cache')) {
        console.warn('[Tracker] Ostrzeżenie zapisu do Supabase clicks:', error.message);
      }
    } catch {
      // lokalny storage pozostaje źródłem prawdy
    }
  }

  console.log(`[Tracker] Zarejestrowano kliknięcie: id=${clickid}, oferta=${offer.id}, kategoria=${cleanCategory}, źródło=${cleanSource}`);
  return clickid;
}

/**
 * Idempotentna i uwierzytelniona rejestracja zdarzeń postback (approved vs confirmed provision).
 */
export function applyPostbackToStore(
  store: Map<string, ClickRecord>,
  clickidRaw: unknown,
  payoutRaw: unknown,
  secretProvided: string | undefined,
  envSecret: string | undefined,
  actionRaw?: unknown
): { result: ConversionResult; mutated: boolean; updatedRecord?: ClickRecord } {
  // 1. Fail-closed: jeśli sekret nie jest skonfigurowany na serwerze, odrzucamy postback
  if (!envSecret || !envSecret.trim()) {
    return {
      mutated: false,
      result: {
        success: false,
        status: 503,
        message: 'Postback nie jest skonfigurowany (brak POSTBACK_SECRET po stronie serwera).',
      },
    };
  }

  // 2. Weryfikacja sekretu (timing-safe)
  if (!verifySecretTimingSafe(secretProvided, envSecret)) {
    console.warn('[Tracker Postback] Odrzucono żądanie: nieprawidłowy token autoryzacyjny.');
    return {
      mutated: false,
      result: {
        success: false,
        status: 401,
        message: 'Odmowa dostępu: nieprawidłowy token autoryzacyjny webhooka (secret).',
      },
    };
  }

  // 3. Walidacja clickid
  if (!clickidRaw || typeof clickidRaw !== 'string' || !clickidRaw.trim()) {
    return {
      mutated: false,
      result: {
        success: false,
        status: 400,
        message: 'Brak lub nieprawidłowy identyfikator kliknięcia (clickid / epi).',
      },
    };
  }

  const clickid = clickidRaw.trim();
  const existingClick = store.get(clickid);

  if (!existingClick) {
    console.warn(`[Tracker Postback] Nie znaleziono kliknięcia dla clickid=${clickid}`);
    return {
      mutated: false,
      result: {
        success: false,
        status: 404,
        message: `Nie znaleziono zarejestrowanego kliknięcia dla identyfikatora: ${clickid}`,
      },
    };
  }

  // 4. Rozróżnienie: zatwierdzona akcja (approved) vs potwierdzona prowizja (conversion)
  const actionStr = String(actionRaw || 'conversion').trim().toLowerCase();
  const targetType: 'approved' | 'conversion' =
    actionStr === 'approved' || actionStr === 'approved_action' || actionStr === 'pending_payout'
      ? 'approved'
      : 'conversion';

  // 5. Idempotencja: nie nadpisujemy ani nie podwójnie zliczamy już potwierdzonej prowizji
  if (existingClick.status === 'conversion') {
    return {
      mutated: false,
      result: {
        success: true,
        status: 200,
        duplicate: true,
        message: 'Konwersja została już wcześniej potwierdzona (idempotent).',
        clickid,
        payout: existingClick.payout ?? 0,
        offerId: existingClick.offer_id,
        conversionType: 'conversion',
      },
    };
  }

  if (existingClick.status === 'approved' && targetType === 'approved') {
    return {
      mutated: false,
      result: {
        success: true,
        status: 200,
        duplicate: true,
        message: 'Zatwierdzona akcja została już wcześniej zapisana (idempotent).',
        clickid,
        payout: existingClick.payout ?? 0,
        offerId: existingClick.offer_id,
        conversionType: 'approved',
      },
    };
  }

  // 6. Walidacja kwoty payout
  let payoutNum = existingClick.payout ?? 0;
  if (payoutRaw !== undefined && payoutRaw !== null && payoutRaw !== '') {
    const cleanedPayout = String(payoutRaw).trim().replace(',', '.');
    const parsed = parseFloat(cleanedPayout);
    if (!Number.isFinite(parsed) || parsed < 0) {
      return {
        mutated: false,
        result: {
          success: false,
          status: 400,
          message: 'Nieprawidłowa wartość prowizji (payout musi być nieujemną liczbą).',
        },
      };
    }
    payoutNum = Math.round(parsed * 100) / 100;
  }

  const now = new Date().toISOString();
  const updated: ClickRecord = {
    ...existingClick,
    status: targetType,
    payout: targetType === 'conversion' ? payoutNum : (existingClick.payout ?? null),
    approved_at: existingClick.approved_at || (targetType === 'approved' || targetType === 'conversion' ? now : null),
    converted_at: targetType === 'conversion' ? now : null,
  };

  store.set(clickid, updated);

  return {
    mutated: true,
    updatedRecord: updated,
    result: {
      success: true,
      status: 200,
      duplicate: false,
      message:
        targetType === 'conversion'
          ? 'Potwierdzona prowizja została zarejestrowana.'
          : 'Zatwierdzona akcja została zarejestrowana (oczekuje na potwierdzenie prowizji).',
      clickid,
      payout: updated.payout ?? 0,
      offerId: updated.offer_id,
      conversionType: targetType,
    },
  };
}

export async function trackConversion(
  clickidRaw: unknown,
  payoutRaw: unknown,
  secretProvided?: string,
  actionRaw?: unknown
): Promise<ConversionResult> {
  const envSecret = process.env.POSTBACK_SECRET || process.env.AFFILIATE_WEBHOOK_SECRET;
  const outcome = applyPostbackToStore(
    clicksStore,
    clickidRaw,
    payoutRaw,
    secretProvided,
    envSecret,
    actionRaw
  );

  if (!outcome.mutated || !outcome.updatedRecord) {
    return outcome.result;
  }

  saveClicksToDisk();

  if (getIsSupabaseAvailable()) {
    try {
      const { error } = await supabase
        .from('clicks')
        .update({
          status: outcome.updatedRecord.status,
          payout: outcome.updatedRecord.payout,
          converted_at: outcome.updatedRecord.converted_at,
        })
        .eq('id', outcome.updatedRecord.id);

      if (error && !error.message?.includes('schema cache')) {
        console.warn('[Tracker] Ostrzeżenie aktualizacji w Supabase clicks:', error.message);
      }
    } catch {
      // lokalny storage pozostaje źródłem prawdy
    }
  }

  console.log(
    `[Tracker Postback] Zapisano status=${outcome.updatedRecord.status} dla id=${outcome.updatedRecord.id}, oferta=${outcome.updatedRecord.offer_id}`
  );
  return outcome.result;
}

export function getClicks(): ClickRecord[] {
  return Array.from(clicksStore.values());
}

/**
 * Zwraca wyłącznie rzeczywiste metryki z rozdzieleniem kliknięć, zatwierdzonych akcji i potwierdzonych prowizji.
 */
export function getAffiliateMetricsSummary(options?: {
  totalCatalogOffers?: number;
  staleCatalogOffers?: number;
}): AffiliateMetricsSummary {
  const records = getClicks();
  let clicks = 0;
  let approvedActions = 0;
  let confirmedProvisions = 0;
  let totalConfirmedPayout = 0;

  const byCategory: AffiliateMetricsSummary['byCategory'] = {};
  const bySource: AffiliateMetricsSummary['bySource'] = {};

  for (const r of records) {
    clicks += 1;
    const cat = r.category || 'uncategorized';
    const src = r.source || 'raport-finansowy';

    if (!byCategory[cat]) {
      byCategory[cat] = { clicks: 0, approvedActions: 0, confirmedProvisions: 0, confirmedPayout: 0 };
    }
    if (!bySource[src]) {
      bySource[src] = { clicks: 0, approvedActions: 0, confirmedProvisions: 0, confirmedPayout: 0 };
    }

    byCategory[cat].clicks += 1;
    bySource[src].clicks += 1;

    if (r.status === 'approved') {
      approvedActions += 1;
      byCategory[cat].approvedActions += 1;
      bySource[src].approvedActions += 1;
    } else if (r.status === 'conversion') {
      approvedActions += 1;
      confirmedProvisions += 1;
      const payout = typeof r.payout === 'number' && Number.isFinite(r.payout) ? r.payout : 0;
      totalConfirmedPayout += payout;

      byCategory[cat].approvedActions += 1;
      byCategory[cat].confirmedProvisions += 1;
      byCategory[cat].confirmedPayout += payout;

      bySource[src].approvedActions += 1;
      bySource[src].confirmedProvisions += 1;
      bySource[src].confirmedPayout += payout;
    }
  }

  totalConfirmedPayout = Math.round(totalConfirmedPayout * 100) / 100;
  const revenuePerClick = clicks > 0 ? Math.round((totalConfirmedPayout / clicks) * 100) / 100 : null;
  const staleOfferShare =
    options?.totalCatalogOffers && options.totalCatalogOffers > 0 && typeof options.staleCatalogOffers === 'number'
      ? Math.round((options.staleCatalogOffers / options.totalCatalogOffers) * 1000) / 10
      : null;

  return {
    clicks,
    approvedActions,
    confirmedProvisions,
    totalConfirmedPayout,
    revenuePerClick,
    staleOfferShare,
    byCategory,
    bySource,
  };
}
