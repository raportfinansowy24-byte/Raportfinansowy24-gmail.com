import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Calculator, 
  Home as HomeIcon, 
  Zap, 
  CreditCard, 
  PiggyBank, 
  Building2, 
  ArrowRight, 
  ShieldAlert, 
  Sparkles,
  CheckCircle2,
  ChevronRight,
  Globe,
  Gift,
  Crown
} from 'lucide-react';
import { fetchOffersFromApi } from '../services/apiClient';
import { useViewMode } from '../context/ViewModeContext';
import { AnimatedNumber } from './AnimatedNumber';
import { HomeCommandSearch } from './HomeCommandSearch';
import { CategoryTile } from './CategoryTile';
import { normalizeVoiceText, parseVoiceFinancialQuery } from '../lib/voiceProductSearch';

import { getLastCalculationMeta } from '../lib/userSessionState';
import { useLanguage } from '../context/LanguageContext';

export function Home() {
  const navigate = useNavigate();
  const { isBrowserMode } = useViewMode();
  const { language, tr, locale } = useLanguage();
  const lastCalc = React.useMemo(() => getLastCalculationMeta(), []);

  // Stan sekcji 3: Szybki kalkulator (orientacyjny)
  const [quickAmount, setQuickAmount] = useState<number>(20000);
  const [quickPeriod, setQuickPeriod] = useState<number>(36);

  // Szacunkowa orientacyjna rata (stopa referencyjna ok. 9.5%)
  const estimatedMonthlyRate = (() => {
    const r = 0.095 / 12;
    const n = quickPeriod;
    const p = quickAmount;
    if (r <= 0 || n <= 0) return 0;
    return Math.round((p * r) / (1 - Math.pow(1 + r, -n)));
  })();

  // Stan sekcji 4: Dostępne oferty (maksymalnie 3 wyróżnione)
  const [offers, setOffers] = useState<any[]>([]);
  const [loadingOffers, setLoadingOffers] = useState<boolean>(true);
  const [marketPulse, setMarketPulse] = useState<{ summary?: string; sources?: Array<{ title?: string; uri?: string }> } | null>(null);

  // Stan wyszukiwarki głównej (filtrowanie na żywo + NIP/KRS)
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [hasCompanyMatches, setHasCompanyMatches] = useState<boolean>(false);

  useEffect(() => {
    let isMounted = true;
    async function loadOffers() {
      try {
        setLoadingOffers(true);
        // Pobieramy dostępne oferty dla widoku startowego
        const data = await fetchOffersFromApi({ goal: 'cash' });
        if (isMounted) {
          if (Array.isArray(data) && data.length > 0) {
            // Maksymalnie 3 wyróżnione oferty na Home
            setOffers(data.slice(0, 3));
          } else {
            setOffers([]);
          }
        }
      } catch {
        // Ciche przechwycenie błędu sieci - bez eksponowania szczegółów technicznych
        if (isMounted) {
          setOffers([]);
        }
      } finally {
        if (isMounted) {
          setLoadingOffers(false);
        }
      }
    }

    loadOffers();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;
    async function loadMarketPulse() {
      try {
        const res = await fetch(`/api/market-pulse?lang=${encodeURIComponent(language)}`);
        if (res.ok) {
          const data = await res.json();
          if (isMounted) {
            setMarketPulse(data);
          }
        }
      } catch {
        // Cichy fallback
      }
    }

    loadMarketPulse();
    return () => {
      isMounted = false;
    };
  }, [language]);

  const handleQuickCalcSubmit = () => {
    try {
      // Mapowanie kwoty i okresu na dopasowane kategorie LoanCalculator
      let mappedAmount = 'medium';
      if (quickAmount < 3000) mappedAmount = 'small';
      else if (quickAmount <= 10000) mappedAmount = 'medium';
      else if (quickAmount <= 50000) mappedAmount = 'big';
      else mappedAmount = 'huge';

      let mappedPeriod = 'medium';
      if (quickPeriod <= 12) mappedPeriod = 'short';
      else if (quickPeriod <= 36) mappedPeriod = 'medium';
      else if (quickPeriod <= 96) mappedPeriod = 'long';
      else mappedPeriod = 'verylong';

      const currentQuiz = JSON.parse(localStorage.getItem('quizData') || '{}');
      localStorage.setItem('quizData', JSON.stringify({
        ...currentQuiz,
        amount: mappedAmount,
        period: mappedPeriod,
        rawAmount: quickAmount,
        rawPeriod: quickPeriod,
        fromHomeQuickCalc: true
      }));
    } catch {
      // Ignorujemy błędy localStorage
    }
    navigate('/loan');
  };

  const bentoCategories = React.useMemo(
    () => [
      {
        id: 'loan',
        intentIds: ['loan', 'car'],
        route: '/loan',
        icon: Calculator,
        featured: true,
        title: tr('Kredyt gotówkowy', 'Ratenkredit'),
        description: tr(
          'Symulacja raty, RRSO i porównanie najtańszych ofert banków online.',
          'Ratensimulation, effektiver Jahreszins und Bankenvergleich online.'
        ),
        keywords: 'kredyt gotowkowy pozyczka raty auto samochod rrso kredit ratenkredit darlehen'
      },
      {
        id: 'accounts',
        intentIds: ['accounts'],
        route: '/konta',
        icon: CreditCard,
        featured: false,
        title: tr('Konta i premie', 'Konten & Prämien'),
        description: tr(
          'Darmowe konta osobiste 0 zł z premią gotówkową na start.',
          'Kostenlose Girokonten mit attraktiver Startprämie.'
        ),
        keywords: 'konto konta bankowe osobiste premia bonus revolut mbank pekao pko girokonto pramie'
      },
      {
        id: 'mortgage',
        intentIds: ['mortgage'],
        route: '/mortgage',
        icon: HomeIcon,
        featured: false,
        title: tr('Kredyt hipoteczny', 'Hypothekenkredit'),
        description: tr(
          'Harmonogram spłat, marże banków i kalkulator wkładu własnego.',
          'Tilgungsplan, Bankmargen und Eigenkapitalrechner.'
        ),
        keywords: 'hipoteka hipoteczny mieszkanie dom nieruchomosc refinansowanie hypothek baufinanzierung immobilie'
      },
      {
        id: 'consolidation',
        intentIds: ['consolidation'],
        route: '/loan?goal=debt',
        icon: Zap,
        featured: false,
        title: tr('Konsolidacja długów', 'Umschuldung'),
        description: tr(
          'Połącz obecne raty w jedno niższe zobowiązanie miesięczne.',
          'Bestehende Raten in eine günstigere Monatsrate bündeln.'
        ),
        keywords: 'konsolidacja dlugi raty polacz splata umschuldung schulden'
      },
      {
        id: 'savings',
        intentIds: ['savings'],
        route: '/savings',
        icon: PiggyBank,
        featured: false,
        title: tr('Oszczędzanie i lokaty', 'Sparen & Festgeld'),
        description: tr(
          'Lokaty terminowe, konta oszczędnościowe i budowa kapitału.',
          'Festgeld, Sparkonten und strukturierter Vermögensaufbau.'
        ),
        keywords: 'oszczednosci oszczedzanie lokata lokaty procent inwestycje sparen tagesgeld festgeld'
      },
      {
        id: 'company',
        intentIds: ['company', 'company-account'],
        route: '/firma',
        icon: Building2,
        featured: false,
        title: tr('Analiza firmy (NIP/KRS)', 'Firmenanalyse (NIP/KRS)'),
        description: tr(
          'Błyskawiczny raport kondycji spółki, ryzyka i finansowania B2B.',
          'Schneller Unternehmenscheck zu Bonität, Risiko und B2B-Krediten.'
        ),
        keywords: 'firma analiza firmy nip krs spolka biznes b2b jdg unternehmen firmenanalyse gewerbe'
      },
      {
        id: 'advisor',
        intentIds: ['advisor', 'insurance'],
        route: '/protokol',
        icon: ShieldAlert,
        featured: false,
        title: tr('Doradca Finansowy AI', 'KI-Finanzberater'),
        description: tr(
          'Bezpłatny audyt ukrytych opłat, prowizji i dobór produktów.',
          'Kostenloses Gebühren-Audit und passgenaue Produktauswahl.'
        ),
        keywords: 'doradca ai audyt protokol prowizja ubezpieczenie berater audit provision'
      }
    ],
    [tr]
  );

  const normalizedSearch = normalizeVoiceText(searchQuery);
  const activeSearchIntent = React.useMemo(
    () => (normalizedSearch.length >= 2 ? parseVoiceFinancialQuery(searchQuery, language) : null),
    [normalizedSearch, searchQuery, language]
  );

  return (
    <div className="w-full flex flex-col space-y-8 sm:space-y-12 pb-12 font-sans text-white overflow-x-hidden">
      
      {/* Karta wznawiania ostatnich obliczeń dla powracającego klienta (kompaktowa 1-linijkowa) */}
      {lastCalc && (
        <div className="max-w-6xl mx-auto px-2 sm:px-4 w-full -mb-4 sm:-mb-6 pt-1">
          <button
            type="button"
            onClick={() => navigate(lastCalc.route)}
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#121216] border border-[#DC143C]/35 hover:border-[#DC143C] cursor-pointer transition-all group text-left"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Sparkles size={15} className="text-[#DC143C] shrink-0" />
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#DC143C] shrink-0">
                {tr('Wznów:', 'Fortsetzen:')}
              </span>
              <span className="text-xs font-bold text-white truncate">{lastCalc.title}</span>
              <span className="hidden sm:inline text-xs text-zinc-400 truncate">— {lastCalc.summary}</span>
            </div>
            <ArrowRight size={14} className="text-zinc-400 group-hover:text-[#DC143C] group-hover:translate-x-0.5 transition-all shrink-0 ml-2" />
          </button>
        </div>
      )}

      {/* ========================================================
          SEKCJA 1 — NAGŁÓWEK 1-LINIJKOWY + COMMAND SEARCH + ASYMMETRIC BENTO GRID
          ======================================================== */}
      <section className="max-w-6xl mx-auto w-full px-2 sm:px-4 pt-1 sm:pt-2">
        {/* Krótki 1-linijkowy nagłówek */}
        <div className="flex items-baseline justify-between gap-3 mb-2.5 sm:mb-3">
          <h1 className="text-base sm:text-xl lg:text-2xl font-black tracking-tight text-white font-montserrat">
            {tr('Wybierz kategorię lub wyszukaj produkt', 'Finanzkategorie wählen oder Produkt suchen')}
          </h1>
          <span className="hidden sm:inline text-xs text-zinc-400 font-mono shrink-0">
            {tr('7 modułów • 0 zł opłat', '7 Module • 0 zł Gebühren')}
          </span>
        </div>

        {/* Pasek wyszukiwania (Command Search Bar) */}
        <div className="mb-3.5 sm:mb-5">
          <HomeCommandSearch
            query={searchQuery}
            onQueryChange={setSearchQuery}
            onCompanyMatchesChange={setHasCompanyMatches}
          />
        </div>

        {/* Asymmetric Dark Bento Grid (7 minimalistycznych kafelków dominujących na stronie głównej) */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 lg:gap-5">
          {bentoCategories.map((item) => {
            const hasSearch = normalizedSearch.length >= 2;
            const searchTokens = hasSearch ? normalizedSearch.split(' ').filter((t) => t.length >= 2) : [];
            const searchableText = normalizeVoiceText(`${item.title} ${item.description} ${item.keywords}`);
            const textMatched = hasSearch && searchTokens.some((token) => searchableText.includes(token));
            const intentMatched = Boolean(activeSearchIntent && item.intentIds.includes(activeSearchIntent.id));
            const companyMatched = item.id === 'company' && hasSearch && hasCompanyMatches;
            const isHighlighted = hasSearch && (textMatched || intentMatched || companyMatched);
            const isDimmed = hasSearch && !isHighlighted;

            return (
              <CategoryTile
                key={item.id}
                title={item.title}
                description={item.description}
                icon={item.icon}
                featured={item.featured}
                isHighlighted={isHighlighted}
                isDimmed={isDimmed}
                onClick={() => navigate(item.route)}
              />
            );
          })}
        </div>
      </section>

      {/* ========================================================
          PULS RYNKU — GOOGLE SEARCH GROUNDING (Poniżej kafelków)
          ======================================================== */}
      {marketPulse?.summary && (
        <section className="max-w-5xl mx-auto px-3 sm:px-4 w-full">
          <div className="py-2.5 px-3.5 sm:px-4 rounded-xl bg-[#121216]/90 border border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] shadow-sm backdrop-blur-sm">
            <div className="flex items-center gap-2 min-w-0">
              <span className="p-1 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shrink-0">
                <Globe size={13} />
              </span>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 leading-tight">
                <span className="font-bold text-white text-[10px] uppercase tracking-wider">
                  NBP / WIBOR:
                </span>
                <span className="text-zinc-300 text-[11px] truncate max-w-2xl">
                  {marketPulse.summary}
                </span>
              </div>
            </div>
            {marketPulse.sources && marketPulse.sources.length > 0 && (
              <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center text-[10px] text-zinc-400">
                <span>{tr('Źródło:', 'Quelle:')}</span>
                <a
                  href={marketPulse.sources[0].uri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-zinc-300 hover:text-white underline truncate max-w-[140px] inline-flex items-center gap-1"
                >
                  <span className="truncate">{marketPulse.sources[0].title || 'NBP'}</span>
                  <ArrowRight size={10} />
                </a>
              </div>
            )}
          </div>
        </section>
      )}

      {/* ========================================================
          SEKCJA 3 — SZYBKI KALKULATOR (Natychmiastowa wartość)
          ======================================================== */}
      <section className="max-w-4xl mx-auto w-full px-4">
        <div className="p-5 sm:p-7 rounded-2xl bg-[#18181b] border border-white/10 shadow-lg">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-5 border-b border-white/10">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#DC143C] uppercase tracking-wider mb-1">
                <Calculator size={14} />
                <span>{tr('Kalkulator orientacyjny', 'Orientierungsrechner')}</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                {tr('Chcesz sprawdzić ratę?', 'Möchten Sie die Rate prüfen?')}
              </h2>
              <p className="text-xs sm:text-sm text-zinc-400 mt-0.5">
                {tr('Wpisz kwotę i okres, aby szybko przejść do kalkulatora.', 'Wählen Sie Betrag und Laufzeit für die schnelle Berechnung.')}
              </p>
            </div>

            {/* Szacunek orientacyjny */}
            <div className="bg-black/50 border border-white/10 rounded-xl px-4 py-2.5 text-left sm:text-right shrink-0 w-full sm:w-auto relative overflow-hidden">
              <div className="absolute top-0 right-0 w-24 h-24 bg-[#DC143C]/10 rounded-full blur-xl pointer-events-none" />
              <span className="text-[10px] uppercase tracking-wider text-zinc-400 font-semibold block">
                {tr('Szacunkowa rata', 'Geschätzte Rate')}
              </span>
              <div className="text-2xl sm:text-3xl font-black text-white flex items-baseline sm:justify-end gap-1">
                <span>~</span>
                <AnimatedNumber value={estimatedMonthlyRate} />
                <span className="text-xs text-zinc-400 font-normal">{tr('PLN/mc', 'PLN/Mon.')}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-5">
            {/* Kwota */}
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label htmlFor="quick-amount-slider" className="text-xs font-semibold text-zinc-300">
                  {tr('Kwota', 'Betrag')}
                </label>
                <span className="text-sm font-bold text-white font-mono">
                  <AnimatedNumber value={quickAmount} /> PLN
                </span>
              </div>
              <input
                id="quick-amount-slider"
                type="range"
                min="2000"
                max="150000"
                step="1000"
                value={quickAmount}
                onChange={(e) => setQuickAmount(Number(e.target.value))}
                className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-[#DC143C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC143C] transition-all"
              />
              <div className="flex justify-between text-[10px] text-zinc-500 mt-1 font-mono">
                <span>{tr('2 000 PLN', '2.000 PLN')}</span>
                <span>{tr('150 000 PLN', '150.000 PLN')}</span>
              </div>
            </div>

            {/* Okres */}
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label htmlFor="quick-period-slider" className="text-xs font-semibold text-zinc-300">
                  {tr('Okres', 'Laufzeit')}
                </label>
                <span className="text-sm font-bold text-white font-mono">
                  {quickPeriod} {tr('mies.', 'Mon.')} ({Math.round(quickPeriod / 12 * 10) / 10} {tr('lat', 'Jahre')})
                </span>
              </div>
              <input
                id="quick-period-slider"
                type="range"
                min="6"
                max="120"
                step="6"
                value={quickPeriod}
                onChange={(e) => setQuickPeriod(Number(e.target.value))}
                className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-[#DC143C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC143C] transition-all"
              />
              <div className="flex justify-between text-[10px] text-zinc-500 mt-1 font-mono">
                <span>6 {tr('mies.', 'Mon.')}</span>
                <span>120 {tr('mies.', 'Mon.')}</span>
              </div>
            </div>
          </div>

          {/* Dynamic Interactive Split Bar Visualizer (Kapitał vs Odsetki) */}
          <div className="mt-5 p-3.5 rounded-xl bg-black/40 border border-white/[0.06] space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <div className="flex items-center gap-1.5 text-zinc-300 font-medium">
                <span className="w-2 h-2 rounded-full bg-white inline-block"></span>
                <span>{tr('Kapitał:', 'Kapital:')} <strong className="text-white font-mono">{quickAmount.toLocaleString(locale)} PLN</strong></span>
              </div>
              <div className="flex items-center gap-1.5 text-zinc-400 font-medium">
                <span className="w-2 h-2 rounded-full bg-[#DC143C] inline-block"></span>
                <span>{tr('Szac. koszt odsetek:', 'Gesch. Zinskosten:')} <strong className="text-zinc-200 font-mono">~{Math.max(0, Math.round(quickPeriod * estimatedMonthlyRate - quickAmount)).toLocaleString(locale)} PLN</strong></span>
              </div>
            </div>

            {/* Animated bar track */}
            <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden flex">
              <div 
                className="h-full bg-white/90 rounded-l-full transition-all duration-300 ease-out"
                style={{
                  width: `${Math.min(95, Math.max(15, (quickAmount / (quickPeriod * estimatedMonthlyRate || 1)) * 100))}%`
                }}
              />
              <div 
                className="h-full bg-[#DC143C] rounded-r-full transition-all duration-300 ease-out"
                style={{
                  width: `${Math.max(5, 100 - (quickAmount / (quickPeriod * estimatedMonthlyRate || 1)) * 100)}%`
                }}
              />
            </div>
          </div>

          {/* Dół karty z notatką i CTA */}
          <div className="pt-5 mt-5 border-t border-white/5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4">
            <p className="text-[11px] text-zinc-400 leading-tight">
              {tr(
                'To orientacyjne wyliczenie. Dokładna oferta zależy od wybranego produktu i profilu.',
                'Unverbindliche Modellrechnung. Das genaue Angebot hängt vom gewählten Produkt und Profil ab.'
              )}
            </p>
            <button
              onClick={handleQuickCalcSubmit}
              className="min-h-[44px] w-full sm:w-auto px-6 py-2.5 rounded-xl bg-[#DC143C] hover:bg-[#b01030] text-white font-bold text-xs sm:text-sm transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 shrink-0 active:scale-95 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
            >
              <span>{tr('Oblicz ratę', 'Rate berechnen')}</span>
              <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </section>

      {/* ========================================================
          SEKCJA 4 — OFERTY (Maksymalnie 3 wyróżnione oferty)
          ======================================================== */}
      <section className="max-w-5xl mx-auto w-full px-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-4 gap-2">
          <div>
            <h2 className="text-lg sm:text-xl font-black text-white tracking-tight">
              {tr('Dostępne oferty', 'Verfügbare Angebote')}
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400 mt-0.5">
              {tr('Przegląd przykładowych ofert instytucji finansowych.', 'Überblick über ausgewählte Finanzangebote.')}
            </p>
          </div>
          <button
            onClick={() => navigate('/loan')}
            className="text-xs font-semibold text-[#DC143C] hover:text-white transition-colors flex items-center gap-1 self-start sm:self-auto cursor-pointer focus-visible:ring-1 focus-visible:ring-[#DC143C] outline-none"
          >
            <span>{tr('Wszystkie w kalkulatorze', 'Alle im Rechner')}</span>
            <ArrowRight size={13} />
          </button>
        </div>

        {loadingOffers ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {[1, 2, 3].map((n) => (
              <div key={n} className="p-4 rounded-xl bg-[#18181b] border border-white/10 animate-pulse h-36" />
            ))}
          </div>
        ) : offers.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {offers.map((offer) => (
              <div
                key={offer.id}
                className="p-4 sm:p-5 rounded-xl bg-[#18181b] border border-white/10 hover:border-white/20 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-white/5 text-zinc-300 border border-white/10">
                      {offer.category || tr('Produkt bankowy', 'Bankprodukt')}
                    </span>
                    {offer.comment && (
                      <span className="text-[10px] font-medium text-emerald-400">
                        {offer.comment}
                      </span>
                    )}
                  </div>
                  
                  <h3 className="text-sm sm:text-base font-bold text-white mb-2 line-clamp-1">
                    {offer.name}
                  </h3>

                  {offer.features && Array.isArray(offer.features) && offer.features.length > 0 && (
                    <ul className="space-y-1 mb-3">
                      {offer.features.slice(0, 2).map((f: string, fIdx: number) => (
                        <li key={fIdx} className="text-xs text-zinc-400 flex items-center gap-1.5">
                          <CheckCircle2 size={12} className="text-[#DC143C] shrink-0" />
                          <span className="truncate">{f}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="pt-3 mt-auto border-t border-white/5">
                  <a
                    href={`/api/go?offerId=${encodeURIComponent(offer.id)}&source=home`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] w-full py-2.5 px-4 rounded-xl bg-white/10 hover:bg-[#DC143C] text-white text-xs font-bold transition-all duration-200 flex items-center justify-center gap-1.5 group focus-visible:ring-2 focus-visible:ring-[#DC143C] focus-visible:outline-none"
                  >
                    <span>{tr('Sprawdź ofertę', 'Angebot prüfen')}</span>
                    <ArrowRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-6 sm:p-8 rounded-xl bg-[#18181b] border border-white/10 text-center">
            <p className="text-xs sm:text-sm text-zinc-400 mb-3">
              {tr('Sprawdź dostępne opcje po przejściu do kalkulatora.', 'Prüfen Sie verfügbare Optionen direkt im Rechner.')}
            </p>
            <button
              onClick={() => navigate('/loan')}
              className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#DC143C] hover:bg-[#b01030] text-white font-bold text-xs transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
            >
              {tr('Przejdź do kalkulatora', 'Zum Rechner')}
            </button>
          </div>
        )}
      </section>

      {/* ========================================================
          SEKCJA 5 — PROTOKÓŁ (Subtelna, dodatkowa funkcja)
          ======================================================== */}
      <section className="max-w-4xl mx-auto w-full px-4">
        <div className="p-5 sm:p-6 rounded-2xl bg-[#18181b] border border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-[#DC143C]/10 border border-[#DC143C]/20 flex items-center justify-center text-[#DC143C] shrink-0 mt-0.5">
              <ShieldAlert size={20} />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-white tracking-tight">
                {tr('Masz już kredyty?', 'Haben Sie bereits Kredite?')}
              </h2>
              <p className="text-xs sm:text-sm text-zinc-300 mt-0.5 leading-relaxed">
                {tr('Sprawdź, czy możesz ograniczyć koszt swojego finansowania.', 'Prüfen Sie, ob Sie Ihre Finanzierungskosten senken können.')}
              </p>
            </div>
          </div>

          <button
            onClick={() => navigate('/protokol')}
            className="min-h-[44px] w-full sm:w-auto px-5 py-2.5 rounded-xl bg-white/10 hover:bg-[#DC143C] text-white font-bold text-xs sm:text-sm transition-all duration-200 cursor-pointer flex items-center justify-center gap-1.5 shrink-0 active:scale-95 focus-visible:ring-2 focus-visible:ring-[#DC143C] focus-visible:outline-none"
          >
            <span>{tr('Uruchom audyt', 'Audit starten')}</span>
            <ArrowRight size={14} />
          </button>
        </div>
      </section>

      {/* ========================================================
          SEKCJA VIRAL — PROGRAM POLECEŃ (Zyskaj Raporty Premium)
          ======================================================== */}
      <section className="max-w-4xl mx-auto w-full px-4">
        <div className="relative overflow-hidden p-5 sm:p-6 rounded-2xl bg-gradient-to-br from-[#1c1216] via-[#16161d] to-[#111116] border border-[#DC143C]/30 shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
          <div className="absolute top-0 right-0 w-48 h-48 bg-[#DC143C]/10 rounded-full blur-2xl pointer-events-none" />

          <div className="flex items-start gap-3.5 relative z-10">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#DC143C] to-[#8B0000] flex items-center justify-center text-white shrink-0 shadow-lg shadow-[#DC143C]/30 mt-0.5">
              <Gift size={22} className="animate-bounce" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded bg-amber-400/20 text-amber-300 border border-amber-400/30 flex items-center gap-1">
                  <Crown size={10} /> {tr('Program Poleceń', 'Empfehlungsprogramm')}
                </span>
                <span className="text-xs text-emerald-400 font-semibold">{tr('+2 Raporty za znajomego', '+2 Berichte pro Empfehlung')}</span>
              </div>
              <h2 className="text-base sm:text-lg font-black text-white tracking-tight mt-1">
                {tr('Polecaj i Odbieraj Raporty Premium B2B', 'Empfehlen & B2B-Premium-Berichte sichern')}
              </h2>
              <p className="text-xs text-zinc-300 mt-0.5 leading-relaxed max-w-lg">
                {tr(
                  'Zyskaj nielimitowany dostęp do oficjalnych audytów PDF i wskaźników ryzyka upadłości Altman Z-Score. Każde polecenie daje darmowe raporty dla Ciebie i znajomego.',
                  'Erhalten Sie unbegrenzten Zugang zu offiziellen PDF-Audits und Altman-Z-Score-Insolvenzindikatoren. Jede Empfehlung schenkt Ihnen und Ihrem Kontakt kostenlose Berichte.'
                )}
              </p>
            </div>
          </div>

          <button
            onClick={() => window.dispatchEvent(new CustomEvent('open_referral_modal'))}
            className="min-h-[44px] w-full sm:w-auto px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:opacity-95 text-black font-black text-xs sm:text-sm transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 shrink-0 active:scale-95 shadow-md shadow-amber-500/20 relative z-10"
          >
            <Gift size={15} />
            <span>{tr('Twój kod & bonus', 'Ihr Code & Bonus')}</span>
            <ArrowRight size={14} />
          </button>
        </div>
      </section>

      {/* ========================================================
          SEKCJA 6 — OSOBISTY DORADCA FINANSOWY — WYBIERZ SWÓJ CEL
          ======================================================== */}
      <section className="max-w-4xl mx-auto w-full px-4">
        <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-[#18181f] via-[#121217] to-[#0c0c10] border border-white/10 shadow-xl space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                  <CheckCircle2 size={11} /> {tr('Usługa dla osób prywatnych', 'Service für Privatpersonen')}
                </span>
                <span className="text-xs text-zinc-400">{tr('100% bezpłatnie', '100% kostenlos')}</span>
              </div>
              <h2 className="text-lg sm:text-xl font-black text-white tracking-tight mt-1">
                {tr('W czym możemy Ci dzisiaj pomóc?', 'Wobei dürfen wir Ihnen heute helfen?')}
              </h2>
              <p className="text-xs sm:text-sm text-zinc-300 mt-0.5">
                {tr(
                  'Wybierz obszar, a nasz algorytm przekieruje Cię bezpośrednio do wyliczeń i ofert:',
                  'Wählen Sie einen Bereich, und unser Algorithmus führt Sie direkt zu Berechnungen und Angeboten:'
                )}
              </p>
            </div>
            
            <button
              onClick={() => navigate('/protokol')}
              className="text-xs text-amber-300 hover:text-amber-200 font-bold flex items-center gap-1 self-start sm:self-center transition-colors cursor-pointer"
            >
              <span>{tr('Pełna diagnoza AI portfela', 'Vollständige KI-Portfolioanalyse')}</span>
              <ArrowRight size={13} />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            {/* Opcja 1 */}
            <div 
              onClick={() => navigate('/loan')}
              className="p-4 rounded-2xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/5 hover:border-[#DC143C]/40 transition-all cursor-pointer flex items-center justify-between group"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#DC143C]/10 text-[#DC143C] flex items-center justify-center font-bold shrink-0 group-hover:scale-105 transition-transform">
                  <Zap size={20} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white group-hover:text-[#DC143C] transition-colors">
                    {tr('Potrzebuję gotówki lub pożyczki', 'Ich brauche Bargeld oder einen Kredit')}
                  </h3>
                  <p className="text-[11px] text-zinc-400">
                    {tr('Kalkulator rat, porównanie RRSO i szybka weryfikacja online', 'Ratenrechner, Effektivzins-Vergleich & schnelle Online-Prüfung')}
                  </p>
                </div>
              </div>
              <ChevronRight size={16} className="text-zinc-500 group-hover:text-white group-hover:translate-x-1 transition-all shrink-0 ml-2" />
            </div>

            {/* Opcja 2 */}
            <div 
              onClick={() => navigate('/konta')}
              className="p-4 rounded-2xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/5 hover:border-amber-500/40 transition-all cursor-pointer flex items-center justify-between group"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center font-bold shrink-0 group-hover:scale-105 transition-transform">
                  <Gift size={20} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white group-hover:text-amber-400 transition-colors">
                    {tr('Chcę darmowe konto z premią', 'Kostenloses Konto mit Prämie')}
                  </h3>
                  <p className="text-[11px] text-zinc-400">
                    {tr('Konta 0 zł bez opłat + aktualne premie gotówkowe', '0-zł-Konten ohne Gebühren + aktuelle Geldprämien')}
                  </p>
                </div>
              </div>
              <ChevronRight size={16} className="text-zinc-500 group-hover:text-white group-hover:translate-x-1 transition-all shrink-0 ml-2" />
            </div>

            {/* Opcja 3 */}
            <div 
              onClick={() => navigate('/loan?goal=debt')}
              className="p-4 rounded-2xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/5 hover:border-[#DC143C]/40 transition-all cursor-pointer flex items-center justify-between group"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-400 flex items-center justify-center font-bold shrink-0 group-hover:scale-105 transition-transform">
                  <CreditCard size={20} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white group-hover:text-purple-400 transition-colors">
                    {tr('Chcę zmniejszyć obecne raty', 'Bestehende Raten reduzieren')}
                  </h3>
                  <p className="text-[11px] text-zinc-400">
                    {tr('Konsolidacja: połącz kilka kredytów w 1 tańszy', 'Umschuldung: Mehrere Kredite in 1 günstigeren bündeln')}
                  </p>
                </div>
              </div>
              <ChevronRight size={16} className="text-zinc-500 group-hover:text-white group-hover:translate-x-1 transition-all shrink-0 ml-2" />
            </div>

            {/* Opcja 4 */}
            <div 
              onClick={() => navigate('/savings')}
              className="p-4 rounded-2xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/5 hover:border-emerald-500/40 transition-all cursor-pointer flex items-center justify-between group"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center font-bold shrink-0 group-hover:scale-105 transition-transform">
                  <PiggyBank size={20} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white group-hover:text-emerald-400 transition-colors">
                    {tr('Chcę bezpiecznie pomnożyć oszczędności', 'Ersparnisse sicher vermehren')}
                  </h3>
                  <p className="text-[11px] text-zinc-400">
                    {tr('Lokaty i konta oszczędnościowe z wysokim oprocentowaniem', 'Festgeld und Sparkonten mit attraktiven Zinssätzen')}
                  </p>
                </div>
              </div>
              <ChevronRight size={16} className="text-zinc-500 group-hover:text-white group-hover:translate-x-1 transition-all shrink-0 ml-2" />
            </div>
          </div>
        </div>
      </section>

    </div>
  );
}
