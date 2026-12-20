import fs from 'fs';
import path from 'path';
import {
  OFFER_STALE_THRESHOLD_MS,
  getCatalogSnapshot,
  isAllowedPartnerUrl,
  routeOffer,
} from './router.js';
import { getClicks } from './tracker.js';

export interface OfferVerificationEntry {
  offerId: string;
  campaignActive: boolean;
  httpStatus: number;
  verifiedAt: string;
  verifiedDate: string; // YYYY-MM-DD w strefie Europe/Warsaw
  error?: string;
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const VERIFICATION_FILE = path.join(DATA_DIR, 'daily-verification.json');

const verificationCache = new Map<string, OfferVerificationEntry>();

function getWarsawDateKey(date = new Date()): string {
  try {
    return new Intl.DateTimeFormat('sv-SE', {
      timeZone: 'Europe/Warsaw',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

function formatWarsawDisplayDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('pl-PL', {
      timeZone: 'Europe/Warsaw',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

function formatWarsawDisplayTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('pl-PL', {
      timeZone: 'Europe/Warsaw',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso.slice(11, 16);
  }
}

function loadVerificationCache(): void {
  try {
    if (fs.existsSync(VERIFICATION_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(VERIFICATION_FILE, 'utf-8')) as Record<string, OfferVerificationEntry>;
      for (const [k, v] of Object.entries(parsed)) {
        if (v && v.offerId) {
          verificationCache.set(k, v);
        }
      }
    }
  } catch {
    // start with empty cache
  }
}

function saveVerificationCache(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const obj: Record<string, OfferVerificationEntry> = {};
    for (const [k, v] of verificationCache.entries()) {
      obj[k] = v;
    }
    const tmpPath = `${VERIFICATION_FILE}.${process.pid}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(obj, null, 2), 'utf-8');
    fs.renameSync(tmpPath, VERIFICATION_FILE);
  } catch {
    // non-fatal
  }
}

loadVerificationCache();

async function probeOfferUrlStatus(
  targetUrl: string,
  extraAllowedHosts: readonly string[] = []
): Promise<{ active: boolean; httpStatus: number; error?: string }> {
  if (!isAllowedPartnerUrl(targetUrl, extraAllowedHosts)) {
    return { active: false, httpStatus: 0, error: 'disallowed_host' };
  }
  try {
    const res = await fetch(targetUrl, {
      method: 'GET',
      redirect: 'manual',
      headers: {
        'User-Agent': 'RaportFinansowy24-Verifier/1.0',
      },
      signal: AbortSignal.timeout(6000),
    });
    const active = res.status >= 200 && res.status < 400;
    return { active, httpStatus: res.status };
  } catch (err) {
    // Nie udajemy, że kampania jest aktywna przy błędzie sieci!
    return {
      active: false,
      httpStatus: 0,
      error: err instanceof Error ? err.message : 'network_error',
    };
  }
}

export async function getDailyOfferStatus(offerId?: string) {
  const todayKey = getWarsawDateKey();
  const nowIso = new Date().toISOString();
  const snapshot = getCatalogSnapshot();

  let entry: OfferVerificationEntry | null = null;
  if (offerId && offerId.trim()) {
    const cleanId = offerId.trim();
    const cached = verificationCache.get(cleanId);
    const isFresh =
      cached &&
      cached.verifiedDate === todayKey &&
      Date.now() - new Date(cached.verifiedAt).getTime() < OFFER_STALE_THRESHOLD_MS;

    if (isFresh) {
      entry = cached;
    } else {
      const matched = snapshot.offers.find((o) => o.id === cleanId) || (await routeOffer(cleanId));
      if (matched?.url) {
        const extraHosts = matched.sourceType === 'independent_direct' ? ['revolut.com'] : [];
        const probe = await probeOfferUrlStatus(matched.url, extraHosts);
        entry = {
          offerId: cleanId,
          campaignActive: probe.active,
          httpStatus: probe.httpStatus,
          verifiedAt: nowIso,
          verifiedDate: todayKey,
          error: probe.error,
        };
        verificationCache.set(cleanId, entry);
        saveVerificationCache();
      }
    }
  }

  // Rzeczywiste statystyki z tracker.ts (rozdzielone kliknięcia, zatwierdzone akcje i potwierdzone prowizje)
  const clicks = getClicks();
  let totalClicksToday = 0;
  let offerClicksToday = 0;
  let approvedActionsToday = 0;
  let confirmedProvisionsToday = 0;

  for (const click of clicks) {
    const clickDate = getWarsawDateKey(new Date(click.created_at));
    if (clickDate === todayKey) {
      totalClicksToday += 1;
      if (offerId && click.offer_id === offerId.trim()) {
        offerClicksToday += 1;
      }
      if (click.status === 'approved') {
        approvedActionsToday += 1;
      } else if (click.status === 'conversion') {
        approvedActionsToday += 1;
        confirmedProvisionsToday += 1;
      }
    }
  }

  const verifiedAt = entry?.verifiedAt || snapshot.lastSyncedAt || null;
  const nextRefreshAt = verifiedAt
    ? new Date(new Date(verifiedAt).getTime() + OFFER_STALE_THRESHOLD_MS).toISOString()
    : null;

  return {
    offerId: offerId?.trim() || null,
    campaignActive: entry ? entry.campaignActive : null,
    httpStatus: entry ? entry.httpStatus : null,
    verificationError: entry?.error || null,
    verifiedAt,
    verifiedDateDisplay: verifiedAt ? formatWarsawDisplayDate(verifiedAt) : null,
    verifiedTimeDisplay: verifiedAt ? formatWarsawDisplayTime(verifiedAt) : null,
    nextRefreshAt,
    refreshCycleLabel: 'Weryfikacja co 24h',
    catalogTotalOffers: snapshot.offers.length,
    catalogLastSyncedAt: snapshot.lastSyncedAt,
    catalogSyncStatus: snapshot.syncStatus,
    catalogFreshnessStatus: snapshot.freshnessStatus,
    offerClicksToday,
    totalClicksToday,
    approvedActionsToday,
    confirmedProvisionsToday,
  };
}
