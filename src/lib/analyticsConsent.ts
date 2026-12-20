import { readContentAttribution, sanitizeAttributionValue } from './attribution';

export type ConsentStatus = 'unset' | 'accepted' | 'rejected';

export type FunnelEventName =
  | 'need_selected'
  | 'wizard_opened'
  | 'wizard_completed'
  | 'calc_started'
  | 'calc_completed'
  | 'offer_terms_opened'
  | 'partner_click'
  | 'b2b_sample_viewed'
  | 'b2b_package_interest'
  | 'guide_viewed'
  | 'methodology_viewed';

export interface SafeFunnelPayload {
  category?: string;
  step?: string;
  route?: string;
  offerId?: string;
  packageId?: string;
  slug?: string;
}

const CONSENT_STORAGE_KEY = 'rf24_analytics_consent_v1';

const consentListeners = new Set<(status: ConsentStatus) => void>();

export function getAnalyticsConsent(): ConsentStatus {
  if (typeof window === 'undefined') return 'unset';
  try {
    const raw = localStorage.getItem(CONSENT_STORAGE_KEY);
    if (raw === 'accepted' || raw === 'rejected') return raw;
  } catch {
    // ignore storage errors
  }
  return 'unset';
}

export function setAnalyticsConsent(status: 'accepted' | 'rejected'): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(CONSENT_STORAGE_KEY, status);
  } catch {
    // ignore storage errors
  }
  consentListeners.forEach((cb) => cb(status));
}

export function resetAnalyticsConsent(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(CONSENT_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
  consentListeners.forEach((cb) => cb('unset'));
}

export function subscribeAnalyticsConsent(listener: (status: ConsentStatus) => void): () => void {
  consentListeners.add(listener);
  return () => {
    consentListeners.delete(listener);
  };
}

/**
 * Privacy-safe funnel event dispatcher.
 * - Never fires before explicit user consent ('accepted').
 * - Strictly sanitizes payload so NO emails, names, NIP/KRS, loan amounts, or income data enter analytics.
 */
export function trackFunnelEvent(eventName: FunnelEventName, payload: SafeFunnelPayload = {}): void {
  if (typeof window === 'undefined') return;
  if (getAnalyticsConsent() !== 'accepted') return;

  const attribution = readContentAttribution();
  const safeEvent: Record<string, string> = {
    event: `rf24_${eventName}`,
  };

  const fields: Array<[keyof SafeFunnelPayload, string]> = [
    ['category', 'category'],
    ['step', 'step'],
    ['route', 'route'],
    ['offerId', 'offer_id'],
    ['packageId', 'package_id'],
    ['slug', 'guide_slug'],
  ];

  for (const [src, target] of fields) {
    const clean = sanitizeAttributionValue(
      typeof payload[src] === 'string' ? payload[src]!.replace(/\//g, '_') : undefined
    );
    if (clean) safeEvent[target] = clean;
  }

  if (attribution.source) safeEvent.attr_source = attribution.source;
  if (attribution.campaign) safeEvent.attr_campaign = attribution.campaign;
  if (attribution.variant) safeEvent.attr_variant = attribution.variant;
  if (attribution.platform) safeEvent.attr_platform = attribution.platform;

  const win = window as Window & { dataLayer?: Array<Record<string, string>> };
  if (!Array.isArray(win.dataLayer)) {
    win.dataLayer = [];
  }
  win.dataLayer.push(safeEvent);
}
