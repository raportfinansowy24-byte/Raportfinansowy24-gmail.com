import fs from "fs";
import path from "path";
import {
  OFFER_CATEGORIES,
  OFFER_STALE_THRESHOLD_MS,
  PASAZ_SOURCE_LABEL,
  classifyOfferFreshness,
  fetchOffersFromPanel,
  isAllowedPartnerUrl,
  type CategoryError,
  type OfferFreshnessStatus,
  type OfferSyncStatus,
  type ScrapePanelResult,
  type ScrapeStats,
  type ScrapedOffer,
} from "./scraper.js";
import { findIndependentOffer, getIndependentOffers } from "./independentOffers.js";

export {
  OFFER_CATEGORIES,
  OFFER_STALE_THRESHOLD_MS,
  classifyOfferFreshness,
  isAllowedPartnerUrl,
  getIndependentOffers,
  findIndependentOffer,
};

export interface Offer {
  id: string;
  name: string;
  category: string;
  categoryLabel?: string;
  categories?: string[];
  url: string;
  features?: string[];
  params?: Record<string, string>;
  description?: string;
  comment?: string;
  sourceUrl?: string;
  sourceLabel?: string;
  sourceType?: "tomasz_money_pasaz" | "independent_direct";
  verificationStatus?: "verified" | "needs_refresh";
  freshnessStatus?: OfferFreshnessStatus;
  lastCheckedDate?: string;
  lastSeenAt?: string;
  lastSyncedAt?: string;
  syncStatus?: OfferSyncStatus;
  promoEndsAt?: string;
  isAffiliate?: boolean;
}

export interface PersistedCatalogSnapshot {
  offers: ScrapedOffer[];
  lastSuccessAt: string | null;
  lastAttemptAt: string | null;
  lastError: string | null;
  syncStatus: OfferSyncStatus;
  stats: ScrapeStats;
  categoryErrors: CategoryError[];
}

export interface CatalogSnapshotResponse {
  offers: Offer[];
  lastSyncedAt: string | null;
  lastAttemptAt: string | null;
  lastError: string | null;
  syncStatus: OfferSyncStatus;
  freshnessStatus: OfferFreshnessStatus;
  isStale: boolean;
  staleThresholdHours: number;
  stats: ScrapeStats;
  categoryErrors: CategoryError[];
}

export interface SyncSummary {
  success: boolean;
  preservedPrevious: boolean;
  offerCount: number;
  lastSyncedAt: string | null;
  lastAttemptAt: string;
  syncStatus: OfferSyncStatus;
  freshnessStatus: OfferFreshnessStatus;
  stats: ScrapeStats;
  error: string | null;
}

const DATA_DIR = path.resolve(process.cwd(), ".data");
const SNAPSHOT_FILE = path.join(DATA_DIR, "offers-snapshot.json");

function getSyncIntervalMs(): number {
  const rawMinutes = Number(process.env.OFFER_SYNC_INTERVAL_MINUTES);
  if (Number.isFinite(rawMinutes) && rawMinutes >= 5 && rawMinutes <= 24 * 60) {
    return rawMinutes * 60 * 1000;
  }
  return 60 * 60 * 1000; // domyślnie 60 minut
}

export const DEFAULT_SYNC_INTERVAL_MS = 60 * 60 * 1000;

function createEmptyStats(): ScrapeStats {
  return {
    fetched: 0,
    skipped: 0,
    duplicated: 0,
    errors: 0,
    categoriesProcessed: 0,
    categoriesFailed: 0,
  };
}

function createEmptySnapshot(): PersistedCatalogSnapshot {
  return {
    offers: [],
    lastSuccessAt: null,
    lastAttemptAt: null,
    lastError: null,
    syncStatus: "never",
    stats: createEmptyStats(),
    categoryErrors: [],
  };
}

function formatCategoryLabel(category: string): string {
  return category.replace(/-/g, " ").toUpperCase();
}

function isValidPersistedOffer(candidate: unknown): candidate is ScrapedOffer {
  if (!candidate || typeof candidate !== "object") return false;
  const obj = candidate as Partial<ScrapedOffer>;
  if (!obj.id || !obj.name || !obj.url || !obj.category) return false;
  return isAllowedPartnerUrl(obj.url);
}

function readSnapshotFromDisk(filePath: string): PersistedCatalogSnapshot {
  try {
    if (!fs.existsSync(filePath)) return createEmptySnapshot();
    const raw = JSON.parse(fs.readFileSync(filePath, "utf-8")) as Partial<PersistedCatalogSnapshot>;
    const validOffers = Array.isArray(raw.offers)
      ? raw.offers.filter(isValidPersistedOffer)
      : [];
    return {
      offers: validOffers,
      lastSuccessAt: typeof raw.lastSuccessAt === "string" ? raw.lastSuccessAt : null,
      lastAttemptAt: typeof raw.lastAttemptAt === "string" ? raw.lastAttemptAt : null,
      lastError: typeof raw.lastError === "string" ? raw.lastError : null,
      syncStatus:
        raw.syncStatus === "synced" || raw.syncStatus === "error" || raw.syncStatus === "never"
          ? raw.syncStatus
          : validOffers.length > 0
          ? "synced"
          : "never",
      stats: raw.stats ? { ...createEmptyStats(), ...raw.stats } : createEmptyStats(),
      categoryErrors: Array.isArray(raw.categoryErrors) ? raw.categoryErrors : [],
    };
  } catch (err) {
    console.warn("[Router] Nie udało się odczytać snapshotu ofert z dysku:", err);
    return createEmptySnapshot();
  }
}

function writeSnapshotToDisk(filePath: string, snapshot: PersistedCatalogSnapshot): void {
  try {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const tmpPath = `${filePath}.${process.pid}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(snapshot, null, 2), "utf-8");
    fs.renameSync(tmpPath, filePath);
  } catch (err) {
    console.warn("[Router] Nie udało się zapisać snapshotu ofert na dysku:", err);
  }
}

function toPublicOffer(
  raw: ScrapedOffer,
  snapshotSyncedAt: string | null,
  nowMs: number
): Offer {
  const effectiveSyncAt = raw.lastSyncedAt || snapshotSyncedAt;
  const freshness = classifyOfferFreshness(effectiveSyncAt, nowMs);
  return {
    id: raw.id,
    name: raw.name,
    category: raw.category,
    categoryLabel: formatCategoryLabel(raw.category),
    categories: raw.categories,
    url: raw.url,
    features: raw.features,
    params: raw.params,
    description: raw.description,
    sourceUrl: raw.sourceUrl,
    sourceLabel: raw.sourceLabel || PASAZ_SOURCE_LABEL,
    verificationStatus: freshness === "fresh" ? "verified" : "needs_refresh",
    freshnessStatus: freshness,
    lastCheckedDate: effectiveSyncAt || undefined,
    lastSeenAt: raw.lastSeenAt,
    lastSyncedAt: effectiveSyncAt || undefined,
    syncStatus: raw.syncStatus,
    promoEndsAt: raw.promoEndsAt,
    isAffiliate: true,
  };
}

export function filterOffersByProfile(offers: Offer[], profile: Record<string, any>): Offer[] {
  if (!Array.isArray(offers) || offers.length === 0) return [];

  let targetCategories: string[] = ["kredyty-gotowkowe"];

  if (profile.goal === "business") {
    if (profile.businessType === "loan") {
      targetCategories = ["kredyty-dla-firm"];
    } else if (profile.businessType === "account") {
      targetCategories = ["konta-dla-firm"];
    } else {
      targetCategories = ["kredyty-dla-firm", "konta-dla-firm"];
    }
  } else if (profile.goal === "insurance") {
    targetCategories =
      profile.insuranceType === "acoc"
        ? ["ubezpieczenia-ac-oc"]
        : ["pozostale-ubezpieczenia"];
  } else if (profile.goal === "house") {
    targetCategories = ["kredyty-hipoteczne"];
  } else if (profile.goal === "car") {
    targetCategories = ["kredyty-samochodowe"];
  } else if (profile.goal === "debt") {
    targetCategories = ["kredyty-konsolidacyjne"];
  } else if (profile.goal === "account") {
    targetCategories = ["konta-osobiste", "karty-kredytowe"];
  } else if (profile.goal === "savings") {
    if (profile.savingsType === "account") {
      targetCategories = ["konta-oszczednosciowe"];
    } else if (profile.savingsType === "investments") {
      targetCategories = ["lokaty-i-inwestycje"];
    } else {
      targetCategories = ["konta-oszczednosciowe", "lokaty-i-inwestycje"];
    }
  }

  if (profile.score === "bad") {
    targetCategories = ["chwilowki", "pozyczki", "pozyczki-bankowe-online"];
  }

  // Dopasowanie wyłącznie do istniejących kategorii w katalogu (bez sztucznego podstawiania ofert zastępczych!)
  let matched = offers.filter(
    (o) =>
      targetCategories.includes(o.category) ||
      (Array.isArray(o.categories) && o.categories.some((c) => targetCategories.includes(c)))
  );

  if (profile.excludedBank) {
    const excludedList = Array.isArray(profile.excludedBank)
      ? profile.excludedBank
      : [profile.excludedBank];
    const excludedNames = excludedList
      .map((b) => String(b || "").trim().toLowerCase())
      .filter((b) => b && !b.startsWith("brak"));
    if (excludedNames.length > 0) {
      matched = matched.filter(
        (o) => !excludedNames.some((ex) => o.name.toLowerCase().includes(ex))
      );
    }
  }

  if (matched.length === 0) {
    return [];
  }

  const getRRSO = (offer: Offer): number => {
    let rrsoStr = "";
    if (offer.params) {
      for (const key of Object.keys(offer.params)) {
        if (key.includes("rrso") || key.includes("stopa")) {
          rrsoStr = offer.params[key];
          break;
        }
      }
    }
    if (!rrsoStr && offer.features) {
      const rrsoFeature = offer.features.find((f) => f.toLowerCase().includes("rrso"));
      if (rrsoFeature) rrsoStr = rrsoFeature;
    }
    if (!rrsoStr) return Infinity;
    const match = rrsoStr.replace(",", ".").match(/[\d.]+/);
    return match ? parseFloat(match[0]) : Infinity;
  };

  const getSpeedScore = (offer: Offer): number => {
    const text = `${offer.features?.join(" ") || ""} ${offer.description || ""} ${offer.name}`.toLowerCase();
    if (text.includes("minut") || text.includes("od ręki") || text.includes("natychmiast")) return 10;
    if (text.includes("szybk") || text.includes("online")) return 5;
    return 0;
  };

  const getRelevanceScore = (offer: Offer): number => {
    const text = `${offer.name} ${offer.description || ""} ${offer.features?.join(" ") || ""}`.toLowerCase();
    let score = 0;
    if (profile.goal === "business" && profile.businessLoanType === "startup") {
      if (text.includes("startup") || text.includes("nowych firm") || text.includes("nowa firma")) {
        score += 10;
      }
    }
    if (profile.income === "expert" || profile.income === "high") {
      if (text.includes("premium") || text.includes("vip") || text.includes("gold")) score += 5;
    }
    if (profile.employment === "b2b" || profile.employment === "uoo") {
      if (text.includes("b2b") || text.includes("oświadczenie")) score += 5;
    }
    return score;
  };

  const sorted = [...matched].sort((a, b) => {
    const relDiff = getRelevanceScore(b) - getRelevanceScore(a);
    if (relDiff !== 0) return relDiff;

    const rrsoA = getRRSO(a);
    const rrsoB = getRRSO(b);
    if (rrsoA !== rrsoB) {
      if (rrsoA === Infinity) return 1;
      if (rrsoB === Infinity) return -1;
      if (Math.abs(rrsoA - rrsoB) > 0.1) return rrsoA - rrsoB;
    }

    return getSpeedScore(b) - getSpeedScore(a);
  });

  return sorted.slice(0, 12);
}

export interface CatalogServiceDeps {
  snapshotFile?: string;
  fetcher?: () => Promise<ScrapePanelResult>;
  now?: () => number;
  persistToDisk?: boolean;
}

export function createOfferCatalogService(deps: CatalogServiceDeps = {}) {
  const snapshotFile = deps.snapshotFile ?? SNAPSHOT_FILE;
  const fetcher = deps.fetcher ?? (() => fetchOffersFromPanel());
  const nowFn = deps.now ?? (() => Date.now());
  const persistToDisk = deps.persistToDisk ?? true;

  let snapshot: PersistedCatalogSnapshot = persistToDisk
    ? readSnapshotFromDisk(snapshotFile)
    : createEmptySnapshot();
  let syncInFlight: Promise<SyncSummary> | null = null;
  let schedulerTimer: NodeJS.Timeout | null = null;

  async function syncOffersCatalog(): Promise<SyncSummary> {
    if (syncInFlight) {
      return syncInFlight;
    }

    const attemptIso = new Date(nowFn()).toISOString();

    syncInFlight = (async (): Promise<SyncSummary> => {
      try {
        const result = await fetcher();
        const completedIso = result.completedAt || attemptIso;

        if (result.offers.length > 0) {
          // Sukces: zapisujemy wyłącznie zweryfikowane rekordy z pasażu
          const validOffers = result.offers.filter(isValidPersistedOffer);
          if (validOffers.length > 0) {
            snapshot = {
              offers: validOffers,
              lastSuccessAt: completedIso,
              lastAttemptAt: completedIso,
              lastError: result.categoryErrors.length > 0
                ? `Częściowy błąd synchronizacji (${result.categoryErrors.length} kategorii)`
                : null,
              syncStatus: "synced",
              stats: result.stats,
              categoryErrors: result.categoryErrors,
            };
            if (persistToDisk) writeSnapshotToDisk(snapshotFile, snapshot);

            return {
              success: true,
              preservedPrevious: false,
              offerCount: snapshot.offers.length,
              lastSyncedAt: snapshot.lastSuccessAt,
              lastAttemptAt: completedIso,
              syncStatus: snapshot.syncStatus,
              freshnessStatus: classifyOfferFreshness(snapshot.lastSuccessAt, nowFn()),
              stats: snapshot.stats,
              error: snapshot.lastError,
            };
          }
        }

        // Pusta odpowiedź lub wszystkie kategorie zawiodły: zachowujemy ostatni poprawny snapshot!
        const errorMessage =
          result.categoryErrors.length > 0
            ? `Brak pobranych ofert z pasażu (${result.categoryErrors.length} błędów)`
            : "Pasaż zwrócił pustą listę ofert";

        snapshot = {
          ...snapshot,
          lastAttemptAt: completedIso,
          lastError: errorMessage,
          syncStatus: "error",
          stats: result.stats,
          categoryErrors: result.categoryErrors,
        };
        if (persistToDisk) writeSnapshotToDisk(snapshotFile, snapshot);

        return {
          success: false,
          preservedPrevious: snapshot.offers.length > 0,
          offerCount: snapshot.offers.length,
          lastSyncedAt: snapshot.lastSuccessAt,
          lastAttemptAt: completedIso,
          syncStatus: "error",
          freshnessStatus: classifyOfferFreshness(snapshot.lastSuccessAt, nowFn()),
          stats: snapshot.stats,
          error: errorMessage,
        };
      } catch (err) {
        const message = err instanceof Error ? err.message : "Nieznany błąd synchronizacji";
        console.error("[Router] Błąd synchronizacji katalogu ofert:", message);
        snapshot = {
          ...snapshot,
          lastAttemptAt: attemptIso,
          lastError: message,
          syncStatus: "error",
        };
        if (persistToDisk) writeSnapshotToDisk(snapshotFile, snapshot);

        return {
          success: false,
          preservedPrevious: snapshot.offers.length > 0,
          offerCount: snapshot.offers.length,
          lastSyncedAt: snapshot.lastSuccessAt,
          lastAttemptAt: attemptIso,
          syncStatus: "error",
          freshnessStatus: classifyOfferFreshness(snapshot.lastSuccessAt, nowFn()),
          stats: snapshot.stats,
          error: message,
        };
      } finally {
        syncInFlight = null;
      }
    })();

    return syncInFlight;
  }

  function getCatalogSnapshot(): CatalogSnapshotResponse {
    const currentMs = nowFn();
    const freshness = classifyOfferFreshness(snapshot.lastSuccessAt, currentMs);
    const publicOffers = snapshot.offers.map((o) =>
      toPublicOffer(o, snapshot.lastSuccessAt, currentMs)
    );
    return {
      offers: publicOffers,
      lastSyncedAt: snapshot.lastSuccessAt,
      lastAttemptAt: snapshot.lastAttemptAt,
      lastError: snapshot.lastError,
      syncStatus: snapshot.syncStatus,
      freshnessStatus: freshness,
      isStale: freshness !== "fresh",
      staleThresholdHours: OFFER_STALE_THRESHOLD_MS / (60 * 60 * 1000),
      stats: snapshot.stats,
      categoryErrors: snapshot.categoryErrors,
    };
  }

  function isSyncRunning(): boolean {
    return syncInFlight !== null;
  }

  async function getLiveOffers(options?: { allowColdSync?: boolean }): Promise<Offer[]> {
    const allowColdSync = options?.allowColdSync ?? true;
    const currentMs = nowFn();

    if (allowColdSync && snapshot.offers.length === 0 && !snapshot.lastAttemptAt) {
      await syncOffersCatalog();
    } else if (allowColdSync && snapshot.lastAttemptAt) {
      const lastAttemptMs = Date.parse(snapshot.lastAttemptAt);
      if (
        Number.isFinite(lastAttemptMs) &&
        currentMs - lastAttemptMs >= getSyncIntervalMs() &&
        !syncInFlight
      ) {
        // Odświeżenie w tle bez blokowania użytkownika
        void syncOffersCatalog();
      }
    }

    return getCatalogSnapshot().offers;
  }

  async function getOffersForProfile(profile: Record<string, any>): Promise<Offer[]> {
    const allOffers = await getLiveOffers();
    if (allOffers.length === 0) {
      console.warn("[Router] getOffersForProfile: katalog ofert jest pusty.");
      return [];
    }
    return filterOffersByProfile(allOffers, profile);
  }

  async function routeOffer(offerId: string): Promise<Offer | undefined> {
    if (!offerId || typeof offerId !== "string" || !offerId.trim()) return undefined;
    const cleanId = offerId.trim();
    const allOffers = await getLiveOffers();
    const fromCatalog = allOffers.find((o) => o.id === cleanId);
    if (fromCatalog) {
      return { ...fromCatalog, sourceType: "tomasz_money_pasaz" };
    }
    return findIndependentOffer(cleanId);
  }

  function startScheduler(intervalMs?: number): void {
    if (schedulerTimer) return;
    const effectiveInterval = intervalMs ?? getSyncIntervalMs();
    schedulerTimer = setInterval(() => {
      void syncOffersCatalog();
    }, effectiveInterval);
    if (typeof schedulerTimer.unref === "function") {
      schedulerTimer.unref();
    }
  }

  function stopScheduler(): void {
    if (schedulerTimer) {
      clearInterval(schedulerTimer);
      schedulerTimer = null;
    }
  }

  return {
    syncOffersCatalog,
    getCatalogSnapshot,
    getLiveOffers,
    getOffersForProfile,
    routeOffer,
    isSyncRunning,
    startScheduler,
    stopScheduler,
  };
}

const defaultCatalogService = createOfferCatalogService();

export const syncOffersCatalog = () => defaultCatalogService.syncOffersCatalog();
export const getCatalogSnapshot = () => defaultCatalogService.getCatalogSnapshot();
export const getLiveOffers = (options?: { allowColdSync?: boolean }) =>
  defaultCatalogService.getLiveOffers(options);
export const getOffersForProfile = (profile: Record<string, any>) =>
  defaultCatalogService.getOffersForProfile(profile);
export const routeOffer = (offerId: string) => defaultCatalogService.routeOffer(offerId);
export const isOfferSyncRunning = () => defaultCatalogService.isSyncRunning();
export const startOfferSyncScheduler = (intervalMs?: number) =>
  defaultCatalogService.startScheduler(intervalMs);
export const stopOfferSyncScheduler = () => defaultCatalogService.stopScheduler();
