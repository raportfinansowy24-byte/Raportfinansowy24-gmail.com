export interface ContentAttribution {
  source?: string;
  campaign?: string;
  variant?: string;
  platform?: string;
}

const SAFE_VALUE = /^[a-zA-Z0-9_-]+$/;
const MAX_VALUE_LENGTH = 40;

/**
 * Ogranicza atrybucję do krótkich identyfikatorów kampanii.
 * Nie przyjmujemy adresów e-mail, URL-i ani znaków mogących przenosić dane osobowe.
 */
export function sanitizeAttributionValue(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const clean = value.trim().slice(0, MAX_VALUE_LENGTH);
  return clean && SAFE_VALUE.test(clean) ? clean : undefined;
}

export function sanitizeContentAttribution(input: unknown): ContentAttribution {
  const value = input && typeof input === 'object' ? input as Record<string, unknown> : {};
  const attribution: ContentAttribution = {};
  for (const key of ['source', 'campaign', 'variant', 'platform'] as const) {
    const clean = sanitizeAttributionValue(value[key]);
    if (clean) attribution[key] = clean;
  }
  return attribution;
}

export function readContentAttribution(): ContentAttribution {
  if (typeof window === 'undefined') return {};
  try {
    return sanitizeContentAttribution(Object.fromEntries(new URLSearchParams(window.location.search)));
  } catch {
    return {};
  }
}

export function buildSourceTag(attribution: ContentAttribution): string | undefined {
  if (!attribution.campaign && !attribution.variant && !attribution.platform) return undefined;
  const campaign = sanitizeAttributionValue(attribution.campaign) || 'campaign';
  const variant = sanitizeAttributionValue(attribution.variant) || 'default';
  return `short_${campaign}_${variant}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 30);
}

export function buildTrackedPath(path: string, attribution: ContentAttribution): string {
  try {
    const url = new URL(path, 'https://raport-finansowy24.local');
    const clean = sanitizeContentAttribution(attribution);
    for (const key of ['source', 'campaign', 'variant', 'platform'] as const) {
      if (clean[key] && !url.searchParams.has(key)) url.searchParams.set(key, clean[key]!);
    }
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return path;
  }
}
