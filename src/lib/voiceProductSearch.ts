import { Language } from '../context/LanguageContext';

export interface VoiceRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

export interface VoiceRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: VoiceRecognitionAlternativeLike;
}

export interface VoiceRecognitionResultListLike {
  length: number;
  [index: number]: VoiceRecognitionResultLike;
}

export interface VoiceRecognitionEventLike extends Event {
  resultIndex: number;
  results: VoiceRecognitionResultListLike;
}

export interface VoiceRecognitionErrorEventLike extends Event {
  error: string;
  message?: string;
}

export interface SpeechRecognitionLike extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onstart: ((this: SpeechRecognitionLike, ev: Event) => unknown) | null;
  onend: ((this: SpeechRecognitionLike, ev: Event) => unknown) | null;
  onerror: ((this: SpeechRecognitionLike, ev: VoiceRecognitionErrorEventLike) => unknown) | null;
  onresult: ((this: SpeechRecognitionLike, ev: VoiceRecognitionEventLike) => unknown) | null;
}

export type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

export function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

export function isWebSpeechSupported(): boolean {
  return getSpeechRecognitionConstructor() !== null;
}

export type FinancialVoiceGoal =
  | 'house'
  | 'debt'
  | 'car'
  | 'cash'
  | 'savings'
  | 'account'
  | 'business'
  | 'insurance';

export interface VoiceSearchIntent {
  id: string;
  goal: FinancialVoiceGoal;
  route: string;
  routeLabelPl: string;
  routeLabelDe: string;
  categoryLabelPl: string;
  categoryLabelDe: string;
  descriptionPl: string;
  descriptionDe: string;
  businessType?: 'loan' | 'account';
  savingsType?: 'account' | 'investments';
  matchedTokens: string[];
  score: number;
}

interface IntentRule {
  id: string;
  goal: FinancialVoiceGoal;
  route: string;
  routeLabelPl: string;
  routeLabelDe: string;
  categoryLabelPl: string;
  categoryLabelDe: string;
  descriptionPl: string;
  descriptionDe: string;
  businessType?: 'loan' | 'account';
  savingsType?: 'account' | 'investments';
  keywords: string[];
  priority: number;
}

const INTENT_RULES: IntentRule[] = [
  {
    id: 'mortgage',
    goal: 'house',
    route: '/mortgage',
    routeLabelPl: 'Symulator Kredytu Hipotecznego',
    routeLabelDe: 'Hypothekenrechner öffnen',
    categoryLabelPl: 'Kredyty hipoteczne i mieszkaniowe',
    categoryLabelDe: 'Hypotheken- & Immobilienkredite',
    descriptionPl: 'Porównaj marże, RRSO i oferty na zakup mieszkania lub domu.',
    descriptionDe: 'Vergleichen Sie Zinsen, effektiven Jahreszins und Baufinanzierungen.',
    keywords: [
      'hipotek',
      'hipotecz',
      'mieszkan',
      'nieruchom',
      'dom',
      'refinans',
      'wklad wlasny',
      'hypothek',
      'hypotheken',
      'baufinanz',
      'immobilie',
      'hauskauf',
      'wohnung'
    ],
    priority: 100
  },
  {
    id: 'consolidation',
    goal: 'debt',
    route: '/loan',
    routeLabelPl: 'Kalkulator Konsolidacji i Rat',
    routeLabelDe: 'Umschuldungs- & Ratenrechner',
    categoryLabelPl: 'Kredyty konsolidacyjne',
    categoryLabelDe: 'Umschuldungskredite',
    descriptionPl: 'Połącz obecne raty i kredyty w jedno niższe zobowiązanie.',
    descriptionDe: 'Fassen Sie bestehende Raten in einer günstigeren Rate zusammen.',
    keywords: [
      'konsolidac',
      'dlug',
      'splac',
      'zobowiaz',
      'polacz raty',
      'umschuld',
      'schulden',
      'zusammenleg'
    ],
    priority: 95
  },
  {
    id: 'car',
    goal: 'car',
    route: '/loan',
    routeLabelPl: 'Kalkulator Kredytu Samochodowego',
    routeLabelDe: 'Autokredit-Rechner öffnen',
    categoryLabelPl: 'Kredyty samochodowe i leasing',
    categoryLabelDe: 'Autokredite & Fahrzeugfinanzierung',
    descriptionPl: 'Finansowanie zakupu auta nowego lub używanego oraz leasing.',
    descriptionDe: 'Finanzierung für Neu- und Gebrauchtwagen sowie Leasing.',
    keywords: [
      'samochod',
      'auto',
      'pojazd',
      'leasing',
      'autokredit',
      'kfz',
      'fahrzeug',
      'wagen'
    ],
    priority: 90
  },
  {
    id: 'company-account',
    goal: 'business',
    businessType: 'account',
    route: '/firma',
    routeLabelPl: 'Analiza Firmy i Konta B2B',
    routeLabelDe: 'Firmenanalyse & Geschäftskonten',
    categoryLabelPl: 'Konta firmowe i analiza KRS / NIP',
    categoryLabelDe: 'Geschäftskonten & KRS/NIP-Analyse',
    descriptionPl: 'Rachunki dla firm, JDG oraz weryfikacja kondycji spółki po NIP/KRS.',
    descriptionDe: 'Geschäftskonten und Unternehmensprüfung per NIP/KRS.',
    keywords: ['konto firmow', 'konta firmow', 'geschaftskonto', 'firmenkonto'],
    priority: 94
  },
  {
    id: 'company',
    goal: 'business',
    businessType: 'loan',
    route: '/firma',
    routeLabelPl: 'Moduł Analizy Firmy (NIP / KRS)',
    routeLabelDe: 'Firmenanalyse öffnen (NIP / KRS)',
    categoryLabelPl: 'Finansowanie i analiza firm',
    categoryLabelDe: 'Unternehmensfinanzierung & Analyse',
    descriptionPl: 'Sprawdź kondycję spółki po NIP/KRS oraz kredyty i pożyczki dla firm.',
    descriptionDe: 'Prüfen Sie Unternehmen per NIP/KRS und passende Firmenkredite.',
    keywords: [
      'firm',
      'nip',
      'krs',
      'spolk',
      'dzialaln',
      'jdg',
      'biznes',
      'b2b',
      'startup',
      'unternehm',
      'firmen',
      'gewerbe',
      'handelsregister'
    ],
    priority: 85
  },
  {
    id: 'savings',
    goal: 'savings',
    route: '/savings',
    routeLabelPl: 'Kalkulator Oszczędności i Lokat',
    routeLabelDe: 'Spar- & Festgeldrechner öffnen',
    categoryLabelPl: 'Oszczędności, lokaty i inwestycje',
    categoryLabelDe: 'Sparen, Tages- & Festgeld',
    descriptionPl: 'Lokaty terminowe, konta oszczędnościowe i strategie budowania kapitału.',
    descriptionDe: 'Tagesgeld, Festgeld und Strategien für Ihren Vermögensaufbau.',
    keywords: [
      'oszczed',
      'lokat',
      'procent',
      'inwest',
      'kapital',
      'obligacj',
      'sparen',
      'sparkonto',
      'tagesgeld',
      'festgeld',
      'anlage',
      'zins',
      'vermog'
    ],
    priority: 82
  },
  {
    id: 'accounts',
    goal: 'account',
    route: '/konta',
    routeLabelPl: 'Ranking Kont Bankowych i Premii',
    routeLabelDe: 'Bankkonten- & Prämienvergleich',
    categoryLabelPl: 'Konta bankowe, osobiste i z premią',
    categoryLabelDe: 'Girokonten & Prämienkonten',
    descriptionPl: 'Darmowe konta osobiste, premie na start i karty wielowalutowe.',
    descriptionDe: 'Kostenlose Girokonten, Startprämien und Mehrwährungskarten.',
    keywords: [
      'kont',
      'rachun',
      'bank',
      'premi',
      'bonus',
      'cashback',
      'kart',
      'walut',
      'revolut',
      'mbank',
      'pekao',
      'pko',
      'velobank',
      'millennium',
      'alior',
      'santander',
      'ing',
      'girokonto',
      'pramie',
      'bankkonto',
      'karte'
    ],
    priority: 80
  },
  {
    id: 'insurance',
    goal: 'insurance',
    route: '/protokol',
    routeLabelPl: 'Audyt Doradcy i Ubezpieczenia',
    routeLabelDe: 'KI-Berater & Versicherungen',
    categoryLabelPl: 'Ubezpieczenia komunikacyjne i majątkowe',
    categoryLabelDe: 'Kfz- & Sachversicherungen',
    descriptionPl: 'Dobierz ochronę OC/AC lub ubezpieczenie życia i nieruchomości.',
    descriptionDe: 'Passender Kfz-, Lebens- und Immobilienschutz.',
    keywords: ['ubezpiecz', 'polis', 'ochron', 'versicher', 'schutz', 'kfz'],
    priority: 75
  },
  {
    id: 'advisor',
    goal: 'cash',
    route: '/protokol',
    routeLabelPl: 'Audyt Antyprowizyjny i Doradca AI',
    routeLabelDe: 'Provisions-Audit & KI-Berater',
    categoryLabelPl: 'Doradca AI i bezpłatny audyt finansowy',
    categoryLabelDe: 'KI-Berater & kostenloses Finanzaudit',
    descriptionPl: 'Przejdź interaktywny audyt i odbierz indywidualny raport ofert.',
    descriptionDe: 'Starten Sie das interaktive Audit für Ihren individuellen Angebotsbericht.',
    keywords: ['doradc', 'protok', 'audyt', 'prowizj', 'raport', 'berater', 'audit', 'provision'],
    priority: 70
  },
  {
    id: 'loan',
    goal: 'cash',
    route: '/loan',
    routeLabelPl: 'Kalkulator Kredytów Gotówkowych',
    routeLabelDe: 'Ratenkredit-Rechner öffnen',
    categoryLabelPl: 'Kredyty gotówkowe i pożyczki',
    categoryLabelDe: 'Ratenkredite & Darlehen',
    descriptionPl: 'Sprawdź ratę, RRSO i najtańsze kredyty gotówkowe online.',
    descriptionDe: 'Berechnen Sie Monatsrate, effektiven Jahreszins und Online-Kredite.',
    keywords: [
      'kredyt',
      'gotowk',
      'pozyczk',
      'raty',
      'rata',
      'chwilowk',
      'bik',
      'rrso',
      'kredit',
      'ratenkredit',
      'darlehen',
      'bargeld',
      'kredite'
    ],
    priority: 60
  }
];

export function normalizeVoiceText(input: string): string {
  return input
    .toLowerCase()
    .replace(/ł/g, 'l')
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function parseVoiceFinancialQuery(rawQuery: string, _language: Language): VoiceSearchIntent | null {
  const normalized = normalizeVoiceText(rawQuery);
  if (!normalized) return null;

  // Sprawdzamy przypadek łączony (np. "konto oszczędnościowe" -> savings zamiast zwykłe konto)
  if (
    (normalized.includes('kont') || normalized.includes('konto')) &&
    (normalized.includes('oszczed') || normalized.includes('sparkonto') || normalized.includes('tagesgeld'))
  ) {
    const savingsRule = INTENT_RULES.find((r) => r.id === 'savings')!;
    return {
      id: savingsRule.id,
      goal: savingsRule.goal,
      route: savingsRule.route,
      routeLabelPl: savingsRule.routeLabelPl,
      routeLabelDe: savingsRule.routeLabelDe,
      categoryLabelPl: savingsRule.categoryLabelPl,
      categoryLabelDe: savingsRule.categoryLabelDe,
      descriptionPl: savingsRule.descriptionPl,
      descriptionDe: savingsRule.descriptionDe,
      savingsType: 'account',
      matchedTokens: ['konto oszczednosciowe'],
      score: 120
    };
  }

  let bestMatch: VoiceSearchIntent | null = null;

  for (const rule of INTENT_RULES) {
    const matchedTokens = rule.keywords.filter((kw) => normalized.includes(kw));
    if (matchedTokens.length === 0) continue;

    const score = rule.priority + matchedTokens.length * 10;
    if (!bestMatch || score > bestMatch.score) {
      bestMatch = {
        id: rule.id,
        goal: rule.goal,
        route: rule.route,
        routeLabelPl: rule.routeLabelPl,
        routeLabelDe: rule.routeLabelDe,
        categoryLabelPl: rule.categoryLabelPl,
        categoryLabelDe: rule.categoryLabelDe,
        descriptionPl: rule.descriptionPl,
        descriptionDe: rule.descriptionDe,
        businessType: rule.businessType,
        savingsType: rule.savingsType,
        matchedTokens,
        score
      };
    }
  }

  return bestMatch;
}

export interface VoiceOfferCandidate {
  id: string;
  name: string;
  category?: string;
  url?: string;
  features?: string[];
  params?: Record<string, string>;
  comment?: string;
}

const STOP_WORDS = new Set([
  'pokaz',
  'znajdz',
  'szukam',
  'wyszukaj',
  'chce',
  'jakie',
  'sa',
  'najlepsze',
  'tanie',
  'dobre',
  'prosze',
  'mi',
  'dla',
  'ze',
  'na',
  'zeige',
  'suche',
  'finde',
  'mir',
  'bitte',
  'beste',
  'gute',
  'mit',
  'fur',
  'und'
]);

export function rankVoiceMatchedOffers<T extends VoiceOfferCandidate>(offers: T[], rawQuery: string): T[] {
  const normalized = normalizeVoiceText(rawQuery);
  const queryTokens = normalized
    .split(' ')
    .filter((token) => token.length >= 3 && !STOP_WORDS.has(token));

  if (queryTokens.length === 0) return offers;

  return [...offers].sort((a, b) => {
    const scoreOffer = (offer: T) => {
      const haystack = normalizeVoiceText(
        [
          offer.name,
          offer.category || '',
          offer.comment || '',
          ...(offer.features || []),
          ...Object.values(offer.params || {})
        ].join(' ')
      );
      let s = 0;
      for (const token of queryTokens) {
        if (haystack.includes(token)) s += 1;
      }
      return s;
    };
    return scoreOffer(b) - scoreOffer(a);
  });
}

export function getVoiceSampleQueries(language: Language): string[] {
  if (language === 'de') {
    return [
      'Zeige Hypothekenkredite',
      'Girokonto mit Prämie',
      'Günstiger Ratenkredit',
      'Sparen und Festgeld',
      'Firmenanalyse'
    ];
  }
  return [
    'pokaż kredyty hipoteczne',
    'konta bankowe z premią',
    'tani kredyt gotówkowy',
    'lokaty i oszczędności',
    'analiza firmy po NIP'
  ];
}
