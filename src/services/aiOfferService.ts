import { fetchOffersFromApi } from "./apiClient";
import { getCurrentLanguage } from "../context/LanguageContext";

export interface Offer {
  id: string;
  name: string;
  description: string;
  interestRate?: string;
  maxAmount?: string;
  rrso?: string;
  decisionTime?: string;
  comment?: string;
  url?: string;
  sourceLabel?: string;
  freshnessStatus?: 'fresh' | 'stale' | 'unknown';
  verificationStatus?: 'verified' | 'needs_refresh';
  lastSyncedAt?: string;
  features?: string[];
  params?: Record<string, string>;
}

export async function getAiRecommendedOffers(quizData: Record<string, any>): Promise<Offer | null> {
  const lang = getCurrentLanguage();
  const isDe = lang === 'de';

  const availableOffers = await fetchOffersFromApi(quizData);

  if (!availableOffers || availableOffers.length === 0) {
    return null;
  }

  try {
    const response = await fetch('/api/ai-offers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ quizData, availableOffers, lang })
    });

    if (!response.ok) {
      throw new Error(`Błąd serwera: ${response.status}`);
    }

    const result = await response.json();
    const recommended = availableOffers.find((offer) => offer.id === result.recommendedOfferId) || availableOffers[0];

    if (!recommended) return null;

    const params = recommended.params || {};
    return {
      id: recommended.id,
      name: recommended.name,
      description:
        (typeof result.reasoning === 'string' && result.reasoning.trim()) ||
        recommended.description ||
        (isDe ? 'Angebot aus dem aktuellen Katalog anhand Ihrer Auswahl.' : 'Oferta wybrana z aktualnego katalogu według podanych kryteriów.'),
      interestRate: params.oprocentowanie || undefined,
      maxAmount: result.maxAmount || params.kwota || params['maks. kwota'] || undefined,
      rrso: result.rrso || params.rrso || undefined,
      decisionTime: result.decisionTime || params.decyzja || params['czas decyzji'] || undefined,
      comment: recommended.comment,
      url: `/api/go?offerId=${encodeURIComponent(recommended.id)}`,
      sourceLabel: recommended.sourceLabel,
      freshnessStatus: recommended.freshnessStatus,
      verificationStatus: recommended.verificationStatus,
      lastSyncedAt: recommended.lastSyncedAt || recommended.lastCheckedDate,
      features: recommended.features,
      params: recommended.params,
    };
  } catch (error) {
    console.error("Błąd podczas pobierania rekomendacji AI:", error);
    return null;
  }
}
