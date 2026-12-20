export interface Offer {
  id: string;
  name: string;
  category: string;
  categoryLabel?: string;
  categories?: string[];
  url: string;
  goUrl?: string;
  features?: string[];
  params?: Record<string, string>;
  description?: string;
  comment?: string;
  sourceUrl?: string;
  sourceLabel?: string;
  sourceType?: 'tomasz_money_pasaz' | 'independent_direct';
  verificationStatus?: 'verified' | 'needs_refresh';
  freshnessStatus?: 'fresh' | 'stale' | 'unknown';
  lastCheckedDate?: string;
  lastSeenAt?: string;
  lastSyncedAt?: string;
  syncStatus?: 'synced' | 'error' | 'never';
  promoEndsAt?: string;
  bonusBreakdown?: string;
  keyFees?: string;
  totalCostNote?: string;
  representativeExample?: string;
  isAffiliate?: boolean;
}

export interface CatalogResponse {
  total: number;
  categoriesCount: number;
  categories: string[];
  lastSyncedAt: string | null;
  lastAttemptAt: string | null;
  lastError: string | null;
  syncStatus: 'synced' | 'error' | 'never';
  freshnessStatus: 'fresh' | 'stale' | 'unknown';
  isStale: boolean;
  staleThresholdHours: number;
  offers: Offer[];
  independentOffers?: Offer[];
}

const cache = new Map<string, { timestamp: number; data: Offer[] }>();
const catalogCache = new Map<string, { timestamp: number; data: CatalogResponse }>();
const CACHE_DURATION_MS = 1000 * 60 * 5; // 5 minut cache'u po stronie klienta

export async function fetchOffersFromApi(filterData: Record<string, unknown> = {}): Promise<Offer[]> {
  const cacheKey = JSON.stringify(filterData);
  const now = Date.now();
  const cached = cache.get(cacheKey);

  if (cached && now - cached.timestamp < CACHE_DURATION_MS) {
    return cached.data;
  }

  try {
    const response = await fetch('/api/offers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(filterData),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    const list: Offer[] = Array.isArray(data) ? data : [];
    cache.set(cacheKey, { timestamp: now, data: list });
    return list;
  } catch (error) {
    console.error('Błąd pobierania ofert z API:', error);
    if (cached) {
      return cached.data;
    }
    return [];
  }
}

export async function fetchOfferCatalog(options?: {
  category?: string;
  limit?: number;
}): Promise<CatalogResponse> {
  const params = new URLSearchParams();
  if (options?.category) params.set('category', options.category);
  if (options?.limit && options.limit > 0) params.set('limit', String(options.limit));
  const query = params.toString();
  const cacheKey = query || 'all';
  const now = Date.now();
  const cached = catalogCache.get(cacheKey);

  if (cached && now - cached.timestamp < CACHE_DURATION_MS) {
    return cached.data;
  }

  try {
    const response = await fetch(`/api/offers/catalog${query ? `?${query}` : ''}`);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const data = (await response.json()) as CatalogResponse;
    const normalized: CatalogResponse = {
      ...data,
      offers: Array.isArray(data.offers) ? data.offers : [],
    };
    catalogCache.set(cacheKey, { timestamp: now, data: normalized });
    return normalized;
  } catch (error) {
    console.error('Błąd pobierania katalogu ofert:', error);
    if (cached) {
      return cached.data;
    }
    return {
      total: 0,
      categoriesCount: 0,
      categories: [],
      lastSyncedAt: null,
      lastAttemptAt: null,
      lastError: error instanceof Error ? error.message : 'Błąd połączenia z katalogiem',
      syncStatus: 'error',
      freshnessStatus: 'unknown',
      isStale: true,
      staleThresholdHours: 24,
      offers: [],
    };
  }
}
