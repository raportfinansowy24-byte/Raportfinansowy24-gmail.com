import type { Offer } from "./router.js";

/**
 * Niezależne oferty bezpośrednie zatwierdzone przez właściciela serwisu.
 * Są one WYDZIELONE od pasażu Tomasz Money (toomasz-money.oferty-kredytowe.pl)
 * i nigdy nie są mieszane z automatycznie pobieranym katalogiem.
 */
export const INDEPENDENT_DIRECT_OFFERS: readonly Offer[] = [
  {
    id: "revolut-direct-owner",
    name: "Revolut – Konto Wielowalutowe (link polecający)",
    category: "konta-osobiste",
    categoryLabel: "KONTA OSOBISTE",
    categories: ["konta-osobiste"],
    url: "https://revolut.com/referral/?referral-code=tomasz52u!APR1-26-AR&geo-redirect",
    description:
      "Prywatny link polecający właściciela serwisu. Oferta nie pochodzi z pasażu Tomasz Money. Aktualne limity, opłaty oraz ewentualne warunki programu poleceń sprawdź bezpośrednio w serwisie Revolut przed założeniem konta.",
    sourceLabel: "Niezależne źródło · Link polecający właściciela",
    sourceType: "independent_direct",
    verificationStatus: "needs_refresh",
    freshnessStatus: "unknown",
    isAffiliate: true,
  },
];

export function getIndependentOffers(category?: string): Offer[] {
  if (!category || category === "all") {
    return INDEPENDENT_DIRECT_OFFERS.map((o) => ({ ...o }));
  }
  const normalized = category.trim().toLowerCase();
  return INDEPENDENT_DIRECT_OFFERS.filter(
    (o) =>
      o.category === normalized ||
      (Array.isArray(o.categories) && o.categories.includes(normalized))
  ).map((o) => ({ ...o }));
}

export function findIndependentOffer(offerId: string): Offer | undefined {
  const cleanId = offerId.trim();
  if (cleanId === "revolut-direct-owner" || cleanId === "revolut-standard") {
    return { ...INDEPENDENT_DIRECT_OFFERS[0] };
  }
  return INDEPENDENT_DIRECT_OFFERS.find((o) => o.id === cleanId);
}
