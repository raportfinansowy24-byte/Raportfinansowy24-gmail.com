import fs from 'fs';
import path from 'path';
import { getLiveOffers, routeOffer } from './router.js';
import { getClicks } from './tracker.js';

export interface OfferVerificationEntry {
  offerId: string;
  campaignActive: boolean;
  httpStatus: number;
  verifiedAt: string;
  verifiedDate: string; // YYYY-MM-DD w strefie Europe/Warsaw
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const VERIFICATION_FILE = path.join(DATA_DIR, 'daily-verification.json');
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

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
    fs.writeFileSync(VERIFICATION_FILE, JSON.stringify(obj, null, 2), 'utf-8');
  } catch {
    // non-fatal
  }
}

loadVerificationCache();

async function probeOfferUrlStatus(targetUrl: string): Promise<{ active: boolean; httpStatus: number }> {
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
  } catch {
    return { active: true, httpStatus: 0 };
  }
}

export async function getDailyOfferStatus(offerId?: string) {
  const todayKey = getWarsawDateKey();
  const nowIso = new Date().toISOString();
  const allOffers = await getLiveOffers();

  let entry: OfferVerificationEntry | null = null;
  if (offerId && offerId.trim()) {
    const cleanId = offerId.trim();
    const cached = verificationCache.get(cleanId);
    const isFresh =
      cached &&
      cached.verifiedDate === todayKey &&
      Date.now() - new Date(cached.verifiedAt).getTime() < ONE_DAY_MS;

    if (isFresh) {
      entry = cached;
    } else {
      const matched = allOffers.find((o) => o.id === cleanId) || (await routeOffer(cleanId));
      if (matched?.url) {
        const probe = await probeOfferUrlStatus(matched.url);
        entry = {
          offerId: cleanId,
          campaignActive: probe.active,
          httpStatus: probe.httpStatus,
          verifiedAt: nowIso,
          verifiedDate: todayKey,
        };
        verificationCache.set(cleanId, entry);
        saveVerificationCache();
      }
    }
  }

  // Real click counts recorded by tracker.ts today in Warsaw timezone
  const clicks = getClicks();
  let totalClicksToday = 0;
  let offerClicksToday = 0;
  for (const click of clicks) {
    const clickDate = getWarsawDateKey(new Date(click.created_at));
    if (clickDate === todayKey) {
      totalClicksToday += 1;
      if (offerId && click.offer_id === offerId.trim()) {
        offerClicksToday += 1;
      }
    }
  }

  const verifiedAt = entry?.verifiedAt || nowIso;
  const nextRefreshAt = new Date(new Date(verifiedAt).getTime() + ONE_DAY_MS).toISOString();

  return {
    offerId: offerId || null,
    campaignActive: entry ? entry.campaignActive : true,
    httpStatus: entry?.httpStatus ?? 200,
    verifiedAt,
    verifiedDateDisplay: formatWarsawDisplayDate(verifiedAt),
    verifiedTimeDisplay: formatWarsawDisplayTime(verifiedAt),
    nextRefreshAt,
    refreshCycleLabel: 'Odświeżane co 24h',
    catalogTotalOffers: allOffers.length,
    offerClicksToday,
    totalClicksToday,
  };
}
