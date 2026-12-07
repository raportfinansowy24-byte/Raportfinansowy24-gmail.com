import { fetchOffersFromApi } from '../services/apiClient';
import { getCurrentLanguage } from '../context/LanguageContext';

export type OfferToastCategory = 'ranking_change' | 'new_account' | 'preference_match';

export interface OfferToastItem {
  id: string;
  category: OfferToastCategory;
  title: string;
  message: string;
  offerId?: string;
  offerName?: string;
  badge?: string;
  route?: string;
  routeLabel?: string;
  durationMs: number;
  createdAt: number;
}

export type OfferToastInput = Omit<OfferToastItem, 'id' | 'createdAt' | 'durationMs'> & {
  id?: string;
  durationMs?: number;
};

interface CatalogSnapshot {
  updatedAt: number;
  accountTopIds: string[];
  accountNamesById: Record<string, string>;
  preferredKey: string | null;
  preferredRoute: string | null;
  preferredOfferIds: string[];
  preferredNamesById: Record<string, string>;
}

interface UserPreferenceProfile {
  key: string;
  route: string;
  routeLabel: string;
  filterPayload: Record<string, unknown>;
  summaryLabel: string;
}

const TOAST_EVENT_NAME = 'rf24:offer-toast';
const PREFS_EVENT_NAME = 'rf24:prefs-updated';
const SNAPSHOT_STORAGE_KEY = 'rf24_offer_ranking_snapshot_v1';
const SESSION_INIT_KEY = 'rf24_toast_session_notified_v1';
const MUTED_STORAGE_KEY = 'rf24_offer_toasts_muted_v1';

export function emitOfferToast(input: OfferToastInput): void {
  if (typeof window === 'undefined') return;
  try {
    if (localStorage.getItem(MUTED_STORAGE_KEY) === 'true') return;
  } catch {
    // ignore storage errors
  }

  const item: OfferToastItem = {
    id: input.id || `toast-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    category: input.category,
    title: input.title,
    message: input.message,
    offerId: input.offerId,
    offerName: input.offerName,
    badge: input.badge,
    route: input.route,
    routeLabel: input.routeLabel,
    durationMs: input.durationMs ?? 9000,
    createdAt: Date.now(),
  };

  window.dispatchEvent(new CustomEvent<OfferToastItem>(TOAST_EVENT_NAME, { detail: item }));
}

export function subscribeOfferToasts(handler: (toast: OfferToastItem) => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const listener = (event: Event) => {
    const customEvent = event as CustomEvent<OfferToastItem>;
    if (customEvent.detail) {
      handler(customEvent.detail);
    }
  };
  window.addEventListener(TOAST_EVENT_NAME, listener);
  return () => window.removeEventListener(TOAST_EVENT_NAME, listener);
}

export function notifyPreferencesUpdated(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(PREFS_EVENT_NAME));
}

export function subscribePreferencesUpdated(handler: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(PREFS_EVENT_NAME, handler);
  return () => window.removeEventListener(PREFS_EVENT_NAME, handler);
}

export function isOfferToastsMuted(): boolean {
  try {
    return localStorage.getItem(MUTED_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setOfferToastsMuted(muted: boolean): void {
  try {
    if (muted) {
      localStorage.setItem(MUTED_STORAGE_KEY, 'true');
    } else {
      localStorage.removeItem(MUTED_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

function readStoredJson<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function detectUserPreferenceProfile(isDe: boolean): UserPreferenceProfile | null {
  const quizData = readStoredJson<Record<string, any>>('quizData');
  if (quizData?.goal && quizData.goal !== 'account') {
    const goal = String(quizData.goal);
    const score = String(quizData.score || 'good');
    return {
      key: `loan:${goal}:${score}:${quizData.income || ''}:${quizData.employment || ''}`,
      route: goal === 'house' ? '/mortgage' : goal === 'savings' ? '/savings' : '/loan',
      routeLabel:
        goal === 'house'
          ? isDe ? 'Hypothekenrechner' : 'Symulator hipoteki'
          : goal === 'savings'
          ? isDe ? 'Sparplan' : 'Plan oszczędności'
          : isDe ? 'Kreditangebote' : 'Oferty kredytów',
      filterPayload: {
        goal,
        score,
        amount: quizData.amount,
        income: quizData.income,
        employment: quizData.employment,
        businessType: quizData.businessType,
        businessLoanType: quizData.businessLoanType,
        excludedBank: quizData.excludedBank,
      },
      summaryLabel: isDe ? 'Kredit & Finanzierung' : 'kredytu i finansowania',
    };
  }

  const mortgageState = readStoredJson<{ propertyValue?: number; downPayment?: number; years?: number }>('rf24_mortgage_state');
  if (mortgageState && typeof mortgageState.propertyValue === 'number') {
    return {
      key: `mortgage:${Math.round(mortgageState.propertyValue / 50000)}:${mortgageState.years || 25}`,
      route: '/mortgage',
      routeLabel: isDe ? 'Baufinanzierung ansehen' : 'Zobacz hipotekę',
      filterPayload: {
        goal: 'house',
        propertyValue: mortgageState.propertyValue,
        downPayment: mortgageState.downPayment,
        years: mortgageState.years,
        score: 'good',
      },
      summaryLabel: isDe ? 'Baufinanzierung' : 'kredytu hipotecznego',
    };
  }

  const savingsState = readStoredJson<{ targetAmount?: number; years?: number }>('rf24_savings_state');
  if (savingsState && typeof savingsState.targetAmount === 'number') {
    return {
      key: `savings:${Math.round(savingsState.targetAmount / 10000)}:${savingsState.years || 5}`,
      route: '/savings',
      routeLabel: isDe ? 'Sparen ansehen' : 'Zobacz oszczędności',
      filterPayload: {
        goal: 'savings',
        targetAmount: savingsState.targetAmount,
        years: savingsState.years,
      },
      summaryLabel: isDe ? 'Sparen & Einlagen' : 'oszczędności i lokat',
    };
  }

  const kontaState = readStoredJson<{ filter?: string; spend?: number }>('rf24_konta_state');
  if (kontaState?.filter && kontaState.filter !== 'all') {
    const isSavingsFilter = kontaState.filter === 'savings';
    return {
      key: `konta:${kontaState.filter}`,
      route: '/konta',
      routeLabel: isDe ? 'Konten-Ranking' : 'Ranking kont',
      filterPayload: isSavingsFilter ? { goal: 'savings', savingsType: 'account' } : { goal: 'account' },
      summaryLabel: isSavingsFilter
        ? isDe ? 'Sparkonten' : 'kont oszczędnościowych'
        : isDe ? 'Konten mit Prämie' : 'kont z premią',
    };
  }

  return null;
}

function saveSnapshot(snapshot: CatalogSnapshot): void {
  try {
    localStorage.setItem(SNAPSHOT_STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // ignore storage errors
  }
}

export async function evaluateCatalogAndPreferenceUpdates(): Promise<void> {
  if (typeof window === 'undefined' || isOfferToastsMuted()) return;

  try {
    const accountOffers = await fetchOffersFromApi({ goal: 'account' });
    if (!Array.isArray(accountOffers) || accountOffers.length === 0) return;

    const accountTopIds = accountOffers.map((o: any) => String(o.id));
    const accountNamesById: Record<string, string> = {};
    for (const o of accountOffers) {
      if (o?.id && o?.name) {
        accountNamesById[String(o.id)] = String(o.name);
      }
    }

    const isDe = getCurrentLanguage() === 'de';
    const prefProfile = detectUserPreferenceProfile(isDe);
    let preferredOffers: any[] = [];
    if (prefProfile) {
      preferredOffers = await fetchOffersFromApi(prefProfile.filterPayload);
    }

    const preferredOfferIds = Array.isArray(preferredOffers)
      ? preferredOffers.map((o: any) => String(o.id))
      : [];
    const preferredNamesById: Record<string, string> = {};
    if (Array.isArray(preferredOffers)) {
      for (const o of preferredOffers) {
        if (o?.id && o?.name) {
          preferredNamesById[String(o.id)] = String(o.name);
        }
      }
    }

    const prevSnapshot = readStoredJson<CatalogSnapshot>(SNAPSHOT_STORAGE_KEY);
    const nextSnapshot: CatalogSnapshot = {
      updatedAt: Date.now(),
      accountTopIds,
      accountNamesById,
      preferredKey: prefProfile?.key ?? null,
      preferredRoute: prefProfile?.route ?? null,
      preferredOfferIds,
      preferredNamesById,
    };

    if (!prevSnapshot) {
      saveSnapshot(nextSnapshot);

      let alreadyNotifiedThisSession = false;
      try {
        alreadyNotifiedThisSession = sessionStorage.getItem(SESSION_INIT_KEY) === 'true';
        sessionStorage.setItem(SESSION_INIT_KEY, 'true');
      } catch {
        // ignore
      }

      if (alreadyNotifiedThisSession) return;

      if (prefProfile && preferredOffers.length > 0) {
        const topPref = preferredOffers[0];
        emitOfferToast({
          id: `init-pref-${topPref.id}`,
          category: 'preference_match',
          title: isDe
            ? `Aktuelle Angebote für Profil ${prefProfile.summaryLabel}`
            : `Aktualne oferty dla profilu ${prefProfile.summaryLabel}`,
          message: isDe
            ? `Nummer 1 im Vergleich für Ihre Parameter: ${topPref.name}.`
            : `Numer 1 w zestawieniu dla Twoich parametrów: ${topPref.name}.`,
          offerId: String(topPref.id),
          offerName: String(topPref.name),
          badge: topPref.comment || (isDe ? 'Passend' : 'Dopasowano'),
          route: prefProfile.route,
          routeLabel: prefProfile.routeLabel,
        });
      } else {
        const topAccount = accountOffers[0];
        emitOfferToast({
          id: `init-account-${topAccount.id}`,
          category: 'ranking_change',
          title: isDe ? 'Bankkonten-Ranking aktualisiert' : 'Ranking kont bankowych zaktualizowany',
          message: isDe
            ? `Aktueller Spitzenreiter im Konten-Ranking: ${topAccount.name}${topAccount.comment ? ` (${topAccount.comment})` : ''}.`
            : `Obecny lider rankingu kont: ${topAccount.name}${topAccount.comment ? ` (${topAccount.comment})` : ''}.`,
          offerId: String(topAccount.id),
          offerName: String(topAccount.name),
          badge: isDe ? 'Konten-Ranking' : 'Ranking kont',
          route: '/konta',
          routeLabel: isDe ? 'Ranking ansehen' : 'Zobacz ranking',
        });
      }
      return;
    }

    // 1. Wykrycie nowych kont w rankingu
    const prevAccountSet = new Set(prevSnapshot.accountTopIds || []);
    const newlyAddedAccounts = accountOffers.filter((o: any) => !prevAccountSet.has(String(o.id)));

    if (newlyAddedAccounts.length > 0) {
      const newest = newlyAddedAccounts[0];
      emitOfferToast({
        id: `new-account-${newest.id}`,
        category: 'new_account',
        title: isDe ? 'Neues Angebot im Bankkonten-Ranking' : 'Nowa oferta w rankingu kont bankowych',
        message: isDe
          ? `${newest.name} ist neu in der aktuellen Girokonto-Übersicht.`
          : `${newest.name} dołączyła do aktualnego zestawienia kont osobistych.`,
        offerId: String(newest.id),
        offerName: String(newest.name),
        badge: newest.comment || (isDe ? 'Neuheit' : 'Nowość'),
        route: '/konta',
        routeLabel: isDe ? 'Ranking prüfen' : 'Sprawdź ranking',
      });
    } else {
      // 2. Wykrycie zmian kolejności w Top 3 rankingu kont bankowych
      const prevTop3 = (prevSnapshot.accountTopIds || []).slice(0, 3);
      const nextTop3 = accountTopIds.slice(0, 3);
      const top3Changed =
        prevTop3.length > 0 &&
        nextTop3.length > 0 &&
        (prevTop3[0] !== nextTop3[0] ||
          prevTop3.some((id, idx) => nextTop3[idx] !== id));

      if (top3Changed) {
        const leader = accountOffers[0];
        emitOfferToast({
          id: `ranking-shift-${nextTop3.join('-')}`,
          category: 'ranking_change',
          title: isDe ? 'Veränderung in den Top 3 der Bankkonten' : 'Zmiana w czołówce rankingu kont',
          message: isDe
            ? `Die Top-3-Reihenfolge der Bankkonten hat sich geändert. Aktueller Spitzenreiter: ${leader.name}.`
            : `Zmieniła się kolejność Top 3 kont bankowych. Aktualny lider: ${leader.name}.`,
          offerId: String(leader.id),
          offerName: String(leader.name),
          badge: isDe ? 'Ranking-Update' : 'Zmiana rankingu',
          route: '/konta',
          routeLabel: isDe ? 'Änderungen ansehen' : 'Zobacz zmiany',
        });
      }
    }

    // 3. Wykrycie nowych ofert lub zmian pod zapisane preferencje użytkownika
    if (prefProfile && preferredOffers.length > 0) {
      const samePrefKey = prevSnapshot.preferredKey === prefProfile.key;
      const prevPrefSet = new Set(prevSnapshot.preferredOfferIds || []);
      const newMatchedOffers = samePrefKey
        ? preferredOffers.filter((o: any) => !prevPrefSet.has(String(o.id)))
        : [];
      const topPrefChanged =
        samePrefKey &&
        prevSnapshot.preferredOfferIds.length > 0 &&
        prevSnapshot.preferredOfferIds[0] !== preferredOfferIds[0];

      if (newMatchedOffers.length > 0) {
        const newestMatch = newMatchedOffers[0];
        emitOfferToast({
          id: `pref-new-${newestMatch.id}`,
          category: 'preference_match',
          title: isDe ? 'Neues Angebot passt zu Ihren Präferenzen' : 'Nowa oferta spełnia Twoje preferencje',
          message: isDe
            ? `Für Ihr Profil ${prefProfile.summaryLabel} gibt es ein neues Angebot: ${newestMatch.name}.`
            : `Dla Twojego profilu ${prefProfile.summaryLabel} pojawiła się oferta: ${newestMatch.name}.`,
          offerId: String(newestMatch.id),
          offerName: String(newestMatch.name),
          badge: newestMatch.comment || (isDe ? 'Neues Angebot' : 'Nowa oferta'),
          route: prefProfile.route,
          routeLabel: prefProfile.routeLabel,
        });
      } else if (!samePrefKey || topPrefChanged) {
        const topMatch = preferredOffers[0];
        emitOfferToast({
          id: `pref-top-${prefProfile.key}-${topMatch.id}`,
          category: 'preference_match',
          title: samePrefKey
            ? isDe ? 'Neuer Spitzenreiter für Ihre Präferenzen' : 'Zmiana lidera dla Twoich preferencji'
            : isDe
            ? `Angebote für Profil ${prefProfile.summaryLabel} aktualisiert`
            : `Zaktualizowano oferty dla profilu ${prefProfile.summaryLabel}`,
          message: isDe
            ? `Derzeit am besten passendes Angebot: ${topMatch.name}.`
            : `Najwyżej dopasowana oferta teraz: ${topMatch.name}.`,
          offerId: String(topMatch.id),
          offerName: String(topMatch.name),
          badge: topMatch.comment || (isDe ? 'Passend' : 'Dopasowano'),
          route: prefProfile.route,
          routeLabel: prefProfile.routeLabel,
        });
      }
    }

    saveSnapshot(nextSnapshot);
  } catch {
    // Nie przerywamy działania aplikacji w przypadku błędu sieci
  }
}
