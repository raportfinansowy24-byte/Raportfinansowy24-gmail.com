export interface Offer {
  id: string;
  name: string;
  category: string;
  categories?: string[];
  url: string;
  features?: string[];
  params?: Record<string, string>;
  comment?: string;
  sourceLabel?: string;
  verificationStatus?: 'verified' | 'needs_refresh';
  lastCheckedDate?: string;
  bonusBreakdown?: string;
  keyFees?: string;
  totalCostNote?: string;
  representativeExample?: string;
  isAffiliate?: boolean;
}

const cache = new Map<string, { timestamp: number; data: Offer[] }>();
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
