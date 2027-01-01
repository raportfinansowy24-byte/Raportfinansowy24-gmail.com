import { parse, parseFragment, type DefaultTreeAdapterTypes } from "parse5";

type Parse5Element = DefaultTreeAdapterTypes.Element;
type ChildNode = DefaultTreeAdapterTypes.Node;
import crypto from "crypto";

export const OFFER_CATEGORIES = [
  "kredyty-gotowkowe",
  "kredyty-konsolidacyjne",
  "kredyty-hipoteczne",
  "kredyty-samochodowe",
  "chwilowki",
  "pozyczki",
  "pozyczki-bankowe-online",
  "konta-osobiste",
  "karty-kredytowe",
  "konta-oszczednosciowe",
  "lokaty-i-inwestycje",
  "ubezpieczenia-ac-oc",
  "pozostale-ubezpieczenia",
  "konta-dla-firm",
  "kredyty-dla-firm",
] as const;

export type OfferCategory = (typeof OFFER_CATEGORIES)[number];

export const PASAZ_HOST = "toomasz-money.oferty-kredytowe.pl";
export const PASAZ_ORIGIN = `https://${PASAZ_HOST}`;
export const PASAZ_SOURCE_LABEL = "Tomasz Money (toomasz-money.oferty-kredytowe.pl)";

/** Hosty dozwolone dla linków partnerskich z pasażu Tomasz Money. */
export const TRUSTED_PARTNER_HOSTS = [
  "tmlead.pl",
  "oferty-kredytowe.pl",
  "money2money.pl",
  "m2m.pl",
] as const;

/** Jedyny centralny próg nieaktualności danych ofertowych (24 godziny). */
export const OFFER_STALE_THRESHOLD_MS = 24 * 60 * 60 * 1000;

/** Limity bezpieczeństwa dla zapytań do pasażu. */
export const FETCH_TIMEOUT_MS = 10_000;
export const MAX_RESPONSE_BYTES = 2 * 1024 * 1024; // 2 MB

export type OfferSyncStatus = "synced" | "error" | "never";
export type OfferFreshnessStatus = "fresh" | "stale" | "unknown";

export interface ScrapedOffer {
  id: string;
  name: string;
  url: string;
  category: OfferCategory;
  categories: OfferCategory[];
  features?: string[];
  params?: Record<string, string>;
  description?: string;
  sourceUrl: string;
  sourceLabel: string;
  isAffiliate: true;
  lastSeenAt: string;
  lastSyncedAt: string;
  syncStatus: OfferSyncStatus;
  promoEndsAt?: string;
}

export interface ScrapeStats {
  fetched: number;
  skipped: number;
  duplicated: number;
  errors: number;
  categoriesProcessed: number;
  categoriesFailed: number;
}

export interface CategoryError {
  category: string;
  stage: "category_page" | "data_key" | "api_fetch" | "json_parse" | "extra_feed";
  message: string;
  httpStatus?: number;
}

export interface ScrapePanelResult {
  offers: ScrapedOffer[];
  stats: ScrapeStats;
  categoryErrors: CategoryError[];
  completedAt: string;
}

export interface FetchPanelOptions {
  fetchImpl?: typeof fetch;
  nowIso?: string;
  categories?: readonly string[];
  timeoutMs?: number;
  maxResponseBytes?: number;
  includePromotedAndNew?: boolean;
}

const DATA_KEY_PATTERN = /^[a-zA-Z0-9_-]{1,120}$/;
const ALLOWED_CATEGORY_SET = new Set<string>(OFFER_CATEGORIES);

function isPrivateOrLocalHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().trim();
  if (!host || host === "localhost" || host.endsWith(".local")) return true;
  if (host === "::1" || host === "[::1]") return true;
  // IPv4 literal check (reject raw IP targets)
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) return true;
  // IPv6 literal check
  if (host.includes(":") || host.startsWith("[")) return true;
  return false;
}

export function isHostInAllowlist(hostname: string, allowlist: readonly string[]): boolean {
  const normalized = hostname.toLowerCase().trim();
  if (isPrivateOrLocalHostname(normalized)) return false;
  return allowlist.some((allowed) => {
    const clean = allowed.toLowerCase().trim();
    return normalized === clean || normalized.endsWith(`.${clean}`);
  });
}

export function isAllowedPasazUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:") return false;
    if (parsed.username || parsed.password) return false;
    if (parsed.port && parsed.port !== "443") return false;
    return parsed.hostname.toLowerCase() === PASAZ_HOST;
  } catch {
    return false;
  }
}

export function isAllowedPartnerUrl(
  rawUrl: string,
  extraAllowedHosts: readonly string[] = []
): boolean {
  if (!rawUrl || typeof rawUrl !== "string") return false;
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
    if (parsed.username || parsed.password) return false;
    const allowlist = [...TRUSTED_PARTNER_HOSTS, ...extraAllowedHosts];
    return isHostInAllowlist(parsed.hostname, allowlist);
  } catch {
    return false;
  }
}

export function normalizeCategory(rawCategory: string): OfferCategory | null {
  const normalized = String(rawCategory || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-");
  if (ALLOWED_CATEGORY_SET.has(normalized)) {
    return normalized as OfferCategory;
  }
  return null;
}

export function sanitizePlainText(raw: string | undefined | null): string {
  if (!raw) return "";
  return String(raw)
    .replace(/[\u0000-\u001F\u007F]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function isElement(node: ChildNode): node is Parse5Element {
  return "tagName" in node && "attrs" in node;
}

function getAttr(el: Parse5Element, name: string): string | undefined {
  return el.attrs.find((a) => a.name === name)?.value;
}

function hasClass(el: Parse5Element, cls: string): boolean {
  const value = getAttr(el, "class");
  return !!value && value.split(/\s+/).includes(cls);
}

function textContent(node: ChildNode): string {
  if (node.nodeName === "#text") return (node as { value: string }).value;
  if (!("childNodes" in node)) return "";
  return node.childNodes.map((c) => textContent(c)).join("");
}

function collectElements(root: ChildNode, out: Parse5Element[] = []): Parse5Element[] {
  if (isElement(root)) out.push(root);
  if ("childNodes" in root) {
    for (const child of root.childNodes) collectElements(child, out);
  }
  if (root.nodeName === "template") {
    for (const child of (root as Parse5Element & { content: { childNodes: ChildNode[] } }).content.childNodes) {
      collectElements(child, out);
    }
  }
  return out;
}

function findFirstById(root: ChildNode, id: string): Parse5Element | null {
  for (const el of collectElements(root)) {
    if (getAttr(el, "id") === id) return el;
  }
  return null;
}

function findFirstByClass(root: ChildNode, cls: string): Parse5Element | null {
  for (const el of collectElements(root)) {
    if (hasClass(el, cls)) return el;
  }
  return null;
}

function findAllByClass(root: ChildNode, cls: string): Parse5Element[] {
  return collectElements(root).filter((el) => hasClass(el, cls));
}

function findFirstDescendant(el: Parse5Element, pred: (n: Parse5Element) => boolean): Parse5Element | null {
  for (const child of el.childNodes) {
    for (const cand of collectElements(child)) {
      if (pred(cand)) return cand;
    }
  }
  return null;
}

function findAllDescendants(el: Parse5Element, pred: (n: Parse5Element) => boolean): Parse5Element[] {
  const out: Parse5Element[] = [];
  for (const child of el.childNodes) {
    for (const cand of collectElements(child)) {
      if (pred(cand)) out.push(cand);
    }
  }
  return out;
}

export function extractDataKeyFromHtml(html: string): string | null {
  if (!html || typeof html !== "string") return null;
  const doc = parse(html);
  const el = findFirstById(doc, "category-campaigns");
  const rawKey = el ? getAttr(el, "data-key") : undefined;
  if (!rawKey) return null;
  const key = rawKey.trim();
  if (!DATA_KEY_PATTERN.test(key)) return null;
  return key;
}

export function deriveStableCampaignId(link: string): string | null {
  if (!isAllowedPartnerUrl(link)) return null;
  const trimmed = link.trim();
  const m2mMatch = trimmed.match(/\/redirect\/([0-9]+_[a-zA-Z0-9_-]+)/);
  if (m2mMatch && m2mMatch[1]) {
    const parts = m2mMatch[1].split("_");
    const campaignPart = parts.slice(1).join("_");
    if (campaignPart) {
      return `m2m-${campaignPart}`;
    }
  }
  try {
    const parsed = new URL(trimmed);
    const canonical = `${parsed.hostname.toLowerCase()}${parsed.pathname}`;
    const hash = crypto.createHash("sha256").update(canonical).digest("hex").slice(0, 12);
    return `tm-${hash}`;
  } catch {
    return null;
  }
}

function extractExplicitPromoDate(root: ChildNode): string | undefined {
  const promoEl = collectElements(root).find((el) => getAttr(el, "data-promo-ends") !== undefined);
  const promoTextEl =
    findFirstByClass(root, "promo-end-date") || findFirstByClass(root, "product__promo-end");
  const raw =
    (promoEl ? getAttr(promoEl, "data-promo-ends") : undefined) ||
    (promoTextEl ? textContent(promoTextEl) : undefined);
  const cleaned = sanitizePlainText(raw);
  if (!cleaned) return undefined;
  const isoMatch = cleaned.match(/\b(\d{4}-\d{2}-\d{2})\b/);
  if (isoMatch) return isoMatch[1];
  const plMatch = cleaned.match(/\b(\d{2})\.(\d{2})\.(\d{4})\b/);
  if (plMatch) return `${plMatch[3]}-${plMatch[2]}-${plMatch[1]}`;
  return undefined;
}

export function parseCampaignCardHtml(
  htmlString: unknown,
  categoryRaw: string,
  sourceUrl: string,
  nowIso: string
): ScrapedOffer | null {
  if (typeof htmlString !== "string" || !htmlString.trim()) return null;
  const category = normalizeCategory(categoryRaw);
  if (!category) return null;

  const root = parseFragment(htmlString);
  const all = collectElements(root);

  const nameContainer = all.find((el) => hasClass(el, "product__name")) || null;
  const nameAnchor = nameContainer
    ? findFirstDescendant(nameContainer, (n) => n.tagName === "a")
    : null;
  let name = sanitizePlainText(nameAnchor ? textContent(nameAnchor) : undefined);
  if (!name) {
    name = sanitizePlainText(nameContainer ? textContent(nameContainer) : undefined);
  }
  if (!name) {
    const legal = all.find((el) => hasClass(el, "product__legal")) || null;
    name = sanitizePlainText(legal ? getAttr(legal, "data-title") : undefined);
  }

  const linkEl = all.find((el) => el.tagName === "a" && getAttr(el, "data-href") !== undefined) || null;
  const rawLink = (linkEl ? getAttr(linkEl, "data-href") : undefined)?.trim() || "";
  if (!name || !rawLink) return null;
  if (!isAllowedPartnerUrl(rawLink)) return null;

  const id = deriveStableCampaignId(rawLink);
  if (!id) return null;

  const featureSet = new Set<string>();
  for (const container of all.filter((el) => hasClass(el, "product__features"))) {
    for (const li of findAllDescendants(container, (n) => n.tagName === "li")) {
      const text = sanitizePlainText(textContent(li));
      if (text) featureSet.add(text);
    }
  }
  const features = Array.from(featureSet);

  const params: Record<string, string> = {};
  for (const container of all.filter((el) => hasClass(el, "product__params"))) {
    for (const paramEl of findAllDescendants(container, (n) => hasClass(n, "param"))) {
      const labelEl = findFirstDescendant(paramEl, (n) => hasClass(n, "param__label"));
      const valueEl = findFirstDescendant(paramEl, (n) => hasClass(n, "param__value"));
      const label = sanitizePlainText(labelEl ? textContent(labelEl) : undefined).toLowerCase();
      const value = sanitizePlainText(valueEl ? textContent(valueEl) : undefined);
      if (label && value) {
        params[label] = value;
      }
    }
  }

  const descriptionEl =
    all.find(
      (el) =>
        hasClass(el, "product__description") ||
        hasClass(el, "product__lead") ||
        hasClass(el, "product__subtitle")
    ) || null;
  const descriptionRaw = sanitizePlainText(descriptionEl ? textContent(descriptionEl) : undefined);
  const promoEndsAt = extractExplicitPromoDate(root);

  return {
    id,
    name,
    url: rawLink,
    category,
    categories: [category],
    features: features.length > 0 ? features : undefined,
    params: Object.keys(params).length > 0 ? params : undefined,
    description: descriptionRaw || undefined,
    sourceUrl,
    sourceLabel: PASAZ_SOURCE_LABEL,
    isAffiliate: true,
    lastSeenAt: nowIso,
    lastSyncedAt: nowIso,
    syncStatus: "synced",
    promoEndsAt,
  };
}

export function mergeAndDeduplicateOffers(list: ScrapedOffer[]): {
  offers: ScrapedOffer[];
  duplicated: number;
} {
  const map = new Map<string, ScrapedOffer>();
  let duplicated = 0;

  for (const item of list) {
    const existing = map.get(item.id);
    if (!existing) {
      map.set(item.id, {
        ...item,
        categories: Array.from(new Set(item.categories)),
        features: item.features ? Array.from(new Set(item.features)) : undefined,
        params: item.params ? { ...item.params } : undefined,
      });
      continue;
    }

    duplicated += 1;
    const mergedCategories = Array.from(new Set([...existing.categories, ...item.categories]));
    const mergedFeatures = Array.from(
      new Set([...(existing.features || []), ...(item.features || [])])
    );
    const mergedParams =
      existing.params || item.params
        ? { ...(item.params || {}), ...(existing.params || {}) }
        : undefined;

    map.set(item.id, {
      ...existing,
      categories: mergedCategories,
      features: mergedFeatures.length > 0 ? mergedFeatures : undefined,
      params: mergedParams && Object.keys(mergedParams).length > 0 ? mergedParams : undefined,
      description: existing.description || item.description,
      promoEndsAt: existing.promoEndsAt || item.promoEndsAt,
      lastSeenAt: item.lastSeenAt > existing.lastSeenAt ? item.lastSeenAt : existing.lastSeenAt,
      lastSyncedAt:
        item.lastSyncedAt > existing.lastSyncedAt ? item.lastSyncedAt : existing.lastSyncedAt,
    });
  }

  return { offers: Array.from(map.values()), duplicated };
}

export function classifyOfferFreshness(
  lastSyncedAt: string | null | undefined,
  nowMs: number = Date.now(),
  thresholdMs: number = OFFER_STALE_THRESHOLD_MS
): OfferFreshnessStatus {
  if (!lastSyncedAt || typeof lastSyncedAt !== "string") return "unknown";
  const parsed = Date.parse(lastSyncedAt);
  if (!Number.isFinite(parsed)) return "unknown";
  const ageMs = nowMs - parsed;
  if (ageMs > thresholdMs) return "stale";
  return "fresh";
}

export function parseCampaignListPayload(
  payload: unknown,
  categoryRaw: string,
  sourceUrl: string,
  nowIso: string
): { offers: ScrapedOffer[]; skipped: number } {
  if (!Array.isArray(payload)) {
    return { offers: [], skipped: 1 };
  }
  const offers: ScrapedOffer[] = [];
  let skipped = 0;

  for (const item of payload) {
    const parsed = parseCampaignCardHtml(item, categoryRaw, sourceUrl, nowIso);
    if (parsed) {
      offers.push(parsed);
    } else {
      skipped += 1;
    }
  }

  return { offers, skipped };
}

async function readResponseTextWithLimit(
  response: Response,
  maxBytes: number
): Promise<string> {
  const contentLengthHeader = response.headers?.get?.("content-length");
  if (contentLengthHeader) {
    const declared = Number(contentLengthHeader);
    if (Number.isFinite(declared) && declared > maxBytes) {
      throw new Error(`Odpowiedź przekroczyła limit rozmiaru (${declared} > ${maxBytes} B)`);
    }
  }

  if (response.body && typeof response.body.getReader === "function") {
    const reader = response.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let totalBytes = 0;
    let text = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        try {
          await reader.cancel();
        } catch {
          // ignore cancel error
        }
        throw new Error(`Odpowiedź przekroczyła limit rozmiaru (${maxBytes} B)`);
      }
      text += decoder.decode(value, { stream: true });
    }
    text += decoder.decode();
    return text;
  }

  const text = await response.text();
  if (Buffer.byteLength(text, "utf-8") > maxBytes) {
    throw new Error(`Odpowiedź przekroczyła limit rozmiaru (${maxBytes} B)`);
  }
  return text;
}

async function fetchPasazText(
  url: string,
  fetchImpl: typeof fetch,
  timeoutMs: number,
  maxResponseBytes: number
): Promise<{ status: number; ok: boolean; text: string }> {
  if (!isAllowedPasazUrl(url)) {
    throw new Error(`Niedozwolony adres źródłowy pasażu: ${url}`);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new Error("timeout")), timeoutMs);

  try {
    const res = await fetchImpl(url, {
      method: "GET",
      redirect: "error",
      headers: {
        "User-Agent": "RaportFinansowy24-CatalogSync/2.0",
        Accept: "text/html,application/json;q=0.9,*/*;q=0.8",
      },
      signal: controller.signal,
    });
    if (!res.ok) {
      return { status: res.status, ok: false, text: "" };
    }
    const text = await readResponseTextWithLimit(res, maxResponseBytes);
    return { status: res.status, ok: true, text };
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchOffersFromPanel(
  options: FetchPanelOptions = {}
): Promise<ScrapePanelResult> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const nowIso = options.nowIso ?? new Date().toISOString();
  const categoriesToFetch = options.categories ?? OFFER_CATEGORIES;
  const timeoutMs = options.timeoutMs ?? FETCH_TIMEOUT_MS;
  const maxResponseBytes = options.maxResponseBytes ?? MAX_RESPONSE_BYTES;
  const includePromotedAndNew =
    options.includePromotedAndNew ??
    process.env.INCLUDE_PROMOTED_NEW_CAMPAIGNS === "true";

  const rawOffers: ScrapedOffer[] = [];
  const categoryErrors: CategoryError[] = [];
  const stats: ScrapeStats = {
    fetched: 0,
    skipped: 0,
    duplicated: 0,
    errors: 0,
    categoriesProcessed: 0,
    categoriesFailed: 0,
  };

  console.log(
    `[Scraper] Start synchronizacji pasażu ${PASAZ_HOST} (${categoriesToFetch.length} kategorii)...`
  );

  for (const catRaw of categoriesToFetch) {
    const cat = normalizeCategory(catRaw);
    if (!cat) {
      stats.skipped += 1;
      continue;
    }
    stats.categoriesProcessed += 1;
    const pageUrl = `${PASAZ_ORIGIN}/${cat}`;

    try {
      // Krok 1: Pobierz stronę kategorii, aby odczytać #category-campaigns[data-key]
      const pageRes = await fetchPasazText(pageUrl, fetchImpl, timeoutMs, maxResponseBytes);
      if (!pageRes.ok) {
        stats.errors += 1;
        stats.categoriesFailed += 1;
        categoryErrors.push({
          category: cat,
          stage: "category_page",
          message: `HTTP ${pageRes.status} podczas pobierania strony kategorii`,
          httpStatus: pageRes.status,
        });
        continue;
      }

      const dataKey = extractDataKeyFromHtml(pageRes.text);
      if (!dataKey) {
        stats.errors += 1;
        stats.categoriesFailed += 1;
        categoryErrors.push({
          category: cat,
          stage: "data_key",
          message: "Brak poprawnego atrybutu #category-campaigns[data-key]",
        });
        continue;
      }

      // Krok 2: Pobierz kampanie z /get-category-campaigns/{dataKey}
      const apiUrl = `${PASAZ_ORIGIN}/get-category-campaigns/${encodeURIComponent(dataKey)}`;
      const apiRes = await fetchPasazText(apiUrl, fetchImpl, timeoutMs, maxResponseBytes);
      if (!apiRes.ok) {
        stats.errors += 1;
        stats.categoriesFailed += 1;
        categoryErrors.push({
          category: cat,
          stage: "api_fetch",
          message: `HTTP ${apiRes.status} z endpointu kampanii`,
          httpStatus: apiRes.status,
        });
        continue;
      }

      let payload: unknown;
      try {
        payload = JSON.parse(apiRes.text);
      } catch (err) {
        stats.errors += 1;
        stats.categoriesFailed += 1;
        categoryErrors.push({
          category: cat,
          stage: "json_parse",
          message: err instanceof Error ? err.message : "Niepoprawny JSON",
        });
        continue;
      }

      if (!Array.isArray(payload)) {
        stats.errors += 1;
        stats.categoriesFailed += 1;
        categoryErrors.push({
          category: cat,
          stage: "json_parse",
          message: "Odpowiedź API nie jest tablicą",
        });
        continue;
      }

      const parsed = parseCampaignListPayload(payload, cat, pageUrl, nowIso);
      rawOffers.push(...parsed.offers);
      stats.fetched += parsed.offers.length;
      stats.skipped += parsed.skipped;
    } catch (err) {
      stats.errors += 1;
      stats.categoriesFailed += 1;
      categoryErrors.push({
        category: cat,
        stage: "api_fetch",
        message: err instanceof Error ? err.message : "Nieznany błąd pobierania",
      });
    }
  }

  // Opcjonalnie: polecane i nowe kampanie (wyłączone domyślnie, deduplikowane z kategoriami)
  if (includePromotedAndNew) {
    const extraEndpoints = [
      `${PASAZ_ORIGIN}/get-promoted-campaigns`,
      `${PASAZ_ORIGIN}/get-new-campaigns`,
    ];
    for (const extraUrl of extraEndpoints) {
      try {
        const res = await fetchPasazText(extraUrl, fetchImpl, timeoutMs, maxResponseBytes);
        if (!res.ok) continue;
        const payload = JSON.parse(res.text);
        if (!Array.isArray(payload)) continue;
        for (const item of payload) {
          if (typeof item === "string") {
            // Jeśli karta nie niesie własnej kategorii, dopasowujemy ją tylko przy istniejącym ID podczas deduplikacji
            const parsed = parseCampaignCardHtml(
              item,
              "kredyty-gotowkowe",
              extraUrl,
              nowIso
            );
            if (parsed && rawOffers.some((existing) => existing.id === parsed.id)) {
              rawOffers.push(parsed);
            }
          }
        }
      } catch (err) {
        stats.errors += 1;
        categoryErrors.push({
          category: "extra",
          stage: "extra_feed",
          message: err instanceof Error ? err.message : "Błąd pobierania dodatkowego feedu",
        });
      }
    }
  }

  const { offers, duplicated } = mergeAndDeduplicateOffers(rawOffers);
  stats.duplicated = duplicated;

  console.log(
    `[Scraper] Zakończono: pobrano=${stats.fetched}, unikalnych=${offers.length}, zdublowanych=${stats.duplicated}, pominiętych=${stats.skipped}, błędów=${stats.errors}.`
  );

  return {
    offers,
    stats,
    categoryErrors,
    completedAt: nowIso,
  };
}
