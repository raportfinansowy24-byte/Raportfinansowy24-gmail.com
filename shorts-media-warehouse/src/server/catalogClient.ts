import { CatalogOffer } from './types.js';

export interface CatalogResponse {
  total: number;
  categoriesCount: number;
  categories: string[];
  fetchedAt: string;
  offers: CatalogOffer[];
  sourceMode: 'rest-api' | 'mcp-rpc';
}

export const DEFAULT_CATEGORIES: string[] = [
  'kredyty-gotowkowe',
  'kredyty-konsolidacyjne',
  'kredyty-hipoteczne',
  'kredyty-samochodowe',
  'chwilowki',
  'pozyczki',
  'pozyczki-bankowe-online',
  'konta-osobiste',
  'karty-kredytowe',
  'konta-oszczednosciowe',
  'lokaty-i-inwestycje',
  'ubezpieczenia-ac-oc',
  'pozostale-ubezpieczenia',
  'konta-dla-firm',
  'kredyty-dla-firm',
];

export async function fetchOffersCatalog(category?: string): Promise<CatalogResponse> {
  const baseUrl = (
    process.env.RAPORT_API_BASE_URL ||
    'https://ais-pre-wcica52vlfxdydssgpt4n7-970396927092.europe-west2.run.app'
  )
    .trim()
    .replace(/\/+$/, '');

  const catalogKey = (process.env.CATALOG_API_KEY || '').trim();
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (catalogKey) {
    headers['x-catalog-key'] = catalogKey;
  }

  const query = category && category !== 'all' ? `?category=${encodeURIComponent(category)}` : '';

  try {
    const res = await fetch(`${baseUrl}/api/offers/catalog${query}`, {
      method: 'GET',
      headers,
      signal: AbortSignal.timeout(15000),
    });

    if (res.ok) {
      const data = (await res.json()) as {
        total?: number;
        categoriesCount?: number;
        categories?: string[];
        fetchedAt?: string;
        offers?: CatalogOffer[];
      };

      if (Array.isArray(data.offers)) {
        return {
          total: data.total ?? data.offers.length,
          categoriesCount: data.categoriesCount ?? (data.categories?.length || DEFAULT_CATEGORIES.length),
          categories: data.categories && data.categories.length > 0 ? data.categories : DEFAULT_CATEGORIES,
          fetchedAt: data.fetchedAt || new Date().toISOString(),
          offers: data.offers,
          sourceMode: 'rest-api',
        };
      }
    }
  } catch (err) {
    console.warn('[CatalogClient] REST /api/offers/catalog niedostępny, próba przez MCP:', (err as Error).message);
  }

  // Fallback: JSON-RPC 2.0 MCP tool call get_all_offers_catalog
  const mcpRes = await fetch(`${baseUrl}/api/mcp`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(catalogKey ? { 'x-catalog-key': catalogKey } : {}),
    },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: Date.now(),
      method: 'tools/call',
      params: {
        name: 'get_all_offers_catalog',
        arguments: { category: category || 'all' },
      },
    }),
    signal: AbortSignal.timeout(15000),
  });

  if (!mcpRes.ok) {
    throw new Error(`Nie udało się pobrać katalogu ofert z ${baseUrl} (HTTP ${mcpRes.status})`);
  }

  const rpcJson = (await mcpRes.json()) as {
    result?: { content?: Array<{ type: string; text?: string }> };
    error?: { message?: string };
  };

  if (rpcJson.error) {
    throw new Error(`Błąd MCP: ${rpcJson.error.message || 'Nieznany błąd'}`);
  }

  const rawText = rpcJson.result?.content?.[0]?.text;
  if (!rawText) {
    throw new Error('Pusta odpowiedź MCP z narzędzia get_all_offers_catalog');
  }

  const parsed = JSON.parse(rawText) as {
    total?: number;
    categoriesCount?: number;
    categories?: string[];
    fetchedAt?: string;
    offers?: CatalogOffer[];
  };

  return {
    total: parsed.total ?? (parsed.offers?.length || 0),
    categoriesCount: parsed.categoriesCount ?? DEFAULT_CATEGORIES.length,
    categories: parsed.categories || DEFAULT_CATEGORIES,
    fetchedAt: parsed.fetchedAt || new Date().toISOString(),
    offers: parsed.offers || [],
    sourceMode: 'mcp-rpc',
  };
}
