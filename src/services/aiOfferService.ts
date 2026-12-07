import { fetchOffersFromApi } from "./apiClient";
import { getCurrentLanguage } from "../context/LanguageContext";

export interface Offer {
  id: string;
  name: string;
  description: string;
  interestRate: string;
  maxAmount: string;
  rrso: string;
  decisionTime: string;
  comment?: string;
  url?: string;
}

export async function getAiRecommendedOffers(quizData: Record<string, any>): Promise<Offer | null> {
  const lang = getCurrentLanguage();
  const isDe = lang === 'de';

  // 1. Pobierz aktualne oferty z serwera via cache client
  const availableOffers = await fetchOffersFromApi(quizData);
  
  if (!availableOffers || availableOffers.length === 0) {
    console.error("Brak dostępnych ofert do rekomendacji");
    return null;
  }

  // 2. Poproś serwer o wybór z aktualnych ofert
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

    // 3. Znajdź pełny obiekt oferty na podstawie ID
    const recommended = availableOffers.find((offer: any) => offer.id === result.recommendedOfferId) || availableOffers[0];
    
    if (!recommended) return null;

    // 4. Mapuj na format oczekiwany przez frontend
    return {
      id: recommended.id,
      name: recommended.name,
      description: result.reasoning || (isDe ? 'Angebot passend zu Ihrem Finanzprofil.' : 'Oferta dopasowana do Twojego profilu.'),
      interestRate: "0%", // Zastąpione przez RRSO w UI
      maxAmount: result.maxAmount || (isDe ? 'Abhängig von der Bonität' : 'Zależnie od zdolności'),
      rrso: result.rrso || "0%",
      decisionTime: result.decisionTime || "15 min",
      comment: recommended.comment,
      url: recommended.url || `/api/go?offerId=${encodeURIComponent(recommended.id)}`
    };
  } catch (error) {
    console.error("Błąd podczas pobierania rekomendacji AI:", error);
    return null;
  }
}
