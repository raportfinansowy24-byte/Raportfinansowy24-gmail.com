import { fetchOffersFromPanel, OFFER_CATEGORIES, ScrapedOffer } from './scraper.js';

export { OFFER_CATEGORIES };

export interface Offer {
  id: string;
  name: string;
  category: string;
  categories?: string[];
  url: string;
  features?: string[];
  params?: Record<string, string>;
  comment?: string;
}

// Cache dla pobranych ofert, aby nie obciążać serwera przy każdym zapytaniu
let cachedOffers: Offer[] = [];
let lastFetchTime = 0;
const CACHE_DURATION_MS = 1000 * 60 * 60; // 1 godzina

export async function getLiveOffers(): Promise<Offer[]> {
  const now = Date.now();
  
  // Zwróć z cache jeśli są aktualne
  if (cachedOffers.length > 0 && (now - lastFetchTime) < CACHE_DURATION_MS) {
    return cachedOffers;
  }

  try {
    const scraped = await fetchOffersFromPanel();
    
    let offers: Offer[] = [];
    if (scraped.length > 0) {
      offers = scraped.map(s => ({
        id: s.id,
        name: s.name,
        category: s.category, // Główna kategoria
        categories: s.categories, // Wszystkie kategorie gdzie oferta występuje
        url: s.url,
        features: s.features,
        params: s.params,
        comment: s.comment
      }));
    }

    // Dodajemy bezpośrednie oferty partnerskie (Direct / Referral)
    const revolutBase = {
      url: "https://revolut.com/referral/?referral-code=tomasz52u!APR1-26-AR&geo-redirect",
      features: ["Ponad 70 mln użytkowników", "Karta wielowalutowa", "Bonus na start"]
    };

    offers.push({
      ...revolutBase,
      id: "direct-revolut-personal",
      name: "Revolut - Konto Osobiste",
      category: "konta-osobiste",
      categories: ["konta-osobiste"],
      comment: "Konto bez opłat"
    });

    offers.push({
      ...revolutBase,
      id: "direct-revolut-savings",
      name: "Revolut - Konto Oszczędnościowe",
      category: "konta-oszczednosciowe",
      categories: ["konta-oszczednosciowe"],
      features: ["Wysokie oprocentowanie", "Dostęp do środków 24/7", "Ponad 70 mln użytkowników"],
      comment: "Codzienny zysk"
    });

    offers.push({
      ...revolutBase,
      id: "direct-revolut-investments",
      name: "Revolut - Inwestycje i Lokaty",
      category: "lokaty-i-inwestycje",
      categories: ["lokaty-i-inwestycje"],
      features: ["Inwestuj od 1 EUR", "Akcje, krypto i towary", "Lokaty terminowe"],
      comment: "Tanie inwestowanie"
    });

    // Gwarantowane oferty kont bankowych (Partner M2M & Direct)
    // Gwarantowane oferty kont bankowych (Partner M2M & Direct - 100% aktywne kampanie z kodem 302 do banku)
    const accountBaseOffers: Offer[] = [
      {
        id: "revolut-standard",
        name: "Revolut – Nowoczesne Konto Wielowalutowe",
        category: "konta-osobiste",
        categories: ["konta-osobiste", "konta-oszczednosciowe"],
        url: "https://revolut.com/referral/?referral-code=tomasz52u!APR1-26-AR&geo-redirect",
        features: ["Wymiana ponad 30 walut bez spreadu", "Darmowe wypłaty z bankomatów", "Do 150 zł premii"],
        comment: "Wielowalutowe 0 zł"
      },
      {
        id: "mbank-ekonto",
        name: "eKonto do usług – mBank",
        category: "konta-osobiste",
        categories: ["konta-osobiste"],
        url: "https://tmlead.pl/redirect/388900_1498",
        features: ["0 zł za prowadzenie", "0 zł za wypłaty BLIK", "Nawet 550 zł premii"],
        comment: "Premia do 550 zł"
      },
      {
        id: "pekao-przekorzystne",
        name: "Konto Przekorzystne – Bank Pekao S.A.",
        category: "konta-osobiste",
        categories: ["konta-osobiste", "konta-oszczednosciowe"],
        url: "https://tmlead.pl/redirect/388900_1134",
        features: ["0 zł za prowadzenie i kartę", "Do 300 zł premii na start", "7.0% na koncie oszczędnościowym"],
        comment: "Bonusy do 2700 zł"
      },
      {
        id: "pko-konto-za-zero",
        name: "PKO Konto za Zero – PKO Bank Polski",
        category: "konta-osobiste",
        categories: ["konta-osobiste"],
        url: "https://tmlead.pl/redirect/388900_3055",
        features: ["0 zł za konto", "Nawet 900 zł premii i zwrotów", "Aplikacja IKO #1 w Europie"],
        comment: "Bonus do 900 zł"
      },
      {
        id: "velobank-konto",
        name: "VeloKonto – Bankowość z Cashbackiem",
        category: "konta-osobiste",
        categories: ["konta-osobiste", "konta-oszczednosciowe"],
        url: "https://tmlead.pl/redirect/388900_2654",
        features: ["7.5% na koncie oszczędnościowym", "Do 650 zł zwrotu (cashback 5%)", "0 zł bezwarunkowo"],
        comment: "7.5% oszczędności"
      },
      {
        id: "millennium-360",
        name: "Millennium 360° – Uniwersalne Konto",
        category: "konta-osobiste",
        categories: ["konta-osobiste"],
        url: "https://tmlead.pl/redirect/388900_2402",
        features: ["0 zł za bankomaty na świecie", "Pakiet walutowy bez prowizji", "Nawet do 1000 zł w promocjach"],
        comment: "Premia do 1000 zł"
      },
      {
        id: "alior-konto",
        name: "Alior Konto z Nagrodami – Alior Bank",
        category: "konta-osobiste",
        categories: ["konta-osobiste"],
        url: "https://tmlead.pl/redirect/388900_2861",
        features: ["Nagrody do 1300 zł", "Konto oszczędnościowe do 5,5%", "11 korzyści do wyboru"],
        comment: "Nagrody do 1300 zł"
      },
      {
        id: "santander-konto-jakie-chce",
        name: "Konto Santander z nagrodami",
        category: "konta-osobiste",
        categories: ["konta-osobiste"],
        url: "https://tmlead.pl/redirect/388900_3055",
        features: ["Do 900 zł w bonusach", "Zwrot za rachunki domowe", "0 zł za przelewy natychmiastowe"],
        comment: "Bonusy do 900 zł"
      },
      {
        id: "ing-direct",
        name: "Konto z Lwem Direct – ING Bank Śląski",
        category: "konta-osobiste",
        categories: ["konta-osobiste"],
        url: "https://tmlead.pl/redirect/388900_1134",
        features: ["Aplikacja bankowa #1", "Smart Saver cele oszczędnościowe", "Do 500 zł premii"],
        comment: "Aplikacja #1"
      }
    ];

    for (const aOffer of accountBaseOffers) {
      if (!offers.some(o => o.id === aOffer.id)) {
        offers.push(aOffer);
      }
    }

    // Gwarantowane oferty kredytów hipotecznych (Partner M2M)
    const mortgageBaseOffers: Offer[] = [
      {
        id: "m2m-2160",
        name: "Bank Pekao - Kredyt mieszkaniowy",
        category: "kredyty-hipoteczne",
        categories: ["kredyty-hipoteczne"],
        url: "https://tmlead.pl/redirect/388900_2160",
        features: ["Finansowanie do 90% LTV", "0 zł prowizji dla klientów z kontem", "Okres spłaty do 30 lat", "Stałe lub zmienne oprocentowanie"],
        params: { "rrso": "7.82%", "marża": "od 1.84%", "prowizja": "0%" },
        comment: "Najniższa marża"
      },
      {
        id: "m2m-2374",
        name: "Bank Millennium - Kredyt hipoteczny",
        category: "kredyty-hipoteczne",
        categories: ["kredyty-hipoteczne"],
        url: "https://tmlead.pl/redirect/388900_2374",
        features: ["0 zł prowizji na start", "Wakacje kredytowe raz w roku", "Możliwość wcześniejszej spłaty bez opłat", "Do 35 lat kredytowania"],
        params: { "rrso": "7.95%", "prowizja": "0 zł", "wkład własny": "od 10%" },
        comment: "0 zł prowizji"
      },
      {
        id: "m2m-3042",
        name: "VeloBank - Kredyt hipoteczny VeloDom ze stałym oprocentowaniem",
        category: "kredyty-hipoteczne",
        categories: ["kredyty-hipoteczne"],
        url: "https://tmlead.pl/redirect/388900_3042",
        features: ["Stałe oprocentowanie przez 5 lat", "Bonus do 5000 zł do Media Expert lub Agata", "Prowizja 0% za udzielenie kredytu"],
        params: { "rrso": "7.69%", "bonus": "do 5000 zł", "prowizja": "0%" },
        comment: "Bonus do 5000 zł"
      },
      {
        id: "m2m-3043",
        name: "VeloBank - Kredyt VeloDom dla Profesjonalistów",
        category: "kredyty-hipoteczne",
        categories: ["kredyty-hipoteczne"],
        url: "https://tmlead.pl/redirect/388900_3043",
        features: ["Dla lekarzy, prawników, IT, architektów", "Uproszczona analiza dochodów", "Bonus 5000 zł na zakupy domowe"],
        params: { "rrso": "7.65%", "prowizja": "0%" },
        comment: "Dla specjalistów"
      },
      {
        id: "m2m-3044",
        name: "VeloBank - Kredyt VeloDom z Refinansowaniem",
        category: "kredyty-hipoteczne",
        categories: ["kredyty-hipoteczne"],
        url: "https://tmlead.pl/redirect/388900_3044",
        features: ["Przenieś drogi kredyt i obniż ratę", "0 zł prowizji za refinansowanie", "Dodatkowa gotówka na dowolny cel"],
        params: { "rrso": "7.70%", "prowizja": "0 zł" },
        comment: "Refinansowanie"
      },
      {
        id: "m2m-3166",
        name: "Bank Millennium - Eko Kredyt Hipoteczny",
        category: "kredyty-hipoteczne",
        categories: ["kredyty-hipoteczne"],
        url: "https://tmlead.pl/redirect/388900_3166",
        features: ["Promocja na nieruchomości energooszczędne", "Obniżona marża banku", "Ekspresowa wycena online"],
        params: { "rrso": "7.59%", "eko-rabat": "-0.5% marży" },
        comment: "Eko rabat"
      }
    ];

    for (const mOffer of mortgageBaseOffers) {
      if (!offers.some(o => o.id === mOffer.id)) {
        offers.push(mOffer);
      }
    }

    if (offers.length > 0) {
      cachedOffers = offers;
      lastFetchTime = now;
      return cachedOffers;
    }
  } catch (error) {
    console.error("Błąd pobierania ofert na żywo:", error);
  }

  return cachedOffers;
}

export async function getOffersForProfile(profile: any): Promise<Offer[]> {
  const allOffers = await getLiveOffers();

  if (allOffers.length === 0) {
    console.warn("[Router] getOffersForProfile: brak dostępnych ofert z katalogu.");
    return [];
  }

  // 1. Ustalamy docelowe kategorie na podstawie celu
  let targetCategories = ['kredyty-gotowkowe'];

  if (profile.goal === 'business') {
    if (profile.businessType === 'loan') {
      targetCategories = ['kredyty-dla-firm'];
      // Jeśli startup, możemy dodać też pożyczki pozabankowe dla firm jako alternatywę
      if (profile.businessLoanType === 'startup' || profile.businessDuration === 'new') {
        targetCategories.push('pozyczki-dla-firm');
      }
    } else if (profile.businessType === 'account') {
      targetCategories = ['konta-dla-firm'];
    } else {
      targetCategories = ['kredyty-dla-firm', 'konta-dla-firm'];
    }
  } else if (profile.goal === 'insurance') {
    if (profile.insuranceType === 'acoc') {
      targetCategories = ['ubezpieczenia-ac-oc'];
    } else {
      targetCategories = ['pozostale-ubezpieczenia'];
    }
  } else if (profile.goal === 'house') {
    targetCategories = ['kredyty-hipoteczne'];
  } else if (profile.goal === 'car') {
    targetCategories = ['kredyty-samochodowe'];
  } else if (profile.goal === 'debt') {
    targetCategories = ['kredyty-konsolidacyjne'];
  } else if (profile.goal === 'account') {
    targetCategories = ['konta-osobiste', 'karty-kredytowe'];
  } else if (profile.goal === 'savings') {
    if (profile.savingsType === 'account') {
      targetCategories = ['konta-oszczednosciowe'];
    } else if (profile.savingsType === 'investments') {
      targetCategories = ['lokaty-i-inwestycje'];
    } else {
      targetCategories = ['konta-oszczednosciowe', 'lokaty-i-inwestycje'];
    }
  }

  // 2. Nadpisujemy kategorie, jeśli klient ma zły BIK
  if (profile.score === 'bad') {
    targetCategories = ['chwilowki', 'pozyczki', 'pozyczki-bankowe-online'];
  }

  // 3. Filtrujemy konkretne oferty z pobranej puli
  let matchedOffers = allOffers.filter(o => 
    targetCategories.includes(o.category) || 
    (o.categories && o.categories.some(c => targetCategories.includes(c)))
  );

  // Priorytetyzacja dla firm (Startup)
  if (profile.goal === 'business' && profile.businessLoanType === 'startup') {
    matchedOffers.sort((a, b) => {
      const aLower = (a.name + " " + (a.comment || "")).toLowerCase();
      const bLower = (b.name + " " + (b.comment || "")).toLowerCase();
      const aIsStartup = aLower.includes('startup') || aLower.includes('nowych firm') || aLower.includes('nowa firma');
      const bIsStartup = bLower.includes('startup') || bLower.includes('nowych firm') || bLower.includes('nowa firma');
      
      if (aIsStartup && !bIsStartup) return -1;
      if (!aIsStartup && bIsStartup) return 1;
      return 0;
    });
  }

  // Priorytetyzacja VIP dla high/expert income
  if (profile.income === 'expert' || profile.income === 'high') {
    matchedOffers.sort((a, b) => {
      const aLower = (a.name + " " + (a.comment || "")).toLowerCase();
      const bLower = (b.name + " " + (b.comment || "")).toLowerCase();
      const aIsPremium = aLower.includes('premium') || aLower.includes('vip') || aLower.includes('prestige') || aLower.includes('gold');
      const bIsPremium = bLower.includes('premium') || bLower.includes('vip') || bLower.includes('prestige') || bLower.includes('gold');
      
      if (aIsPremium && !bIsPremium) return -1;
      if (!aIsPremium && bIsPremium) return 1;
      return 0;
    });
  }

  // Priorytetyzacja dla umów cywilnoprawnych i b2b (poszukiwanie ofert dla firm lub elastycznych)
  if (profile.employment === 'b2b' || profile.employment === 'uoo') {
    matchedOffers.sort((a, b) => {
      const aLower = (a.name + " " + (a.comment || "")).toLowerCase();
      const bLower = (b.name + " " + (b.comment || "")).toLowerCase();
      const aIsFlexible = aLower.includes('b2b') || aLower.includes('bez zaświadczeń') || aLower.includes('na oświadczenie');
      const bIsFlexible = bLower.includes('b2b') || bLower.includes('bez zaświadczeń') || bLower.includes('na oświadczenie');
      
      if (aIsFlexible && !bIsFlexible) return -1;
      if (!aIsFlexible && bIsFlexible) return 1;
      return 0;
    });
  }

  if (profile.excludedBank) {
    const excludedList = Array.isArray(profile.excludedBank) ? profile.excludedBank : [profile.excludedBank];
    const excludedNames = excludedList.filter(b => !b.startsWith('Brak')).map(b => b.toLowerCase());
    if (excludedNames.length > 0) {
      matchedOffers = matchedOffers.filter(o => {
        if (!o.name) return true;
        const offerNameLower = o.name.toLowerCase();
        return !excludedNames.some(ex => offerNameLower.includes(ex));
      });
    }
  }

  // Jeśli brak dopasowania, dajemy cokolwiek zbliżonego
  if (matchedOffers.length === 0) {
    matchedOffers = allOffers.filter(o => 
      ['kredyty-gotowkowe', 'chwilowki'].includes(o.category) ||
      (o.categories && o.categories.some(c => ['kredyty-gotowkowe', 'chwilowki'].includes(c)))
    );
  }

  // Funkcje pomocnicze do sortowania
  const getRRSO = (offer: Offer): number => {
    let rrsoStr = '';
    if (offer.params) {
      for (const key of Object.keys(offer.params)) {
        if (key.includes('rrso') || key.includes('stopa')) {
          rrsoStr = offer.params[key];
          break;
        }
      }
    }
    if (!rrsoStr && offer.features) {
      const rrsoFeature = offer.features.find(f => f.toLowerCase().includes('rrso'));
      if (rrsoFeature) rrsoStr = rrsoFeature;
    }
    if (!rrsoStr) return Infinity;
    
    const match = rrsoStr.replace(',', '.').match(/[\d.]+/);
    if (match) {
      return parseFloat(match[0]);
    }
    return Infinity;
  };

  const getDecisionTimeScore = (offer: Offer): number => {
    let score = 0;
    const matchText = ((offer.features?.join(' ') || '') + ' ' + (offer.comment || '') + ' ' + (offer.name || '')).toLowerCase();
    
    if (matchText.includes('minut') || matchText.includes('od ręki') || matchText.includes('natychmiast') || matchText.includes('błyskawiczna')) {
      score += 10;
    } else if (matchText.includes('szybk') || matchText.includes('online')) {
      score += 5;
    }
    return score;
  };

  // 4. Sortujemy oferty, priorytetyzując tańsze RRSO oraz szybszy czas decyzji
  const sortedOffers = [...matchedOffers].sort((a, b) => {
    const rrsoA = getRRSO(a);
    const rrsoB = getRRSO(b);
    
    if (rrsoA !== rrsoB) {
      if (rrsoA === Infinity) return 1; // Brak RRSO na koniec
      if (rrsoB === Infinity) return -1; // Brak RRSO na koniec
      
      // Różnica w RRSO ponad 0.1% decyduje
      if (Math.abs(rrsoA - rrsoB) > 0.1) {
        return rrsoA - rrsoB;
      }
    }
    
    const decisionA = getDecisionTimeScore(a);
    const decisionB = getDecisionTimeScore(b);
    
    if (decisionA !== decisionB) {
      return decisionB - decisionA; // Wyższy wynik decyzji = szybciej -> idzie wyżej
    }
    
    return 0;
  });

  // 5. Zwracamy top 10 najlepiej dopasowane konkretne oferty
  return sortedOffers.slice(0, 10).map(o => ({
    ...o,
    category: o.category.replace(/-/g, ' ').toUpperCase() // Ładne formatowanie nazwy kategorii dla UI
  }));
}

export async function routeOffer(offerId: string): Promise<Offer | undefined> {
  if (!offerId || typeof offerId !== 'string' || !offerId.trim()) return undefined;
  
  const cleanId = offerId.trim();

  if (cleanId === "direct-stop-komornik" || cleanId === "downsell-stop-komornik") {
    return {
      id: "direct-stop-komornik",
      name: "Stop Komornik",
      category: "POMOC PRAWNA",
      url: "https://tmlead.pl/redirect/388900_1090",
      features: ["Wstrzymanie egzekucji", "Czyszczenie BIK", "Ochrona majątku"]
    };
  }

  const directMap: Record<string, string> = {
    'revolut-standard': 'https://revolut.com/referral/?referral-code=tomasz52u!APR1-26-AR&geo-redirect',
    'direct-revolut-personal': 'https://revolut.com/referral/?referral-code=tomasz52u!APR1-26-AR&geo-redirect',
    'direct-revolut-savings': 'https://revolut.com/referral/?referral-code=tomasz52u!APR1-26-AR&geo-redirect',
    'direct-revolut-investments': 'https://revolut.com/referral/?referral-code=tomasz52u!APR1-26-AR&geo-redirect',
    'mbank-ekonto': 'https://tmlead.pl/redirect/388900_1498',
    'pekao-przekorzystne': 'https://tmlead.pl/redirect/388900_1134',
    'pko-konto-za-zero': 'https://tmlead.pl/redirect/388900_3055',
    'velobank-konto': 'https://tmlead.pl/redirect/388900_2654',
    'millennium-360': 'https://tmlead.pl/redirect/388900_2402',
    'alior-konto': 'https://tmlead.pl/redirect/388900_2861',
    'santander-konto-jakie-chce': 'https://tmlead.pl/redirect/388900_3055',
    'ing-direct': 'https://tmlead.pl/redirect/388900_1134'
  };

  const allOffers = await getLiveOffers();
  const matched = allOffers.find(o => o.id === cleanId);
  if (matched) return matched;

  if (directMap[cleanId]) {
    return {
      id: cleanId,
      name: cleanId,
      category: "KONTA",
      url: directMap[cleanId]
    };
  }

  return undefined;
}
