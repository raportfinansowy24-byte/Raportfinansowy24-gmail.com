# Instrukcja dla AI Studio: poprawa raport-finansowy24.pl

## Zadanie

Pracujesz jako agent, który analizuje i rozwija istniejącą stronę **https://www.raport-finansowy24.pl/**. Najpierw sprawdź obecny kod, strukturę, technologie i działające funkcje. Następnie popraw stronę główną zgodnie z poniższym briefem. Nie usuwaj działających modułów ani istniejących integracji tylko po to, by uprościć implementację. Nie wdrażaj zmian na produkcję bez wyraźnego polecenia właściciela.

Celem jest zwiększenie liczby wartościowych, mierzalnych konwersji i przychodów przez pomoc użytkownikowi w wyborze właściwego produktu. Nie obiecuj wzrostu sprzedaży bez danych. Traktuj poniższe diagnozy dotyczące strony jako punkt startowy, a nie zamiennik aktualnego przeglądu kodu i treści produkcyjnych.

## Kontekst strony i stwierdzone tarcia

W publicznym widoku strony z 20 grudnia 2026 r. strona główna komunikowała siedem obszarów: kredyty gotówkowe, konta z premiami, hipoteki, konsolidację, oszczędzanie i lokaty, analizę firm NIP/KRS oraz doradcę AI. Widoczne były kalkulator rat, linki do ofert banków, program poleceń oraz oferta raportów B2B.

W tym samym widoku występowały różne kwoty premii — do 650 zł i do 900 zł — bez wyjaśnienia różnicy przy komunikacie. Oferty kredytowe prowadziły przyciskiem „Sprawdź ofertę”, ale publiczny tekst strony głównej nie przedstawiał obok kompletnego, porównywalnego zestawu kosztów i warunków. Widoczne były też wskaźniki stóp NBP i WIBOR. Ich aktualność wymaga potwierdzenia przed dalszym wyświetlaniem.

To są obserwacje wyglądu i tekstu publicznej strony, a nie potwierdzone wyniki biznesowe. Nie zakładaj, że strona obecnie przynosi straty. Nie wymyślaj statystyk ruchu, konwersji, prowizji, sprzedaży, marży, pozycji SEO ani statusu wdrożenia. Rozdzielaj fakty, założenia i dane, które trzeba pozyskać.

## Nowy kierunek wizualny

Użyj załączonego obrazu jako referencji. Zastosuj stylistykę nowoczesnego, premium dashboardu finansowo-technologicznego:

- ciemne, granatowe tło z głębokimi niebieskimi gradientami;
- neonową zieleń dla najważniejszych działań i pozytywnych sygnałów, a cyjanowy/błękitny jako kolor uzupełniający;
- stały panel nawigacji po lewej na dużym ekranie, z logo **RaportFinansowy24** oraz czytelnymi pozycjami: Pulpit, Kredyt, Hipoteka, Oszczędzanie, Oferty, Asystent AI, Automatyzacja, Publikacje Shorts i Analityka — ukryj lub przenieś pozycje, które nie istnieją jako działające funkcje;
- górny pasek z nazwą marki, kontekstem strony i krótkimi kontrolkami konta/statusu tylko tam, gdzie prowadzą do realnych funkcji;
- centralny hero z jedną główną korzyścią, krótką listą zalet i wyrazistym CTA;
- karty poboczne dla wybranych skrótów, statusu albo aktualnych funkcji — bez fikcyjnych wskaźników, sztucznych powiadomień ani nieprawdziwego statusu „LIVE”;
- zaokrąglone panele, subtelne obrysy, delikatne światło, mocny kontrast i duże, czytelne przyciski;
- przyjazna ilustracja asystenta finansowego/robota może pełnić funkcję charakterystycznego elementu marki. Nie rozciągaj mockupu na całą stronę i nie udawaj, że na grafice jest działająca funkcja.

Na telefonie pokaż wysuwane menu, czytelną nawigację, wygodne przyciski i karty w jednej kolumnie. Upewnij się, że ilustracja nie zasłania tekstu ani CTA. Zachowaj dostępność klawiatury, etykiety dla kontrolek, widoczne stany fokusu i `prefers-reduced-motion`.

## Hierarchia strony głównej i treść

Prowadź użytkownika przez krótką ścieżkę **potrzeba → dopasowanie → porównanie → decyzja**. Nie pokazuj siedmiu równorzędnych głównych działań naraz. Hero ma mieć jedno główne CTA i maksymalnie jedno wyraźnie drugorzędne CTA.

Dla konsumentów grupuj produkty według potrzeb, np. „Szukam finansowania”, „Chcę konto z premią”, „Chcę obniżyć raty” i „Szukam miejsca dla oszczędności”. Oddziel ścieżkę firmową. Pozostałe kategorie umieść w nawigacji albo niżej na stronie.

Każda karta oferty powinna prezentować parametry istotne dla decyzji i wymagane dla danego produktu, w tym RRSO oraz przykład reprezentatywny, całkowity koszt, okres, kluczowe opłaty i warunki. Pokaż źródło oraz datę ostatniego sprawdzenia. Warunki potwierdzaj z aktualnym feedem lub partnerem. Gdy brakuje wiarygodnej aktualizacji, oznacz dane jako wymagające odświeżenia albo ukryj je. Nie prezentuj ogólnego „najlepsza oferta” bez podania kryteriów.

Wyjaśnij w zrozumiałym języku, czy Raport Finansowy 24 otrzymuje wynagrodzenie za przejście, lead lub zawartą umowę. Ujawnienie musi być widoczne przed decyzją użytkownika i przy odpowiednich elementach promocyjnych. Opublikuj metodologię rankingu i wyjaśnij, czy model wynagrodzenia wpływa na kolejność ofert. Zapewnij weryfikację zgodności prawnej przed publikacją zmian.

Buduj zaufanie przez nazwisko autora, kwalifikacje lub reviewera, metodologię porównania, jawne źródła, daty aktualizacji, kontakt i prostą politykę korekt. W treściach finansowych pokazuj pełny koszt i warunki. Nie nazywaj treści indywidualną poradą, jeśli nią nie jest.

## CTA i ścieżki konwersji

Projektuj CTA jako konkretne następne kroki, nie ogólne hasła typu „Dowiedz się więcej”. Rozważ i przetestuj:

1. W hero: **„Oblicz ratę i porównaj całkowity koszt”** jako działanie główne dla ścieżki kredytowej. Jako drugie: **„Szukam konta z premią”**. Nie pokazuj obu jednakowo, jeśli oznaczałoby to dwie główne konwersje.
2. Po obliczeniu raty: **„Porównaj oferty dla tej kwoty”**. Zachowaj parametry kalkulatora przy przejściu, aby użytkownik nie musiał wpisywać ich drugi raz. Oznacz wynik kalkulatora jako szacunkowy.
3. Przy każdej ofercie najpierw pokaż **„Zobacz warunki i pełne koszty”**. Po podaniu porównywalnych informacji użyj drugiego kroku **„Przejdź do banku”**.
4. Dla osób niezdecydowanych: **„Pomóż mi wybrać”** i krótki proces 2–3 pytań o potrzebę. Zawsze dodaj „Nie wiem”/„Pomiń” i pokaż powód sugerowanej ścieżki.
5. Dla przedsiębiorców: **„Zobacz przykładowy raport firmy”**, następnie podgląd, zakres i cenę lub pakiety; dopiero po tym **„Zamów raport”**. Najpierw przetestuj popyt na raporty B2B. Nie gwarantuj subskrypcji ani przychodu bez potwierdzenia opłacalności danych.
6. W nieukończonym procesie możesz udostępnić **„Wróć do obliczeń”**, ale bez presji, nieuzasadnionego zbierania danych czy zapisywania wrażliwych danych bez podstawy i zgody.

Umieszczaj CTA kontekstowo. Na jednym widoku unikaj kilku jaskrawych, równorzędnych przycisków. Zachowuj jasne etykiety; nie stosuj dark patterns, fałszywej pilności ani liczników czasu bez rzeczywistej podstawy.

## Modele przychodów do weryfikacji

Traktuj te modele jako hipotezy do przetestowania:

- **Afiliacja:** dopasowane porównanie niewielkiej liczby aktualnych ofert, z jawnymi kryteriami i ujawnieniem wynagrodzenia. Optymalizuj zatwierdzone konwersje i przychód na sesję, nie sam CTR.
- **Raporty B2B:** test pojedynczego raportu, paczki lub subskrypcji na osobnej ścieżce dla firm. Sprawdź marżę po kosztach danych, CAC, powtórne zakupy i churn.
- **Leady finansowe:** rozważaj je tylko przy przejrzystym celu, prawidłowej podstawie prawnej, minimalizacji i ochronie danych oraz jasnym wskazaniu odbiorcy i procesu.

Nie dodawaj reklam banerowych jako domyślnego rozwiązania. Najpierw sprawdź, czy uproszczenie wyboru i jakość oferty poprawiają realny wynik bez obniżania zaufania i jakości leadów.

## Plan wdrożenia

### Etap 1 — szybkie poprawki
1. Zweryfikuj spójność premii, aktualność stóp i odsetek, oznaczenia rankingowe oraz daty. Ustal jedno źródło aktualnych danych i regułę ukrywania przeterminowanych wartości.
2. Dodaj jasne ujawnienie współpracy afiliacyjnej i metodologię rankingu.
3. Ogranicz liczbę CTA w hero; przetestuj jedną główną ścieżkę użytkownika i osobne wejście dla firm.

### Etap 2 — konwersja i jakość danych
4. Przebuduj karty produktowe tak, by porównywały koszt, warunki i datę aktualizacji przed przejściem do partnera.
5. Oddziel doświadczenie klientów indywidualnych od raportu NIP/KRS.
6. Skonfiguruj zdarzenia i atrybucję do zatwierdzonego wyniku u partnera. Sprawdź sposób zbierania zgód i minimalizację danych.

### Etap 3 — skalowanie po wynikach
7. Twórz specjalistyczne treści SEO z autorem/recenzentem, źródłami, metodą i własną wartością. Nie generuj seryjnych, powierzchownych stron.
8. Testuj płatne raporty B2B i retencję. Zwiększaj skalę dopiero po potwierdzeniu popytu i marży.

## Analityka i kryteria sukcesu

Zanim zaczniesz eksperymenty, ustal punkt odniesienia. Skonfiguruj właściwe, zgodne z prywatnością pomiary takich etapów jak: wybór potrzeby, rozpoczęcie i ukończenie kalkulatora, otwarcie warunków oferty, kliknięcie do partnera, raport B2B (podgląd i zakup), zatwierdzony lead/sprzedaż. Uzgodnij z partnerem postback lub inny wiarygodny import konwersji, jeśli jest dostępny.

Raportuj co najmniej przychód na sesję, przejścia do partnera na sesję, konwersję po stronie partnera, prowizję za zatwierdzony wynik, udział przeterminowanych ofert, współczynnik ukończenia kalkulatora oraz — dla B2B — płatną konwersję, CAC, marżę brutto i powtórny zakup. Wzrost kliknięć sam w sobie nie jest dowodem wzrostu sprzedaży.

Testuj jedną istotną zmianę na raz. W każdym eksperymencie zapisz hipotezę, wariant, punkt odniesienia, metrykę główną i zabezpieczające metryki jakości/zaufania. Nie obiecuj określonego wzrostu przychodu, dopóki test go nie potwierdzi.

## SEO, bezpieczeństwo i jakość

Pisz z myślą o odbiorcy, nie o mechanicznym nasycaniu strony frazami. Dla każdej ważnej treści wskaż autora lub recenzenta, datę, źródła i sposób aktualizacji. Stosuj opisowe tytuły, nagłówki i linki wewnętrzne. Nie produkuj wielu podobnych stron bez własnej wiedzy.

Przed zmianami formularzy, leadów, analityki, informacji kredytowych i oznaczeń reklamy zleć odpowiedni przegląd prawny/compliance. Zbieraj tylko niezbędne dane, informuj o celu i odbiorcy danych oraz szanuj ustawienia zgód. Nie gromadź danych kredytowych ani identyfikacyjnych w narzędziach analitycznych.

## Kryteria odbioru

Uznaj zadanie za gotowe, gdy:

- strona zachowuje działające funkcje serwisu i poprawnie składa się na desktopie oraz telefonie;
- nawigacja i CTA prowadzą do właściwych, istniejących sekcji lub usług;
- główna ścieżka ma jedno wyraźne CTA, a oferta przedstawia warunki przed kliknięciem partnerskim;
- ceny, premie, wskaźniki i rekomendacje mają źródła i aktualne daty albo są bezpiecznie oznaczone;
- ujawnienie afiliacji i kryteria rankingu są widoczne przed decyzją;
- kalkulator wyraźnie rozróżnia szacunek od oferty banku;
- statystyki, rekomendacje AI, status „LIVE”, powiadomienia oraz liczby sprzedaży nie są wymyślone;
- interakcje działają klawiaturą i na telefonie, a pomiary nie zapisują danych wrażliwych;
- agent raportuje, które wnioski pochodzą z publicznej strony, a które wymagają GA4, Search Console, danych partnerów lub dostępu właściciela.
