export type SeoRoute = {
  canonicalPath: string;
  title: string;
  description: string;
  eyebrow: string;
  heading: string;
  intro: string;
  sections: Array<{
    heading: string;
    paragraphs: string[];
    links?: Array<{ label: string; href: string }>;
  }>;
  faqs: Array<{ question: string; answer: string }>;
};

export const SEO_ROUTES: Record<string, SeoRoute> = {
  "/": {
    canonicalPath: "/",
    title: "Kredyty, konta i oszczędności – RaportFinansowy24",
    description:
      "Porównuj kredyty, konta bankowe i sposoby oszczędzania. Skorzystaj z kalkulatorów rat, hipoteki i celu oszczędnościowego RaportFinansowy24.",
    eyebrow: "Porównywarka finansowa online",
    heading: "Podejmuj decyzje finansowe na podstawie liczb",
    intro:
      "RaportFinansowy24 łączy kalkulatory, porównania ofert i praktyczne wyjaśnienia w jednym miejscu. Sprawdź koszt kredytu, porównaj konto bankowe albo policz, jak dojść do wybranego celu oszczędnościowego.",
    sections: [
      {
        heading: "Kalkulatory dopasowane do konkretnej decyzji",
        paragraphs: [
          "Wynik kalkulatora jest punktem wyjścia do dalszego porównania. Zmieniaj kwotę, okres i wkład własny, aby zobaczyć, jak parametry wpływają na ratę oraz całkowity koszt.",
        ],
        links: [
          { label: "Kalkulator kredytu gotówkowego", href: "/loan" },
          { label: "Kalkulator kredytu hipotecznego", href: "/mortgage" },
          { label: "Kalkulator oszczędzania", href: "/savings" },
        ],
      },
      {
        heading: "Porównuj nie tylko reklamowaną stawkę",
        paragraphs: [
          "Przed złożeniem wniosku sprawdź także prowizję, warunki bezpłatności, wymagane wpływy, ubezpieczenia i zasady wcześniejszej spłaty. Warunki ofert mogą się zmieniać, dlatego przed decyzją zawsze zapoznaj się z dokumentami banku.",
        ],
        links: [{ label: "Ranking kont bankowych", href: "/konta" }],
      },
    ],
    faqs: [
      {
        question: "Czy kalkulatory RaportFinansowy24 są bezpłatne?",
        answer:
          "Tak. Podstawowe kalkulatory i porównania są dostępne bez opłat oraz bez obowiązku składania wniosku.",
      },
      {
        question: "Czy porównanie jest wiążącą ofertą banku?",
        answer:
          "Nie. Wyniki mają charakter informacyjny. Ostateczne warunki ustala bank po analizie wniosku i dokumentów.",
      },
    ],
  },
  "/loan": {
    canonicalPath: "/loan",
    title: "Kalkulator kredytu gotówkowego – RaportFinansowy24",
    description:
      "Oblicz ratę i całkowity koszt kredytu gotówkowego. Porównaj kwotę, okres, oprocentowanie i RRSO przed złożeniem wniosku w RaportFinansowy24.",
    eyebrow: "Kredyt gotówkowy",
    heading: "Kalkulator raty kredytu gotówkowego",
    intro:
      "Wprowadź kwotę i okres spłaty, aby oszacować miesięczną ratę oraz koszt finansowania. Kalkulator pomaga porównać scenariusze, ale nie zastępuje indywidualnej oceny zdolności kredytowej.",
    sections: [
      {
        heading: "Na co zwrócić uwagę przy porównaniu kredytu?",
        paragraphs: [
          "Sama rata nie pokazuje pełnego kosztu. Porównaj RRSO, prowizję, odsetki, ubezpieczenie i zasady nadpłaty. Dłuższy okres obniża miesięczne obciążenie, lecz zwykle zwiększa sumę odsetek.",
        ],
        links: [
          { label: "Sprawdź kredyt hipoteczny", href: "/mortgage" },
          { label: "Zobacz konto osobiste", href: "/konta" },
        ],
      },
      {
        heading: "Bezpieczne korzystanie z kalkulatora",
        paragraphs: [
          "Wpisuj kwoty, które odpowiadają Twojemu budżetowi. Zostaw rezerwę na wzrost kosztów życia i nie traktuj maksymalnej dostępnej kwoty jako rekomendacji.",
        ],
      },
    ],
    faqs: [
      {
        question: "Co najbardziej wpływa na ratę kredytu?",
        answer:
          "Największe znaczenie mają kwota, okres spłaty, oprocentowanie oraz dodatkowe koszty, takie jak prowizja i ubezpieczenie.",
      },
      {
        question: "Czy niższa rata oznacza tańszy kredyt?",
        answer:
          "Nie zawsze. Przy dłuższym okresie rata może być niższa, ale całkowita kwota do spłaty często rośnie.",
      },
    ],
  },
  "/konta": {
    canonicalPath: "/konta",
    title: "Ranking kont bankowych za 0 zł – RaportFinansowy24",
    description:
      "Porównaj konta osobiste: opłaty za prowadzenie i kartę, warunki premii, bankomaty, aplikację oraz oprocentowanie oszczędności.",
    eyebrow: "Konta bankowe",
    heading: "Porównaj konto bankowe według realnych kosztów",
    intro:
      "Dobrego konta nie wybiera się wyłącznie po haśle „0 zł”. Sprawdź, jakie wpływy i płatności trzeba wykonać, aby uniknąć opłat, oraz czy funkcje rachunku pasują do Twojego sposobu korzystania z bankowości.",
    sections: [
      {
        heading: "Jak czytać porównanie kont?",
        paragraphs: [
          "Zwróć uwagę na opłatę za konto, kartę, wypłaty z bankomatów i przelewy. Jeśli interesuje Cię premia, sprawdź termin promocji, wymagane transakcje oraz sposób wypłaty nagrody.",
        ],
        links: [
          { label: "Policz oszczędzanie", href: "/savings" },
          { label: "Przejdź do kredytów", href: "/loan" },
        ],
      },
      {
        heading: "Metodyka i aktualność danych",
        paragraphs: [
          "Oferty na stronie są uporządkowane według podstawowych kosztów, bonusów i warunków aktywności. Przed otwarciem rachunku sprawdź aktualną tabelę opłat, regulamin promocji i informacje na stronie banku.",
        ],
      },
    ],
    faqs: [
      {
        question: "Czy konto za 0 zł jest zawsze bezpłatne?",
        answer:
          "Nie. Często bezpłatność karty lub wypłat zależy od liczby transakcji, wpływu wynagrodzenia albo wieku klienta.",
      },
      {
        question: "Czy można mieć więcej niż jedno konto osobiste?",
        answer:
          "Tak, ale warto sprawdzić opłaty i warunki każdego rachunku, aby dodatkowe konto nie generowało niepotrzebnych kosztów.",
      },
    ],
  },
  "/mortgage": {
    canonicalPath: "/mortgage",
    title: "Kalkulator kredytu hipotecznego – RaportFinansowy24",
    description:
      "Oblicz ratę hipoteki, sprawdź wpływ wkładu własnego i okresu spłaty oraz porównaj najważniejsze parametry ofert kredytów mieszkaniowych.",
    eyebrow: "Kredyt hipoteczny",
    heading: "Kalkulator kredytu hipotecznego",
    intro:
      "Oszacuj ratę kredytu mieszkaniowego i sprawdź, jak zmienia ją wartość nieruchomości, wkład własny, okres spłaty oraz oprocentowanie. Następnie porównaj oferty według kosztu i warunków dodatkowych.",
    sections: [
      {
        heading: "Co przygotować przed wnioskiem hipotecznym?",
        paragraphs: [
          "Zacznij od budżetu i bezpiecznej raty, a nie od maksymalnej kwoty kredytu. Przygotuj informacje o dochodach, zobowiązaniach, wkładzie własnym i nieruchomości.",
        ],
        links: [
          { label: "Porównaj konta bankowe", href: "/konta" },
          { label: "Sprawdź kredyt gotówkowy", href: "/loan" },
        ],
      },
      {
        heading: "Rata to nie cały koszt hipoteki",
        paragraphs: [
          "W porównaniu uwzględnij RRSO, marżę, prowizję, koszt wyceny, ubezpieczenia oraz warunki konta lub dodatkowych produktów. Przy oprocentowaniu zmiennym sprawdź także wpływ zmiany stóp na budżet.",
        ],
      },
    ],
    faqs: [
      {
        question: "Jaki wkład własny jest potrzebny?",
        answer:
          "Minimalny wkład zależy od banku i profilu transakcji. W praktyce oferta może wymagać 10% lub 20% wartości nieruchomości.",
      },
      {
        question: "Czy kalkulator pokazuje decyzję kredytową?",
        answer:
          "Nie. Kalkulator przedstawia symulację. Decyzja zależy między innymi od dochodów, historii kredytowej, zobowiązań i wyceny nieruchomości.",
      },
    ],
  },
  "/savings": {
    canonicalPath: "/savings",
    title: "Kalkulator oszczędzania i celu – RaportFinansowy24",
    description:
      "Policz, ile możesz odłożyć na wybrany cel finansowy. Zobacz wpływ kapitału początkowego, miesięcznej wpłaty, czasu i oprocentowania.",
    eyebrow: "Oszczędzanie",
    heading: "Kalkulator celu oszczędnościowego",
    intro:
      "Ustal kwotę celu, kapitał początkowy, miesięczną wpłatę i czas. Symulacja pokaże, jak regularność oszczędzania oraz założone oprocentowanie wpływają na końcowy kapitał.",
    sections: [
      {
        heading: "Jak zaplanować oszczędzanie?",
        paragraphs: [
          "Najpierw określ konkretny cel i termin. Następnie dobierz miesięczną kwotę, która nie narusza poduszki finansowej. Wynik traktuj jako scenariusz, bo oprocentowanie, podatki i inflacja mogą się zmieniać.",
        ],
        links: [
          { label: "Porównaj konta bankowe", href: "/konta" },
          { label: "Wróć do strony głównej", href: "/" },
        ],
      },
      {
        heading: "Regularność ma znaczenie",
        paragraphs: [
          "Stała wpłata po wypłacie pomaga ograniczyć wpływ przypadkowych wydatków. Warto co kilka miesięcy sprawdzić postęp i skorygować cel, kwotę lub termin.",
        ],
      },
    ],
    faqs: [
      {
        question: "Czy wynik uwzględnia inflację?",
        answer:
          "Symulacja pokazuje nominalny kapitał według przyjętych parametrów. Aby ocenić siłę nabywczą, trzeba dodatkowo uwzględnić inflację.",
      },
      {
        question: "Czy oprocentowanie jest gwarantowane?",
        answer:
          "Nie. Wartość w kalkulatorze jest założeniem scenariusza, a rzeczywiste oprocentowanie zależy od wybranego produktu i jego regulaminu.",
      },
    ],
  },
  "/about": {
    canonicalPath: "/about",
    title: "O nas i misja portalu – RaportFinansowy24",
    description:
      "Poznaj misję RaportFinansowy24 – niezależnego portalu z kalkulatorami kredytowymi, porównywarką kont i narzędziami analizy finansowej.",
    eyebrow: "RaportFinansowy24",
    heading: "Niezależna analityka finansowa i kalkulatory online",
    intro:
      "RaportFinansowy24 udostępnia bezpłatne kalkulatory kredytów, oszczędności oraz przejrzyste porównania produktów bankowych.",
    sections: [
      {
        heading: "Narzędzia dostępne w portalu",
        paragraphs: [
          "Wybierz moduł dopasowany do Twojego celu finansowego i policz realne koszty przed podpisaniem umowy z bankiem.",
        ],
        links: [
          { label: "Strona główna", href: "/" },
          { label: "Konta bankowe", href: "/konta" },
          { label: "Kredyt hipoteczny", href: "/mortgage" },
        ],
      },
    ],
    faqs: [],
  },
  "/firma": {
    canonicalPath: "/firma",
    title: "Analiza firmy po NIP i KRS – RaportFinansowy24",
    description:
      "Sprawdź kondycję spółki i dane rejestrowe po numerze NIP lub KRS w module analizy biznesowej RaportFinansowy24.",
    eyebrow: "Analiza biznesowa",
    heading: "Weryfikacja kondycji firmy i danych rejestrowych",
    intro:
      "Wprowadź numer NIP lub KRS, aby sprawdzić publiczne informacje rejestrowe i wskaźniki działalności gospodarczej.",
    sections: [
      {
        heading: "Dodatkowe moduły portalu",
        paragraphs: [
          "Oprócz weryfikacji firm możesz skorzystać z kalkulatorów finansowania oraz rankingu rachunków bankowych.",
        ],
        links: [
          { label: "Strona główna", href: "/" },
          { label: "Kalkulator kredytu", href: "/loan" },
        ],
      },
    ],
    faqs: [],
  },
  "/protokol": {
    canonicalPath: "/protokol",
    title: "Protokół finansowy i audyt – RaportFinansowy24",
    description:
      "Przejdź przez uporządkowany protokół finansowy RaportFinansowy24, aby dopasować bezpieczny plan spłaty i finansowania.",
    eyebrow: "Doradca i protokół",
    heading: "Uporządkowana analiza Twojej sytuacji finansowej",
    intro:
      "Skorzystaj z bezpłatnego kreatora oceny parametrów kredytowych i porównaj dostępne warianty finansowania.",
    sections: [
      {
        heading: "Powiązane kalkulatory",
        paragraphs: [
          "Sprawdź szacunkową wysokość raty przed przejściem do szczegółowego porównania ofert.",
        ],
        links: [
          { label: "Kalkulator kredytu", href: "/loan" },
          { label: "Konta bankowe", href: "/konta" },
        ],
      },
    ],
    faqs: [],
  },
  "/metodologia": {
    canonicalPath: "/metodologia",
    title: "Metodyka porównań i ujawnienie afiliacyjne – RaportFinansowy24",
    description:
      "Dowiedz się, jak RaportFinansowy24 sortuje oferty, weryfikuje dane, ujawnia współpracę afiliacyjną i przyjmuje zgłoszenia poprawek.",
    eyebrow: "Przejrzystość",
    heading: "Metodyka porównań, źródła danych i model wynagrodzenia",
    intro:
      "Strona wyjaśnia kryteria prezentacji produktów finansowych, źródła referencyjne (NBP, GPW Benchmark, BFG, KRS/MF) oraz zasady oznaczania linków afiliacyjnych.",
    sections: [
      {
        heading: "Model afiliacyjny i sortowanie",
        paragraphs: [
          "Serwis może otrzymywać wynagrodzenie od partnerów za przejścia lub wnioski. Nie podwyższa to kosztów użytkownika. Oferty z pełnymi danymi i RRSO są wyróżniane przejrzystością informacji.",
        ],
        links: [
          { label: "Poradniki finansowe", href: "/poradniki" },
          { label: "Kalkulator kredytu", href: "/loan" },
        ],
      },
      {
        heading: "Autor i korekty",
        paragraphs: [
          "Redakcją opiekuje się Zespół RaportFinansowy24. Zgłoszenia błędów i nieaktualnych warunków: raportfinansowy24@gmail.com.",
        ],
      },
    ],
    faqs: [
      {
        question: "Czy link afiliacyjny zwiększa koszt produktu?",
        answer:
          "Nie. Opłaty i oprocentowanie zależą wyłącznie od umowy z właściwą instytucją finansową.",
      },
    ],
  },
  "/poradniki": {
    canonicalPath: "/poradniki",
    title: "Poradniki finansowe – RRSO, konta, hipoteka i KRS | RaportFinansowy24",
    description:
      "Praktyczne poradniki Zespołu RaportFinansowy24: jak porównywać RRSO, czytać regulaminy premii za konto, planować hipotekę i sprawdzać firmy po NIP/KRS.",
    eyebrow: "Baza wiedzy",
    heading: "Poradniki finansowe bez żargonu",
    intro:
      "Krótkie opracowania edukacyjne przygotowane przez Zespół RaportFinansowy24 z odnośnikami do oficjalnych źródeł publicznych.",
    sections: [
      {
        heading: "Dostępne opracowania",
        paragraphs: [
          "Wybierz temat, aby zapoznać się z listą kontrolną przed podpisaniem umowy lub wyborem oferty.",
        ],
        links: [
          { label: "RRSO a całkowity koszt kredytu", href: "/poradniki/rrso-i-calkowity-koszt-kredytu" },
          { label: "Premia 650 zł czy 900 zł — jak czytać regulaminy", href: "/poradniki/jak-czytac-premie-za-konto" },
          { label: "Hipoteka: wkład własny i stopy", href: "/poradniki/hipoteka-wklad-wlasny-i-stopy" },
          { label: "Jak sprawdzić firmę po NIP i KRS", href: "/poradniki/jak-sprawdzic-firme-krs-nip" },
        ],
      },
    ],
    faqs: [],
  },
  "/poradniki/rrso-i-calkowity-koszt-kredytu": {
    canonicalPath: "/poradniki/rrso-i-calkowity-koszt-kredytu",
    title: "RRSO a całkowity koszt kredytu – poradnik RaportFinansowy24",
    description:
      "Dlaczego najniższa miesięczna rata nie zawsze oznacza najtańszy kredyt i jak czytać przykład reprezentatywny przed podpisaniem umowy.",
    eyebrow: "Kredyt gotówkowy",
    heading: "RRSO a całkowity koszt kredytu: jak porównywać oferty bez pułapki samej raty",
    intro:
      "Wyjaśniamy rolę RRSO, prowizji, ubezpieczenia i okresu spłaty przy porównywaniu kredytów konsumenckich.",
    sections: [
      {
        heading: "Porównuj identyczną kwotę i okres",
        paragraphs: [
          "Sama wysokość raty zależy mocno od długości okresu spłaty. Rzetelne porównanie wymaga zestawienia tych samych założeń oraz sprawdzenia całkowitej kwoty do zapłaty.",
        ],
        links: [{ label: "Otwórz kalkulator kredytu", href: "/loan" }],
      },
    ],
    faqs: [
      {
        question: "Czy niższe RRSO zawsze oznacza niższy całkowity koszt?",
        answer:
          "Przy tej samej kwocie, okresie i rodzaju rat — co do zasady tak. Zawsze porównuj też całkowitą kwotę do zapłaty.",
      },
    ],
  },
  "/poradniki/jak-czytac-premie-za-konto": {
    canonicalPath: "/poradniki/jak-czytac-premie-za-konto",
    title: "Premia 650 zł czy 900 zł? Regulaminy kont – RaportFinansowy24",
    description:
      "Jak odróżnić bezpośrednią premię gotówkową od warunkowego cashbacku i promocji łączonych przy zakładaniu konta bankowego.",
    eyebrow: "Konta bankowe",
    heading: "Premia 650 zł czy 900 zł? Jak czytać regulaminy promocji kont bankowych",
    intro:
      "Wyjaśniamy, skąd biorą się różne kwoty premii w rankingach i na co zwrócić uwagę przed otwarciem rachunku.",
    sections: [
      {
        heading: "Premia bezpośrednia kontra pakiet łączony",
        paragraphs: [
          "Niższe kwoty (np. do 650 zł) często dotyczą pojedynczego mechanizmu cashback, a wyższe (np. 900 zł i więcej) sumują kilka osobnych warunków i promocji.",
        ],
        links: [{ label: "Porównaj konta bankowe", href: "/konta" }],
      },
    ],
    faqs: [
      {
        question: "Czy premia za konto jest zawsze bezwarunkowa?",
        answer:
          "Nie. Wypłata zależy od spełnienia warunków aktywności oraz terminów z regulaminu promocji banku.",
      },
    ],
  },
  "/poradniki/hipoteka-wklad-wlasny-i-stopy": {
    canonicalPath: "/poradniki/hipoteka-wklad-wlasny-i-stopy",
    title: "Hipoteka: wkład własny, marża i stopy – RaportFinansowy24",
    description:
      "Jak zaplanować bezpieczną ratę kredytu hipotecznego, uwzględnić koszty okołokredytowe i sprawdzić oficjalne stopy NBP.",
    eyebrow: "Kredyt hipoteczny",
    heading: "Kredyt hipoteczny: wkład własny, marża i ryzyko zmiany stóp procentowych",
    intro:
      "Praktyczne wprowadzenie do porównywania kredytów mieszkaniowych bez opierania się wyłącznie na maksymalnej zdolności.",
    sections: [
      {
        heading: "Bufor bezpieczeństwa i koszty dodatkowe",
        paragraphs: [
          "Oprócz raty uwzględnij wkład własny, ubezpieczenia, wycenę nieruchomości oraz opłaty notarialne. Aktualne stopy sprawdzaj na nbp.pl oraz gpwbenchmark.pl.",
        ],
        links: [{ label: "Otwórz symulator hipoteki", href: "/mortgage" }],
      },
    ],
    faqs: [
      {
        question: "Gdzie sprawdzić aktualne stopy procentowe NBP?",
        answer:
          "Bezpośrednio na oficjalnych stronach NBP (nbp.pl) oraz administratora wskaźników GPW Benchmark (gpwbenchmark.pl).",
      },
    ],
  },
  "/poradniki/jak-sprawdzic-firme-krs-nip": {
    canonicalPath: "/poradniki/jak-sprawdzic-firme-krs-nip",
    title: "Jak sprawdzić firmę po NIP i KRS – poradnik B2B RaportFinansowy24",
    description:
      "Checklista weryfikacji kontrahenta w Białej Liście VAT MF, KRS oraz sprawozdaniach finansowych RDF przed umową B2B.",
    eyebrow: "Dla firm (B2B)",
    heading: "Jak sprawdzić kontrahenta po NIP i KRS przed podpisaniem umowy B2B",
    intro:
      "Dowiedz się, które publiczne rejestry warto zweryfikować przed przelewem lub udzieleniem odroczonego terminu płatności.",
    sections: [
      {
        heading: "Biała Lista VAT i sprawozdania RDF",
        paragraphs: [
          "Zweryfikuj numer NIP, rachunek bankowy na Białej Liście MF, sposób reprezentacji w KRS oraz podstawowe wskaźniki z raportów finansowych.",
        ],
        links: [{ label: "Przejdź do modułu B2B", href: "/firma" }],
      },
    ],
    faqs: [
      {
        question: "Czy raport B2B zastępuje indywidualny audyt prawny?",
        answer:
          "Nie. Dane z rejestrów publicznych stanowią punkt startowy do oceny ryzyka kontrahenta.",
      },
    ],
  },
};

export const SEO_ROUTES_DE: Record<string, SeoRoute> = {
  "/": {
    canonicalPath: "/",
    title: "Kredite, Konten & Sparen – RaportFinansowy24",
    description:
      "Vergleichen Sie Kredite, Bankkonten und Sparpläne. Nutzen Sie Raten-, Hypotheken- und Sparzielrechner auf RaportFinansowy24.",
    eyebrow: "Online-Finanzvergleich",
    heading: "Finanzentscheidungen auf Basis realer Zahlen treffen",
    intro:
      "RaportFinansowy24 vereint präzise Rechner, Angebotsvergleiche und verständliche Erklärungen an einem Ort. Prüfen Sie Kreditkosten, vergleichen Sie Girokonten oder planen Sie Ihr Sparziel.",
    sections: [
      {
        heading: "Rechner abgestimmt auf Ihre Entscheidung",
        paragraphs: [
          "Das Ergebnis des Rechners ist der Ausgangspunkt für den Vergleich. Passen Sie Betrag, Laufzeit und Eigenkapital an, um die Auswirkung auf Monatsrate und Gesamtkosten sofort zu sehen.",
        ],
        links: [
          { label: "Ratenkreditrechner", href: "/loan" },
          { label: "Baufinanzierungsrechner", href: "/mortgage" },
          { label: "Sparzielrechner", href: "/savings" },
        ],
      },
      {
        heading: "Nicht nur den Werbezins vergleichen",
        paragraphs: [
          "Prüfen Sie vor dem Antrag auch Abschlussgebühren, Kostenfreiheitsbedingungen, geforderte Geldeingänge, Versicherungen und Sondertilgungsregeln. Konditionen können sich ändern – lesen Sie vor der Entscheidung immer die Bankunterlagen.",
        ],
        links: [{ label: "Bankkonten-Ranking", href: "/konta" }],
      },
    ],
    faqs: [
      {
        question: "Sind die Rechner von RaportFinansowy24 kostenlos?",
        answer:
          "Ja. Die grundlegenden Rechner und Vergleiche stehen kostenlos und ohne Antragspflicht zur Verfügung.",
      },
      {
        question: "Ist der Vergleich ein verbindliches Bankangebot?",
        answer:
          "Nein. Die Ergebnisse dienen der Information. Die endgültigen Konditionen legt die Bank nach Prüfung von Antrag und Unterlagen fest.",
      },
    ],
  },
  "/loan": {
    canonicalPath: "/loan",
    title: "Ratenkreditrechner – RaportFinansowy24",
    description:
      "Berechnen Sie Monatsrate und Gesamtkosten eines Ratenkredits. Vergleichen Sie Betrag, Laufzeit, Zinssatz und effektiven Jahreszins (RRSO) auf RaportFinansowy24.",
    eyebrow: "Ratenkredit",
    heading: "Ratenkredit- und Kostenrechner",
    intro:
      "Geben Sie Kreditbetrag und Laufzeit ein, um die monatliche Rate und Finanzierungskosten zu schätzen. Der Rechner hilft beim Szenariovergleich, ersetzt jedoch keine individuelle Bonitätsprüfung.",
    sections: [
      {
        heading: "Worauf sollte man beim Kreditvergleich achten?",
        paragraphs: [
          "Die Rate allein zeigt nicht die Gesamtkosten. Vergleichen Sie den effektiven Jahreszins (RRSO), Provision, Zinsen, Versicherung und Regeln für vorzeitige Rückzahlung.",
        ],
        links: [
          { label: "Baufinanzierung prüfen", href: "/mortgage" },
          { label: "Girokonten ansehen", href: "/konta" },
        ],
      },
      {
        heading: "Sicherer Umgang mit dem Rechner",
        paragraphs: [
          "Wählen Sie Beträge, die zu Ihrem Budget passen. Halten Sie eine Reserve für steigende Lebenshaltungskosten bereit.",
        ],
      },
    ],
    faqs: [
      {
        question: "Was beeinflusst die Kreditrate am stärksten?",
        answer:
          "Den größten Einfluss haben Kreditsumme, Laufzeit, Zinssatz sowie Zusatzkosten wie Provision und Restschuldversicherung.",
      },
      {
        question: "Bedeutet eine niedrigere Rate immer einen günstigeren Kredit?",
        answer:
          "Nicht unbedingt. Bei längerer Laufzeit sinkt zwar die Monatsrate, aber die gesamte Rückzahlungssumme steigt häufig.",
      },
    ],
  },
  "/konta": {
    canonicalPath: "/konta",
    title: "Bankkonten-Ranking für 0 PLN – RaportFinansowy24",
    description:
      "Vergleichen Sie Girokonten: Kontoführungs- und Kartengebühren, Prämienbedingungen, Geldautomaten, App sowie Sparzinsen.",
    eyebrow: "Bankkonten",
    heading: "Bankkonten nach realen Kosten vergleichen",
    intro:
      "Ein gutes Konto wählt man nicht nur nach dem Schlagwort „0 PLN“. Prüfen Sie, welche Geldeingänge oder Kartenzahlungen für die Gebührenfreiheit nötig sind.",
    sections: [
      {
        heading: "So lesen Sie den Kontovergleich",
        paragraphs: [
          "Achten Sie auf Kontoführungsgebühr, Kartengebühr, Abhebungen und Überweisungen. Bei Startprämien prüfen Sie Fristen und erforderliche Transaktionen.",
        ],
        links: [
          { label: "Sparplan berechnen", href: "/savings" },
          { label: "Zu den Krediten", href: "/loan" },
        ],
      },
      {
        heading: "Methodik und Aktualität",
        paragraphs: [
          "Die Angebote sind nach Basiskosten, Boni und Aktivitätsbedingungen sortiert. Prüfen Sie vor Kontoeröffnung immer das aktuelle Preisverzeichnis der Bank.",
        ],
      },
    ],
    faqs: [
      {
        question: "Ist ein Konto für 0 PLN immer komplett kostenlos?",
        answer:
          "Nein. Oft hängt die Kostenfreiheit von Karte oder Abhebungen von der Transaktionszahl, dem Gehaltseingang oder dem Alter ab.",
      },
      {
        question: "Darf man mehrere Girokonten besitzen?",
        answer:
          "Ja, es lohnt sich aber, Gebühren und Bedingungen jedes Kontos zu prüfen.",
      },
    ],
  },
  "/mortgage": {
    canonicalPath: "/mortgage",
    title: "Baufinanzierungsrechner – RaportFinansowy24",
    description:
      "Berechnen Sie die Hypothekenrate, prüfen Sie den Einfluss von Eigenkapital und Laufzeit und vergleichen Sie Wohnbaukredit-Angebote.",
    eyebrow: "Baufinanzierung",
    heading: "Hypotheken- und Baufinanzierungsrechner",
    intro:
      "Schätzen Sie Ihre Immobilienrate und prüfen Sie, wie Immobilienwert, Eigenkapital, Laufzeit und Zinssatz die Belastung verändern.",
    sections: [
      {
        heading: "Vorbereitung auf die Baufinanzierung",
        paragraphs: [
          "Starten Sie mit Ihrem Budget und einer sicheren Monatsrate, nicht mit dem Maximalbetrag. Bereiten Sie Nachweise zu Einkommen, Verbindlichkeiten, Eigenkapital und Immobilie vor.",
        ],
        links: [
          { label: "Bankkonten vergleichen", href: "/konta" },
          { label: "Ratenkredit prüfen", href: "/loan" },
        ],
      },
      {
        heading: "Die Rate ist nicht alles",
        paragraphs: [
          "Berücksichtigen Sie effektiven Jahreszins (RRSO), Bankmarge, Abschlussgebühr, Gutachterkosten und Versicherungen.",
        ],
      },
    ],
    faqs: [
      {
        question: "Wie viel Eigenkapital wird benötigt?",
        answer:
          "Das Mindesteigenkapital hängt von der Bank ab – in der Praxis meist 10% oder 20% des Immobilienwerts.",
      },
      {
        question: "Zeigt der Rechner eine verbindliche Kreditzusage?",
        answer:
          "Nein. Der Rechner liefert eine Simulation. Die Entscheidung hängt von Einkommen, Bonität, Verpflichtungen und Immobilienbewertung ab.",
      },
    ],
  },
  "/savings": {
    canonicalPath: "/savings",
    title: "Spar- & Zielrechner – RaportFinansowy24",
    description:
      "Berechnen Sie, wie viel Sie für Ihr finanzielles Ziel ansparen können. Sehen Sie die Wirkung von Startkapital, Monatsrate, Zeit und Zinsen.",
    eyebrow: "Sparen",
    heading: "Sparziel- und Zinseszinsrechner",
    intro:
      "Legen Sie Zielbetrag, Startkapital, monatliche Sparrate und Zeitraum fest. Die Simulation zeigt den Einfluss von Regelmäßigkeit und Rendite.",
    sections: [
      {
        heading: "Sparen richtig planen",
        paragraphs: [
          "Definieren Sie zuerst ein konkretes Ziel und einen Zeithorizont. Wählen Sie eine monatliche Rate, die Ihre Liquiditätsreserve nicht gefährdet.",
        ],
        links: [
          { label: "Bankkonten vergleichen", href: "/konta" },
          { label: "Zur Startseite", href: "/" },
        ],
      },
      {
        heading: "Kontinuität zahlt sich aus",
        paragraphs: [
          "Ein fester Dauerauftrag nach Gehaltseingang schützt vor Spontanausgaben und stärkt den Zinseszinseffekt.",
        ],
      },
    ],
    faqs: [
      {
        question: "Berücksichtigt das Ergebnis die Inflation?",
        answer:
          "Die Simulation zeigt das nominale Endkapital gemäß den gewählten Parametern.",
      },
      {
        question: "Ist der Zinssatz garantiert?",
        answer:
          "Nein. Der Zinssatz im Rechner ist eine Szenarioannahme; reale Konditionen hängen vom gewählten Produkt ab.",
      },
    ],
  },
  "/about": {
    canonicalPath: "/about",
    title: "Über uns & Mission – RaportFinansowy24",
    description:
      "Lernen Sie die Mission von RaportFinansowy24 kennen – unabhängiges Finanzportal mit Kreditrechnern, Kontovergleich und Analysetools.",
    eyebrow: "RaportFinansowy24",
    heading: "Unabhängige Finanzanalytik & Online-Rechner",
    intro:
      "RaportFinansowy24 bietet kostenlose Kredit- und Sparrechner sowie transparente Vergleiche von Bankprodukten.",
    sections: [
      {
        heading: "Verfügbare Portal-Module",
        paragraphs: [
          "Wählen Sie das passende Modul für Ihr Finanzziel und prüfen Sie reale Kosten vor Vertragsabschluss.",
        ],
        links: [
          { label: "Startseite", href: "/" },
          { label: "Bankkonten", href: "/konta" },
          { label: "Baufinanzierung", href: "/mortgage" },
        ],
      },
    ],
    faqs: [],
  },
  "/firma": {
    canonicalPath: "/firma",
    title: "Unternehmensanalyse nach NIP & KRS – RaportFinansowy24",
    description:
      "Prüfen Sie die finanzielle Lage und Registerdaten eines Unternehmens per NIP- oder KRS-Nummer im B2B-Analysemodul von RaportFinansowy24.",
    eyebrow: "B2B-Analyse",
    heading: "Prüfung von Unternehmensbonität & Registerdaten",
    intro:
      "Geben Sie eine NIP- oder KRS-Nummer ein, um öffentliche Registerdaten und Kennzahlen der Geschäftstätigkeit zu prüfen.",
    sections: [
      {
        heading: "Weitere Portal-Module",
        paragraphs: [
          "Neben der Unternehmensprüfung stehen Ihnen Finanzierungsrechner und das Konten-Ranking zur Verfügung.",
        ],
        links: [
          { label: "Startseite", href: "/" },
          { label: "Kreditrechner", href: "/loan" },
        ],
      },
    ],
    faqs: [],
  },
  "/protokol": {
    canonicalPath: "/protokol",
    title: "Finanzprotokoll & KI-Audit – RaportFinansowy24",
    description:
      "Durchlaufen Sie das strukturierte Finanzprotokoll von RaportFinansowy24 für einen sicheren Tilgungs- und Finanzierungsplan.",
    eyebrow: "Berater & Protokoll",
    heading: "Strukturierte Analyse Ihrer Finanzsituation",
    intro:
      "Nutzen Sie den kostenlosen Assistenten zur Bewertung Ihrer Kreditparameter und vergleichen Sie verfügbare Optionen.",
    sections: [
      {
        heading: "Verknüpfte Rechner",
        paragraphs: [
          "Prüfen Sie vorab die geschätzte Monatsrate im Detailvergleich.",
        ],
        links: [
          { label: "Kreditrechner", href: "/loan" },
          { label: "Bankkonten", href: "/konta" },
        ],
      },
    ],
    faqs: [],
  },
  "/metodologia": {
    canonicalPath: "/metodologia",
    title: "Methodik & Offenlegung von Partnerlinks – RaportFinansowy24",
    description:
      "Erfahren Sie, wie RaportFinansowy24 Angebote sortiert, Daten prüft, Provisionen offenlegt und Korrekturen verarbeitet.",
    eyebrow: "Transparenz",
    heading: "Vergleichsmethodik, Datenquellen und Vergütungsmodell",
    intro:
      "Diese Seite erläutert Sortierkriterien, offizielle Referenzquellen sowie die Kennzeichnung von Partnerlinks.",
    sections: [
      {
        heading: "Offenlegung & Redaktion",
        paragraphs: [
          "Herausgeber: Team RaportFinansowy24. Korrekturen bitte an raportfinansowy24@gmail.com.",
        ],
        links: [
          { label: "Ratgeber", href: "/poradniki" },
          { label: "Kreditrechner", href: "/loan" },
        ],
      },
    ],
    faqs: [],
  },
  "/poradniki": {
    canonicalPath: "/poradniki",
    title: "Finanzratgeber – RRSO, Konten, Hypothek & KRS | RaportFinansowy24",
    description:
      "Kompakte Leitfäden von Team RaportFinansowy24 zu Effektivzins, Kontoprämien, Baufinanzierung und B2B-Prüfung.",
    eyebrow: "Wissensbereich",
    heading: "Finanzratgeber ohne Fachjargon",
    intro: "Kompakte Leitfäden mit Verweisen auf offizielle Quellen.",
    sections: [
      {
        heading: "Verfügbare Beiträge",
        paragraphs: ["Wählen Sie ein Thema für den direkten Einstieg."],
        links: [
          { label: "RRSO vs. Gesamtkosten", href: "/poradniki/rrso-i-calkowity-koszt-kredytu" },
          { label: "Kontoprämien richtig lesen", href: "/poradniki/jak-czytac-premie-za-konto" },
          { label: "Baufinanzierung & Zinsrisiko", href: "/poradniki/hipoteka-wklad-wlasny-i-stopy" },
          { label: "Geschäftspartner per NIP/KRS prüfen", href: "/poradniki/jak-sprawdzic-firme-krs-nip" },
        ],
      },
    ],
    faqs: [],
  },
  "/poradniki/rrso-i-calkowity-koszt-kredytu": {
    canonicalPath: "/poradniki/rrso-i-calkowity-koszt-kredytu",
    title: "RRSO vs. Gesamtkosten – RaportFinansowy24",
    description: "Warum die niedrigste Rate nicht immer der günstigste Kredit ist.",
    eyebrow: "Ratenkredit",
    heading: "RRSO vs. Gesamtkosten: Kredite richtig vergleichen",
    intro: "Einfluss von Laufzeit, Gebühren und repräsentativem Beispiel.",
    sections: [
      {
        heading: "Gleicher Betrag, gleiche Laufzeit",
        paragraphs: ["Vergleichen Sie Angebote stets mit identischen Parametern."],
        links: [{ label: "Kreditrechner öffnen", href: "/loan" }],
      },
    ],
    faqs: [],
  },
  "/poradniki/jak-czytac-premie-za-konto": {
    canonicalPath: "/poradniki/jak-czytac-premie-za-konto",
    title: "Kontoprämien richtig lesen – RaportFinansowy24",
    description: "Unterschied zwischen Direktbonus und bedingtem Cashback.",
    eyebrow: "Bankkonten",
    heading: "Kontoprämie richtig lesen: Direktbonus vs. Cashback",
    intro: "Worauf Sie in Aktionsbedingungen vor Kontoeröffnung achten sollten.",
    sections: [
      {
        heading: "Prämienarten trennen",
        paragraphs: ["Prüfen Sie Karenzzeit, Aktivitätsbedingungen und Folgegebühren."],
        links: [{ label: "Konten vergleichen", href: "/konta" }],
      },
    ],
    faqs: [],
  },
  "/poradniki/hipoteka-wklad-wlasny-i-stopy": {
    canonicalPath: "/poradniki/hipoteka-wklad-wlasny-i-stopy",
    title: "Baufinanzierung & Eigenkapital – RaportFinansowy24",
    description: "Eigenkapital, Marge, Zinsrisiko und Nebenkosten realistisch planen.",
    eyebrow: "Baufinanzierung",
    heading: "Baufinanzierung: Eigenkapital, Marge und Zinsrisiko",
    intro: "Sichere Monatsraten statt Maximalbetrag.",
    sections: [
      {
        heading: "Puffer einplanen",
        paragraphs: ["Aktuelle Leitzinsen finden Sie auf nbp.pl und gpwbenchmark.pl."],
        links: [{ label: "Hypothekenrechner öffnen", href: "/mortgage" }],
      },
    ],
    faqs: [],
  },
  "/poradniki/jak-sprawdzic-firme-krs-nip": {
    canonicalPath: "/poradniki/jak-sprawdzic-firme-krs-nip",
    title: "Geschäftspartner per NIP & KRS prüfen – RaportFinansowy24",
    description: "Checkliste für MF-Whitelist, KRS und Jahresabschlüsse (RDF).",
    eyebrow: "Für Unternehmen (B2B)",
    heading: "Geschäftspartner per NIP und KRS prüfen",
    intro: "Öffentliche Registerdaten als Basis für die B2B-Risikoprüfung.",
    sections: [
      {
        heading: "Basisprüfung vor Zahlung",
        paragraphs: ["Prüfen Sie NIP, USt-Status, Vertretungsbefugnis und RDF-Abschlüsse."],
        links: [{ label: "Zum B2B-Modul", href: "/firma" }],
      },
    ],
    faqs: [],
  },
};

export const SEO_ROUTE_ALIASES: Record<string, string> = {
  "/hipoteka": "/mortgage",
  "/kredyt-hipoteczny": "/mortgage",
  "/banki": "/konta",
  "/konta-bankowe": "/konta",
  "/oferty": "/konta",
  "/o-nas": "/about",
  "/about-us": "/about",
  "/spolka": "/firma",
  "/krs": "/firma",
  "/analiza-firmy": "/firma",
  "/funnel": "/protokol",
  "/lejek": "/protokol",
  "/audyt": "/protokol",
};

export function resolveSeoRoute(requestPath: string, lang: "pl" | "de" = "pl"): SeoRoute | null {
  const rawPathname = requestPath.split("?")[0] || "/";
  const pathname = rawPathname === "/" ? "/" : rawPathname.replace(/\/+$/, "") || "/";
  const canonicalPath = SEO_ROUTE_ALIASES[pathname] || pathname;
  const dict = lang === "de" ? SEO_ROUTES_DE : SEO_ROUTES;
  return dict[canonicalPath] || SEO_ROUTES[canonicalPath] || null;
}

export function syncClientSeoHead(pathname: string, lang: "pl" | "de" = "pl"): void {
  if (typeof document === "undefined" || typeof window === "undefined") return;
  document.documentElement.lang = lang;
  const route = resolveSeoRoute(pathname, lang);
  if (!route) return;

  document.title = route.title;

  const setMeta = (selector: string, attrName: "name" | "property", attrValue: string, content: string) => {
    let el = document.head.querySelector<HTMLMetaElement>(selector);
    if (!el) {
      el = document.createElement("meta");
      el.setAttribute(attrName, attrValue);
      document.head.appendChild(el);
    }
    el.setAttribute("content", content);
  };

  const canonicalUrl = `${window.location.origin}${route.canonicalPath === "/" ? "/" : route.canonicalPath}`;

  setMeta('meta[name="description"]', "name", "description", route.description);
  setMeta('meta[property="og:title"]', "property", "og:title", route.title);
  setMeta('meta[property="og:description"]', "property", "og:description", route.description);
  setMeta('meta[property="og:url"]', "property", "og:url", canonicalUrl);
  setMeta('meta[property="og:locale"]', "property", "og:locale", lang === "de" ? "de_DE" : "pl_PL");
  setMeta('meta[name="twitter:title"]', "name", "twitter:title", route.title);
  setMeta('meta[name="twitter:description"]', "name", "twitter:description", route.description);

  let canonicalLink = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!canonicalLink) {
    canonicalLink = document.createElement("link");
    canonicalLink.setAttribute("rel", "canonical");
    document.head.appendChild(canonicalLink);
  }
  canonicalLink.setAttribute("href", canonicalUrl);
}
