export interface EditorialSource {
  label: string;
  url: string;
}

export interface EditorialGuide {
  slug: string;
  categoryPl: string;
  categoryDe: string;
  titlePl: string;
  titleDe: string;
  summaryPl: string;
  summaryDe: string;
  readTimePl: string;
  readTimeDe: string;
  reviewedAt: string;
  ctaLabelPl: string;
  ctaLabelDe: string;
  ctaRoute: string;
  sectionsPl: Array<{ heading: string; paragraphs: string[] }>;
  sectionsDe: Array<{ heading: string; paragraphs: string[] }>;
  faqsPl: Array<{ question: string; answer: string }>;
  faqsDe: Array<{ question: string; answer: string }>;
  sources: EditorialSource[];
}

export const EDITORIAL_AUTHOR = {
  name: 'Zespół RaportFinansowy24',
  email: 'raportfinansowy24@gmail.com',
  domain: 'raport-finansowy24.pl',
  lastReviewed: '2026-12-20',
};

export const AFFILIATE_DISCLOSURE = {
  shortPl:
    'Informacja o wynagrodzeniu: RaportFinansowy24 może otrzymać prowizję od partnera lub sieci afiliacyjnej za przejście, lead albo zawartą umowę. Nie wpływa to na wysokość opłat u użytkownika.',
  shortDe:
    'Hinweis zur Vergütung: RaportFinansowy24 kann bei einem Klick, Lead oder Vertragsabschluss eine Provision vom Partner erhalten. Für Sie entstehen dadurch keine zusätzlichen Kosten.',
  rankingPl:
    'Oferty kredytowe z podanym RRSO sortujemy w pierwszej kolejności rosnąco według RRSO oraz kompletności danych. Oferty bez pełnych parametrów oznaczamy i pokazujemy niżej. Współpraca afiliacyjna jest jawnie oznaczona i nie zastępuje indywidualnej oceny zdolności kredytowej.',
  rankingDe:
    'Kreditangebote mit ausgewiesenem Effektivzins (RRSO) sortieren wir vorrangig aufsteigend nach RRSO und Vollständigkeit der Angaben. Angebote ohne vollständige Parameter werden gekennzeichnet und nachrangig angezeigt.',
};

export const OFFICIAL_REFERENCE_SOURCES = [
  {
    id: 'nbp',
    labelPl: 'Stopy procentowe NBP',
    labelDe: 'NBP-Leitzinsen',
    statusPl: 'Sprawdź bieżącą tabelę',
    statusDe: 'Aktuelle Tabelle prüfen',
    url: 'https://nbp.pl/polityka-pieniezna/decyzje-rpp/podstawowe-stopy-procentowe-nbp/',
  },
  {
    id: 'gpw-benchmark',
    labelPl: 'WIBOR / WIRON (GPW Benchmark)',
    labelDe: 'WIBOR / WIRON (GPW Benchmark)',
    statusPl: 'Oficjalne notowania',
    statusDe: 'Offizielle Werte',
    url: 'https://gpwbenchmark.pl/',
  },
  {
    id: 'bfg',
    labelPl: 'Gwarancje depozytów (BFG)',
    labelDe: 'Einlagensicherung (BFG)',
    statusPl: 'Równowartość 100 000 EUR',
    statusDe: 'Gegenwert von 100.000 EUR',
    url: 'https://www.bfg.pl/',
  },
  {
    id: 'krs-mf',
    labelPl: 'Rejestry KRS i Biała Lista MF',
    labelDe: 'KRS & USt-Whitelist (MF)',
    statusPl: 'Źródła dla analiz B2B',
    statusDe: 'Quellen für B2B-Analysen',
    url: 'https://www.podatki.gov.pl/wykaz-podatnikow-vat-wyszukiwarka',
  },
];

export const EDITORIAL_GUIDES: EditorialGuide[] = [
  {
    slug: 'rrso-i-calkowity-koszt-kredytu',
    categoryPl: 'Kredyt gotówkowy',
    categoryDe: 'Ratenkredit',
    titlePl: 'RRSO a całkowity koszt kredytu: jak porównywać oferty bez pułapki samej raty',
    titleDe: 'RRSO vs. Gesamtkosten: Kredite richtig vergleichen',
    summaryPl:
      'Wyjaśniamy, dlaczego najniższa miesięczna rata nie zawsze oznacza najtańszy kredyt oraz jakie elementy przykładu reprezentatywnego sprawdzić przed podpisaniem umowy.',
    summaryDe:
      'Warum die niedrigste Monatsrate nicht immer der günstigste Kredit ist und welche Kennzahlen im repräsentativen Beispiel zählen.',
    readTimePl: '4 min czytania',
    readTimeDe: '4 Min. Lesezeit',
    reviewedAt: '2026-12-20',
    ctaLabelPl: 'Oblicz ratę i całkowity koszt',
    ctaLabelDe: 'Rate & Gesamtkosten berechnen',
    ctaRoute: '/loan',
    sectionsPl: [
      {
        heading: 'Dlaczego sama rata miesięczna potrafi mylić',
        paragraphs: [
          'Wydłużenie okresu spłaty obniża pojedynczą ratę, ale zwiększa czas naliczania odsetek. Z tego powodu przy porównywaniu dwóch propozycji zawsze zestawiaj tę samą kwotę i identyczny okres kredytowania.',
          'W kalkulatorze RaportFinansowy24 pokazujemy wynik jako szacunek orientacyjny. Wiążący koszt określa wyłącznie bank w formularzu informacyjnym po ocenie zdolności kredytowej.',
        ],
      },
      {
        heading: 'Co powinno znaleźć się w przykładzie reprezentatywnym',
        paragraphs: [
          'Sprawdź jednocześnie: oprocentowanie nominalne (stałe lub zmienne), prowizję za udzielenie, koszt obowiązkowego ubezpieczenia, całkowitą kwotę kredytu oraz całkowitą kwotę do zapłaty.',
          'RRSO uwzględnia nie tylko odsetki, ale także opłaty i rozłożenie płatności w czasie. Działa rzetelnie wtedy, gdy porównujesz oferty o tych samych założeniach kwoty i czasu.',
        ],
      },
      {
        heading: 'Wcześniejsza spłata i nadpłaty',
        paragraphs: [
          'Przed zawarciem umowy sprawdź zasady wcześniejszej spłaty oraz ewentualne warunki promocji cenowej (np. wymagany wpływ na konto lub płatności kartą). Brak spełnienia warunku potrafi podnieść marżę.',
        ],
      },
    ],
    sectionsDe: [
      {
        heading: 'Warum die Monatsrate allein täuschen kann',
        paragraphs: [
          'Eine längere Laufzeit senkt zwar die monatliche Belastung, erhöht aber meist die gesamten Zinskosten. Vergleichen Sie Angebote daher immer mit identischem Kreditbetrag und gleicher Laufzeit.',
          'Die Ergebnisse im Rechner sind orientierende Schätzungen. Verbindliche Konditionen nennt ausschließlich die Bank nach der Bonitätsprüfung.',
        ],
      },
      {
        heading: 'Wichtige Bestandteile des repräsentativen Beispiels',
        paragraphs: [
          'Prüfen Sie Nominalzins, Abschlussgebühr, Versicherungen, Nettodarlehensbetrag und den gesamten Rückzahlungsbetrag. Der effektive Jahreszins (RRSO) macht Angebote bei gleichen Annahmen vergleichbar.',
        ],
      },
    ],
    faqsPl: [
      {
        question: 'Czy niższe RRSO zawsze oznacza niższy całkowity koszt?',
        answer:
          'Przy identycznej kwocie, okresie i rodzaju rat — co do zasady tak. Jeśli oferty mają inny okres spłaty, trzeba porównać także całkowitą kwotę do zapłaty.',
      },
      {
        question: 'Czy wynik kalkulatora jest decyzją kredytową?',
        answer:
          'Nie. Kalkulator wykonuje symulację matematyczną na podstawie przyjętych parametrów i nie stanowi oferty w rozumieniu art. 66 Kodeksu Cywilnego.',
      },
    ],
    faqsDe: [
      {
        question: 'Bedeutet ein niedrigerer RRSO immer geringere Gesamtkosten?',
        answer:
          'Bei identischem Betrag, gleicher Laufzeit und Tilgungsart in der Regel ja. Vergleichen Sie dennoch stets den Gesamtbetrag.',
      },
    ],
    sources: [
      {
        label: 'Ustawa o kredycie konsumenckim (ISAP Sejm)',
        url: 'https://isap.sejm.gov.pl/',
      },
      {
        label: 'UOKiK — poradnik o kredycie konsumenckim',
        url: 'https://finanse.uokik.gov.pl/',
      },
    ],
  },
  {
    slug: 'jak-czytac-premie-za-konto',
    categoryPl: 'Konta bankowe',
    categoryDe: 'Bankkonten',
    titlePl: 'Premia 650 zł czy 900 zł? Jak czytać regulaminy promocji kont bankowych',
    titleDe: 'Kontoprämie richtig lesen: Direktbonus vs. Cashback',
    summaryPl:
      'Wyjaśniamy różnicę między gwarantowaną premią gotówkową za otwarcie konta a maksymalną sumą zwrotów cashback, rabatów i oprocentowania promocyjnego.',
    summaryDe:
      'Der Unterschied zwischen direkter Willkommensprämie und bedingtem Cashback oder Aktionszinsen in Bankbedingungen.',
    readTimePl: '3 min czytania',
    readTimeDe: '3 Min. Lesezeit',
    reviewedAt: '2026-12-20',
    ctaLabelPl: 'Porównaj konta i warunki',
    ctaLabelDe: 'Konten & Bedingungen vergleichen',
    ctaRoute: '/konta',
    sectionsPl: [
      {
        heading: 'Skąd biorą się różne kwoty premii w rankingach?',
        paragraphs: [
          'Część ofert komunikuje niższą kwotę z jednego mechanizmu (np. do 650 zł zwrotu cashback w skali roku), podczas gdy inne sumują kilka osobnych części: premię za otwarcie konta, zwroty za płatności kartą, bonus za wpływ wynagrodzenia oraz promocje dodatkowe (np. do 900 zł i więcej).',
          'W RaportFinansowy24 staramy się wyraźnie rozdzielać, czy kwota jest bezpośrednią premią gotówkową, czy maksymalnym łącznym pakietem zależnym od spełnienia wielu warunków.',
        ],
      },
      {
        heading: 'Trzy rzeczy do sprawdzenia przed założeniem konta',
        paragraphs: [
          '1) Okres karencji — przez ile miesięcy nie mogłeś być klientem danego banku. 2) Wymagana aktywność — liczba płatności kartą lub BLIK, wysokość wpływu i termin wykonania. 3) Koszt prowadzenia i karty po zakończeniu promocji.',
        ],
      },
    ],
    sectionsDe: [
      {
        heading: 'Warum variieren die Prämienbeträge zwischen Angeboten?',
        paragraphs: [
          'Einige Aktionen nennen einen einzelnen Cashback-Wert (z. B. bis 650 PLN), während andere mehrere Teilprämien für Kontoeröffnung, Kartenzahlungen und Gehaltseingang aufsummieren (z. B. bis 900 PLN oder mehr).',
        ],
      },
      {
        heading: 'Drei Prüfpunkte vor der Kontoeröffnung',
        paragraphs: [
          'Prüfen Sie Karenzzeit für Bestandskunden, erforderliche Aktivität (Kartenzahlungen/Geldeingang) sowie reguläre Gebühren nach Ende des Aktionszeitraums.',
        ],
      },
    ],
    faqsPl: [
      {
        question: 'Czy premia za konto jest zawsze bezwarunkowa?',
        answer:
          'Nie. Wypłata zależy od spełnienia warunków aktywności oraz terminów opisanych w regulaminie konkretnej promocji banku.',
      },
    ],
    faqsDe: [
      {
        question: 'Ist eine Kontoprämie bedingungslos?',
        answer:
          'Nein. Die Auszahlung hängt von Fristen und Aktivitätsbedingungen im jeweiligen Aktionsreglement der Bank ab.',
      },
    ],
    sources: [
      {
        label: 'Bankowy Fundusz Gwarancyjny (BFG)',
        url: 'https://www.bfg.pl/',
      },
      {
        label: 'KNF — edukacja finansowa',
        url: 'https://www.knf.gov.pl/',
      },
    ],
  },
  {
    slug: 'hipoteka-wklad-wlasny-i-stopy',
    categoryPl: 'Kredyt hipoteczny',
    categoryDe: 'Baufinanzierung',
    titlePl: 'Kredyt hipoteczny: wkład własny, marża i ryzyko zmiany stóp procentowych',
    titleDe: 'Baufinanzierung: Eigenkapital, Marge und Zinsrisiko',
    summaryPl:
      'Jak zaplanować bezpieczną ratę mieszkaniową, porównać oprocentowanie okresowo stałe ze zmiennym oraz uwzględnić koszty okołokredytowe.',
    summaryDe:
      'Wie Sie eine tragfähige Immobilienrate planen, Zinsbindungen vergleichen und Nebenkosten realistisch berücksichtigen.',
    readTimePl: '5 min czytania',
    readTimeDe: '5 Min. Lesezeit',
    reviewedAt: '2026-12-20',
    ctaLabelPl: 'Otwórz symulator hipoteki',
    ctaLabelDe: 'Hypothekenrechner öffnen',
    ctaRoute: '/mortgage',
    sectionsPl: [
      {
        heading: 'Zacznij od bufora bezpieczeństwa, nie od maksymalnej kwoty',
        paragraphs: [
          'Przy zobowiązaniach wieloletnich warto przetestować w symulatorze scenariusz wyższego oprocentowania. Dzięki temu ocenisz, czy domowy budżet utrzyma płynność przy niekorzystnych zmianach rynkowych.',
        ],
      },
      {
        heading: 'Koszty poza samą ratą',
        paragraphs: [
          'Oprócz raty kapitałowo-odsetkowej policz wkład własny (zwykle 10%–20%), wycenę nieruchomości, ubezpieczenie nieruchomości i życia, opłaty notarialne oraz podatki lub wpisy do księgi wieczystej.',
          'Aktualne wartości stóp bazowych sprawdzaj zawsze na oficjalnych stronach NBP oraz GPW Benchmark.',
        ],
      },
    ],
    sectionsDe: [
      {
        heading: 'Sicherheitspuffer vor Maximalsumme',
        paragraphs: [
          'Testen Sie bei langfristigen Immobilienkrediten immer ein Zinsszenario mit höherem Satz, um die Tragfähigkeit im Haushaltsbudget realistisch zu prüfen.',
        ],
      },
      {
        heading: 'Nebenkosten neben der Rate',
        paragraphs: [
          'Berücksichtigen Sie Eigenkapital (meist 10–20%), Immobilienbewertung, Versicherungen sowie Notar- und Grundbuchgebühren.',
        ],
      },
    ],
    faqsPl: [
      {
        question: 'Gdzie sprawdzić aktualne stopy procentowe NBP?',
        answer:
          'Bezpośrednio w oficjalnych komunikatach Rady Polityki Pieniężnej na stronie nbp.pl oraz w serwisie administratora wskaźników gpwbenchmark.pl.',
      },
    ],
    faqsDe: [
      {
        question: 'Wo finde ich aktuelle NBP-Leitzinsen?',
        answer:
          'Direkt auf der offiziellen Website der polnischen Nationalbank (nbp.pl) sowie bei gpwbenchmark.pl.',
      },
    ],
    sources: [
      {
        label: 'Narodowy Bank Polski — stopy procentowe',
        url: 'https://nbp.pl/polityka-pieniezna/decyzje-rpp/podstawowe-stopy-procentowe-nbp/',
      },
      {
        label: 'GPW Benchmark — wskaźniki referencyjne',
        url: 'https://gpwbenchmark.pl/',
      },
    ],
  },
  {
    slug: 'jak-sprawdzic-firme-krs-nip',
    categoryPl: 'Dla firm (B2B)',
    categoryDe: 'Für Unternehmen (B2B)',
    titlePl: 'Jak sprawdzić kontrahenta po NIP i KRS przed podpisaniem umowy B2B',
    titleDe: 'Geschäftspartner per NIP und KRS prüfen',
    summaryPl:
      'Praktyczna lista weryfikacji w publicznych rejestrach: Biała Lista VAT Ministerstwa Finansów, KRS, sposób reprezentacji oraz podstawowe sygnały ryzyka finansowego.',
    summaryDe:
      'Praktische Checkliste für die Prüfung über USt-Whitelist, KRS, Vertretungsbefugnis und finanzielle Risikokennzahlen.',
    readTimePl: '4 min czytania',
    readTimeDe: '4 Min. Lesezeit',
    reviewedAt: '2026-12-20',
    ctaLabelPl: 'Zobacz przykładowy raport firmy',
    ctaLabelDe: 'Beispielbericht ansehen',
    ctaRoute: '/firma',
    sectionsPl: [
      {
        heading: 'Minimum bezpieczeństwa przed przelewem lub kredytem kupieckim',
        paragraphs: [
          'Sprawdź poprawność numeru NIP i status czynnego podatnika VAT na Białej Liście Ministerstwa Finansów. Zweryfikuj także numer rachunku bankowego kontrahenta przed większym przelewem.',
        ],
      },
      {
        heading: 'Co warto odczytać w KRS i sprawozdaniu RDF',
        paragraphs: [
          'Zwróć uwagę na skład zarządu i sposób reprezentacji (jednoosobowa czy łączna), terminowość składania sprawozdań finansowych oraz dynamikę przychodów, marży netto i płynności bieżącej w ostatnich latach.',
        ],
      },
    ],
    sectionsDe: [
      {
        heading: 'Basisprüfung vor Zahlung oder Lieferantenkredit',
        paragraphs: [
          'Prüfen Sie NIP-Prüfsumme, USt-Status auf der offiziellen MF-Whitelist sowie die Bankverbindung vor größeren Überweisungen.',
        ],
      },
      {
        heading: 'KRS und Jahresabschlüsse (RDF) richtig einordnen',
        paragraphs: [
          'Achten Sie auf Vertretungsregelungen der Geschäftsführung, fristgerechte Einreichung von Jahresabschlüssen sowie Umsatz-, Margen- und Liquiditätsentwicklung.',
        ],
      },
    ],
    faqsPl: [
      {
        question: 'Czy raport B2B zastępuje indywidualny audyt prawny?',
        answer:
          'Nie. Dane z rejestrów publicznych stanowią punkt startowy do oceny ryzyka kontrahenta i nie zastępują badania prawnego lub finansowego.',
      },
    ],
    faqsDe: [
      {
        question: 'Ersetzt der B2B-Bericht eine rechtliche Prüfung?',
        answer:
          'Nein. Öffentliche Registerdaten liefern einen schnellen Überblick, ersetzen aber keine individuelle Rechts- oder Steuerberatung.',
      },
    ],
    sources: [
      {
        label: 'Wykaz podatników VAT (Ministerstwo Finansów)',
        url: 'https://www.podatki.gov.pl/wykaz-podatnikow-vat-wyszukiwarka',
      },
      {
        label: 'Portal Rejestrów Sądowych (KRS)',
        url: 'https://prs.ms.gov.pl/krs',
      },
    ],
  },
];
