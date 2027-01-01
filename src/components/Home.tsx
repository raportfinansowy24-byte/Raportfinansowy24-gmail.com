import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  Calculator,
  CreditCard,
  ShieldPlus,
  PiggyBank,
  Building2,
  Compass,
  BookOpen,
  ShieldCheck,
  AlertTriangle,
  FileSearch,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  X,
  Mail,
} from 'lucide-react';
import { fetchOffersFromApi, Offer } from '../services/apiClient';
import { HomeCommandSearch } from './HomeCommandSearch';
import { NeedAdvisorWizard } from './NeedAdvisorWizard';
import { OfferComparisonModal } from './OfferComparisonModal';
import { getLastCalculationMeta } from '../lib/userSessionState';
import { useLanguage } from '../context/LanguageContext';
import { trackFunnelEvent } from '../lib/analyticsConsent';
import {
  AFFILIATE_DISCLOSURE,
  EDITORIAL_AUTHOR,
  EDITORIAL_GUIDES,
} from '../data/editorialContent';
import assistantRobotImg from '../assets/images/fintech_assistant_robot_1797741840895.webp';

const SAMPLE_B2B_REPORT = {
  name: 'CD PROJEKT S.A.',
  nip: '734-286-71-48',
  krs: '0000006865',
  city: 'Warszawa',
  source: 'KRS / RDF / Biała Lista MF',
  fieldsPl: [
    'Status czynnego podatnika VAT i weryfikacja numeru NIP',
    'Skład zarządu oraz sposób reprezentacji z rejestru KRS',
    'Dynamika przychodów, zysku netto i marży na podstawie sprawozdań RDF',
    'Podstawowa ocena ryzyk bilansowych i wskaźników płynności',
  ],
  fieldsDe: [
    'USt-Status und NIP-Prüfsumme über die offizielle MF-Whitelist',
    'Geschäftsführung und Vertretungsbefugnis laut KRS',
    'Umsatz-, Gewinn- und Margenentwicklung aus RDF-Jahresabschlüssen',
    'Basisübersicht zu Bilanzrisiken und Liquiditätskennzahlen',
  ],
};

export function Home() {
  const navigate = useNavigate();
  const { language, tr, locale } = useLanguage();
  const lastCalc = useMemo(() => getLastCalculationMeta(), []);
  const [dismissedLastCalc, setDismissedLastCalc] = useState(false);

  // Command search state
  const [searchQuery, setSearchQuery] = useState('');

  // Quick estimate calculator state (orientation estimate only)
  const [quickAmount, setQuickAmount] = useState<number>(25000);
  const [quickPeriod, setQuickPeriod] = useState<number>(36);
  const [hasInteractedCalc, setHasInteractedCalc] = useState(false);

  // Guided wizard & 2-step offer modal state
  const [wizardOpen, setWizardOpen] = useState(false);
  const [wizardBanner, setWizardBanner] = useState<string | null>(null);
  const [selectedOffer, setSelectedOffer] = useState<Offer | null>(null);

  // Offer comparison list
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loadingOffers, setLoadingOffers] = useState(true);
  const [offerTab, setOfferTab] = useState<'cash' | 'account'>('cash');

  // B2B sample report preview & package interest feedback
  const [showSampleReport, setShowSampleReport] = useState(false);
  const [selectedPackageMsg, setSelectedPackageMsg] = useState<string | null>(null);

  // Hero visual error fallback
  const [imgFailed, setImgFailed] = useState(false);

  // Quick orientation calculation (9.5% nominal reference rate for illustration only)
  const referenceAnnualRate = 0.095;
  const quickEstimate = useMemo(() => {
    const r = referenceAnnualRate / 12;
    const n = quickPeriod;
    const p = quickAmount;
    if (r <= 0 || n <= 0) return { monthly: 0, total: 0, cost: 0 };
    const monthly = Math.round((p * r) / (1 - Math.pow(1 + r, -n)));
    const total = monthly * n;
    return { monthly, total, cost: Math.max(0, total - p) };
  }, [quickAmount, quickPeriod]);

  useEffect(() => {
    let isMounted = true;
    async function loadOffers() {
      try {
        setLoadingOffers(true);
        const data = await fetchOffersFromApi({ goal: offerTab });
        if (!isMounted) return;
        setOffers(Array.isArray(data) ? data.slice(0, 4) : []);
      } catch {
        if (isMounted) setOffers([]);
      } finally {
        if (isMounted) setLoadingOffers(false);
      }
    }
    loadOffers();
    return () => {
      isMounted = false;
    };
  }, [offerTab]);

  const handleCalcChange = (type: 'amount' | 'period', value: number) => {
    if (!hasInteractedCalc) {
      setHasInteractedCalc(true);
      trackFunnelEvent('calc_started', { category: 'home_quick_calc' });
    }
    if (type === 'amount') setQuickAmount(value);
    else setQuickPeriod(value);
  };

  const handleQuickCalcSubmit = () => {
    trackFunnelEvent('calc_completed', {
      category: 'home_quick_calc',
      route: '/loan',
    });

    try {
      let mappedAmount = 'medium';
      if (quickAmount < 3000) mappedAmount = 'small';
      else if (quickAmount <= 10000) mappedAmount = 'medium';
      else if (quickAmount <= 50000) mappedAmount = 'big';
      else mappedAmount = 'huge';

      let mappedPeriod = 'medium';
      if (quickPeriod <= 12) mappedPeriod = 'short';
      else if (quickPeriod <= 36) mappedPeriod = 'medium';
      else if (quickPeriod <= 60) mappedPeriod = 'long';
      else mappedPeriod = 'verylong';

      const prevRaw = localStorage.getItem('quizData');
      const prev = prevRaw ? JSON.parse(prevRaw) : {};
      localStorage.setItem(
        'quizData',
        JSON.stringify({
          ...prev,
          goal: 'cash',
          amount: mappedAmount,
          period: mappedPeriod,
          rawAmount: quickAmount,
          rawPeriod: quickPeriod,
          fromHomeQuickCalc: true,
        })
      );
    } catch {
      // ignore storage errors
    }

    navigate(`/loan?amount=${quickAmount}&period=${quickPeriod}`);
  };

  const consumerPaths = [
    {
      id: 'borrow',
      title: tr('Szukam finansowania', 'Ich suche eine Finanzierung'),
      description: tr(
        'Oblicz orientacyjną ratę i porównaj całkowity koszt kredytu przed złożeniem wniosku.',
        'Berechnen Sie die geschätzte Rate und vergleichen Sie die Gesamtkosten vor dem Antrag.'
      ),
      route: '/loan',
      icon: Calculator,
    },
    {
      id: 'account',
      title: tr('Chcę konto z premią', 'Ich suche ein Konto mit Prämie'),
      description: tr(
        'Sprawdź opłaty za prowadzenie i kartę oraz czy premia jest gotówkowa czy warunkowa.',
        'Prüfen Sie Kontogebühren sowie direkte Prämien versus bedingtes Cashback.'
      ),
      route: '/konta',
      icon: CreditCard,
    },
    {
      id: 'reduce',
      title: tr('Chcę obniżyć raty', 'Ich möchte Raten senken'),
      description: tr(
        'Porównaj scenariusze konsolidacji i zobacz, jak wydłużenie okresu wpływa na sumę odsetek.',
        'Vergleichen Sie Umschuldungsszenarien und die Auswirkung der Laufzeit auf Gesamtzinsen.'
      ),
      route: '/loan?goal=debt',
      icon: ShieldPlus,
    },
    {
      id: 'save',
      title: tr('Szukam miejsca dla oszczędności', 'Ich möchte sicher sparen'),
      description: tr(
        'Policz cel oszczędnościowy i sprawdź wpływ regularnych wpłat oraz oprocentowania.',
        'Planen Sie Ihr Sparziel mit regelmäßigen Einzahlungen und Zinsszenarien.'
      ),
      route: '/savings',
      icon: PiggyBank,
    },
  ];

  const b2bPackages = [
    {
      id: 'single',
      name: tr('Pojedynczy raport', 'Einzelbericht'),
      scope: tr(
        'Szybka weryfikacja NIP/KRS, Białej Listy MF i podstawowych wskaźników RDF.',
        'Schnelle NIP/KRS-Prüfung, MF-Whitelist und Basis-Kennzahlen aus RDF.'
      ),
      note: tr('Pakiet testowy — walidacja zapotrzebowania', 'Testpaket – Bedarfsprüfung'),
    },
    {
      id: 'pack',
      name: tr('Pakiet weryfikacyjny', 'Prüfpaket'),
      scope: tr(
        'Zestawienie kilku kontrahentów przed podpisaniem umowy lub udzieleniem terminu płatności.',
        'Vergleich mehrerer Geschäftspartner vor Vertragsabschluss oder Zahlungsziel.'
      ),
      note: tr('Pakiet testowy — bez automatycznej opłaty', 'Testpaket – ohne Sofortabbuchung'),
    },
    {
      id: 'monitor',
      name: tr('Monitoring zmian', 'Änderungs-Monitoring'),
      scope: tr(
        'Powiadomienia o zmianach w rejestrach publicznych dla kluczowych partnerów biznesowych.',
        'Hinweise bei Änderungen in öffentlichen Registern für wichtige Partner.'
      ),
      note: tr('Wersja pilotażowa — zapytaj o dostęp', 'Pilotversion – Zugang anfragen'),
    },
  ];

  return (
    <div className="w-full space-y-12 sm:space-y-16 py-2 sm:py-4 text-[#F1F5FF]">
      {/* Optional, dismissible returning-user bar (NEVER forces auto-redirect) */}
      {lastCalc && lastCalc.route && !dismissedLastCalc && (
        <div className="rf-panel px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <RotateCcw size={15} className="text-[#22D3EE] shrink-0" />
            <p className="text-[#C7D4EE] truncate">
              {tr('Ostatnio sprawdzałeś:', 'Zuletzt angesehen:')}{' '}
              <strong className="text-white">{lastCalc.title}</strong>{' '}
              <span className="text-[#94A8CC]">({lastCalc.summary})</span>
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
            <button
              type="button"
              onClick={() => navigate(lastCalc.route)}
              className="px-3 py-1.5 rounded-lg bg-[#22D3EE]/15 hover:bg-[#22D3EE]/25 border border-[#22D3EE]/35 text-[#22D3EE] font-semibold cursor-pointer transition-colors"
            >
              {tr('Wróć do obliczeń', 'Zurück zur Berechnung')}
            </button>
            <button
              type="button"
              onClick={() => setDismissedLastCalc(true)}
              aria-label={tr('Ukryj przypomnienie', 'Hinweis ausblenden')}
              className="p-1.5 rounded-lg text-[#94A8CC] hover:text-white hover:bg-white/[0.06] cursor-pointer"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      {/* ============================================================
          1. HERO — Single dominant neon-green CTA + 3D assistant
          ============================================================ */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center pt-2 sm:pt-4">
        <div className="lg:col-span-7 space-y-5">
          <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-[1.1] [text-wrap:balance]">
            {tr(
              'Oblicz ratę i porównaj całkowity koszt przed wnioskiem',
              'Rate berechnen und Gesamtkosten vor dem Antrag vergleichen'
            )}
          </h1>

          <p className="text-base sm:text-lg text-[#A8B8D8] leading-relaxed max-w-2xl">
            {tr(
              'Bezpłatne kalkulatory kredytów, hipoteki i oszczędności oraz przejrzyste porównanie warunków — bez ukrytych obietnic i z jawnym oznaczeniem współpracy afiliacyjnej.',
              'Kostenlose Rechner für Kredite, Hypotheken und Sparen mit transparentem Konditionsvergleich und klarer Offenlegung von Partnerlinks.'
            )}
          </p>

          <ul className="space-y-2 text-sm text-[#C7D4EE]">
            <li className="flex items-start gap-2.5">
              <Check size={16} className="text-[#39FF88] shrink-0 mt-0.5" />
              <span>
                {tr(
                  'Najpierw widzisz RRSO, opłaty i warunki — dopiero potem przechodzisz do banku',
                  'Zuerst sehen Sie Effektivzins, Gebühren und Bedingungen – dann geht es zur Bank'
                )}
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <Check size={16} className="text-[#39FF88] shrink-0 mt-0.5" />
              <span>
                {tr(
                  'Obliczenia nie wymagają logowania ani podawania danych kontaktowych',
                  'Berechnungen funktionieren ohne Registrierung oder Angabe von Kontaktdaten'
                )}
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <Check size={16} className="text-[#39FF88] shrink-0 mt-0.5" />
              <span>
                {tr(
                  'Osobna strefa B2B do weryfikacji firm po NIP i KRS',
                  'Separater B2B-Bereich zur Unternehmensprüfung per NIP und KRS'
                )}
              </span>
            </li>
          </ul>

          <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/loan')}
              className="rf-btn-primary min-h-[48px] px-6 py-3 rounded-xl text-sm sm:text-base inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>
                {tr(
                  'Oblicz ratę i porównaj całkowity koszt',
                  'Rate & Gesamtkosten berechnen'
                )}
              </span>
              <ArrowRight size={17} />
            </button>

            <button
              type="button"
              onClick={() => navigate('/konta')}
              className="min-h-[48px] px-5 py-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.12] text-sm font-semibold text-[#C7D4EE] hover:text-white inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <span>{tr('Szukam konta z premią', 'Konto mit Prämie suchen')}</span>
            </button>
          </div>

          <p className="text-[11px] text-[#94A8CC] leading-relaxed max-w-xl">
            {tr(
              'Ujawnienie: serwis może otrzymywać wynagrodzenie afiliacyjne od partnerów za przejścia lub wnioski. Nie podwyższa to kosztów użytkownika. ',
              'Hinweis: Das Portal kann Partnerprovisionen erhalten. Für Sie entstehen keine Mehrkosten. '
            )}
            <button
              type="button"
              onClick={() => navigate('/metodologia')}
              className="text-[#22D3EE] hover:text-white underline cursor-pointer font-medium"
            >
              {tr('Zobacz metodykę', 'Methodik ansehen')}
            </button>
          </p>
        </div>

        {/* Hero 3D assistant illustration */}
        <div className="lg:col-span-5 flex items-center justify-center">
          <div className="relative w-full max-w-[340px] sm:max-w-[380px] aspect-square flex items-center justify-center">
            <div
              aria-hidden="true"
              className="absolute inset-6 rounded-full bg-[radial-gradient(circle,rgba(34,211,238,0.18)_0%,rgba(57,255,136,0.08)_45%,transparent_72%)] blur-xl"
            />
            {!imgFailed ? (
              <img
                src={assistantRobotImg}
                alt={tr(
                  'Ilustracja 3D asystenta finansowego RaportFinansowy24',
                  '3D-Illustration des Finanzassistenten von RaportFinansowy24'
                )}
                referrerPolicy="no-referrer"
                width={380}
                height={380}
                loading="lazy"
                decoding="async"
                onError={() => setImgFailed(true)}
                className="relative z-10 w-full h-full object-contain rounded-3xl [mask-image:radial-gradient(circle,black_62%,transparent_98%)]"
              />
            ) : (
              <div className="relative z-10 w-64 h-64 rounded-full bg-[#0E1B36] border border-[#22D3EE]/30 flex flex-col items-center justify-center gap-3 text-center p-6">
                <Calculator size={40} className="text-[#22D3EE]" />
                <p className="text-sm font-bold text-white">RaportFinansowy24</p>
                <p className="text-xs text-[#94A8CC]">
                  {tr('Porównuj koszty i parametry', 'Kosten & Parameter vergleichen')}
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ============================================================
          2. COMMAND SEARCH BAR (Products + Voice + KRS/NIP)
          ============================================================ */}
      <section className="space-y-2.5 max-w-4xl">
        <p className="text-xs font-semibold text-[#94A8CC]">
          {tr(
            'Wyszukaj produkt finansowy lub firmę po nazwie, NIP albo KRS:',
            'Finanzprodukt oder Unternehmen nach Name, NIP oder KRS suchen:'
          )}
        </p>
        <HomeCommandSearch query={searchQuery} onQueryChange={setSearchQuery} />
      </section>

      {/* ============================================================
          3. NEED-BASED CONSUMER PATHS + GUIDED WIZARD
          ============================================================ */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              {tr('Wybierz cel — bez szukania po żargonie', 'Wählen Sie Ihr Ziel')}
            </h2>
            <p className="text-sm text-[#A8B8D8]">
              {tr(
                'Cztery najczęstsze ścieżki dla klientów indywidualnych. Jeśli nie jesteś pewien, użyj krótkiego kreatora.',
                'Vier häufige Pfade für Privatkunden. Unsicher? Starten Sie den kurzen Auswahl-Assistenten.'
              )}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setWizardOpen(true)}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#22D3EE]/12 hover:bg-[#22D3EE]/20 border border-[#22D3EE]/35 text-[#22D3EE] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
          >
            <Compass size={16} />
            <span>{tr('Pomóż mi wybrać', 'Auswahlhilfe starten')}</span>
          </button>
        </div>

        {wizardBanner && (
          <div className="p-3.5 rounded-xl bg-[#39FF88]/10 border border-[#39FF88]/30 text-xs text-[#E4FFE9] flex items-center justify-between gap-3">
            <span>{wizardBanner}</span>
            <button
              type="button"
              onClick={() => setWizardBanner(null)}
              className="text-[#94A8CC] hover:text-white cursor-pointer"
              aria-label={tr('Zamknij', 'Schließen')}
            >
              <X size={14} />
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {consumerPaths.map((path) => {
            const Icon = path.icon;
            return (
              <button
                key={path.id}
                type="button"
                onClick={() => {
                  trackFunnelEvent('need_selected', { category: path.id, route: path.route });
                  navigate(path.route);
                }}
                className="rf-panel rf-panel-interactive p-5 text-left flex flex-col justify-between gap-4 min-h-[176px] cursor-pointer"
              >
                <div className="space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-[#22D3EE]/12 border border-[#22D3EE]/25 flex items-center justify-center text-[#22D3EE]">
                    <Icon size={20} />
                  </div>
                  <h3 className="font-display text-base font-bold text-white leading-snug">
                    {path.title}
                  </h3>
                  <p className="text-xs sm:text-[13px] text-[#A8B8D8] leading-relaxed">
                    {path.description}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#39FF88]">
                  <span>{tr('Przejdź', 'Öffnen')}</span>
                  <ArrowRight size={13} />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* ============================================================
          4. QUICK ESTIMATE CALCULATOR (Explicitly orientation-only)
          ============================================================ */}
      <section className="rf-panel p-6 sm:p-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
          <div className="space-y-1">
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white">
              {tr('Szybki szacunek raty', 'Schnelle Ratenschätzung')}
            </h2>
            <p className="text-xs sm:text-sm text-[#A8B8D8]">
              {tr(
                'Szacunek orientacyjny (nie jest ofertą banku) przy przykładowym oprocentowaniu nominalnym 9,5% w skali roku.',
                'Orientierende Schätzung (kein Bankangebot) bei einem beispielhaften Nominalzins von 9,5 % p.a.'
              )}
            </p>
          </div>
          <span className="text-[11px] font-mono text-[#94A8CC] shrink-0">
            {tr('Symulacja bez prowizji i ubezpieczenia', 'Ohne Provision & Versicherung')}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs sm:text-sm">
                <label htmlFor="quick-amount" className="font-semibold text-[#C7D4EE]">
                  {tr('Kwota finansowania', 'Kreditbetrag')}
                </label>
                <span className="font-mono font-bold text-white tabular-nums">
                  {quickAmount.toLocaleString(locale)} zł
                </span>
              </div>
              <input
                id="quick-amount"
                type="range"
                min={2000}
                max={150000}
                step={1000}
                value={quickAmount}
                onChange={(e) => handleCalcChange('amount', Number(e.target.value))}
                className="w-full"
              />
              <div className="flex justify-between text-[10px] font-mono text-[#6E84AE]">
                <span>2 000 zł</span>
                <span>150 000 zł</span>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs sm:text-sm">
                <label htmlFor="quick-period" className="font-semibold text-[#C7D4EE]">
                  {tr('Okres spłaty', 'Laufzeit')}
                </label>
                <span className="font-mono font-bold text-white tabular-nums">
                  {quickPeriod} {tr('mies.', 'Mon.')}
                </span>
              </div>
              <input
                id="quick-period"
                type="range"
                min={6}
                max={120}
                step={6}
                value={quickPeriod}
                onChange={(e) => handleCalcChange('period', Number(e.target.value))}
                className="w-full"
              />
              <div className="flex justify-between text-[10px] font-mono text-[#6E84AE]">
                <span>6 {tr('mies.', 'Mon.')}</span>
                <span>120 {tr('mies.', 'Mon.')}</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 p-5 rounded-2xl bg-[#060D1F]/80 border border-white/[0.08] space-y-4">
            <div>
              <p className="text-[11px] uppercase tracking-wider font-semibold text-[#94A8CC]">
                {tr('Orientacyjna rata miesięczna', 'Geschätzte Monatsrate')}
              </p>
              <p className="font-display text-3xl sm:text-4xl font-extrabold text-[#39FF88] tabular-nums mt-1">
                {quickEstimate.monthly.toLocaleString(locale)}{' '}
                <span className="text-base font-semibold text-[#C7D4EE]">zł / {tr('mc', 'Mon.')}</span>
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-3 border-t border-white/[0.08] text-xs">
              <div>
                <p className="text-[#94A8CC]">{tr('Szac. koszt odsetek', 'Gesch. Zinskosten')}</p>
                <p className="font-mono font-bold text-white tabular-nums mt-0.5">
                  {quickEstimate.cost.toLocaleString(locale)} zł
                </p>
              </div>
              <div>
                <p className="text-[#94A8CC]">{tr('Łącznie do spłaty', 'Gesamtrückzahlung')}</p>
                <p className="font-mono font-bold text-white tabular-nums mt-0.5">
                  {quickEstimate.total.toLocaleString(locale)} zł
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleQuickCalcSubmit}
              className="rf-btn-primary w-full min-h-[46px] px-4 py-2.5 rounded-xl text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>
                {tr('Porównaj oferty dla tej kwoty', 'Angebote für diesen Betrag')}
              </span>
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </section>

      {/* ============================================================
          5. TWO-STEP OFFER COMPARISON (Terms before partner click)
          ============================================================ */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              {tr('Porównanie wybranych ofert', 'Ausgewählte Angebote im Vergleich')}
            </h2>
            <p className="text-sm text-[#A8B8D8]">
              {tr(
                'Kliknij „Zobacz warunki i pełne koszty”, aby sprawdzić źródło danych i ujawnienie afiliacyjne przed przejściem do banku.',
                'Öffnen Sie zuerst Bedingungen & Kosten, bevor Sie zum Partner weitergehen.'
              )}
            </p>
          </div>

          <div
            role="tablist"
            aria-label={tr('Kategoria ofert', 'Angebotskategorie')}
            className="inline-flex p-1 rounded-xl bg-[#0B1733] border border-white/[0.1] self-start sm:self-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={offerTab === 'cash'}
              onClick={() => setOfferTab('cash')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                offerTab === 'cash'
                  ? 'bg-[#22D3EE]/20 text-[#22D3EE]'
                  : 'text-[#94A8CC] hover:text-white'
              }`}
            >
              {tr('Finansowanie', 'Finanzierung')}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={offerTab === 'account'}
              onClick={() => setOfferTab('account')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                offerTab === 'account'
                  ? 'bg-[#22D3EE]/20 text-[#22D3EE]'
                  : 'text-[#94A8CC] hover:text-white'
              }`}
            >
              {tr('Konta bankowe', 'Bankkonten')}
            </button>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-[#0B1733] border border-white/[0.08] flex items-start gap-2.5 text-xs text-[#A8B8D8]">
          <AlertTriangle size={15} className="text-amber-300 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            {tr(AFFILIATE_DISCLOSURE.shortPl, AFFILIATE_DISCLOSURE.shortDe)}{' '}
            <button
              type="button"
              onClick={() => navigate('/metodologia')}
              className="text-[#22D3EE] hover:text-white underline cursor-pointer"
            >
              {tr('Kryteria sortowania', 'Sortierkriterien')}
            </button>
          </p>
        </div>

        {loadingOffers ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2].map((n) => (
              <div
                key={n}
                className="rf-panel p-6 h-44 animate-pulse bg-[#0E1B36]/60"
              />
            ))}
          </div>
        ) : offers.length === 0 ? (
          <div className="rf-panel p-6 text-sm text-[#A8B8D8]">
            {tr(
              'Brak ofert do wyświetlenia dla wybranej kategorii. Przejdź do kalkulatora lub podstrony ofert.',
              'Keine Angebote für diese Kategorie gefunden. Nutzen Sie den Rechner oder die Angebotsseite.'
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {offers.map((offer) => {
              const needsCheck =
                offer.verificationStatus !== 'verified' || !offer.lastCheckedDate;
              return (
                <div
                  key={offer.id}
                  className="rf-panel p-5 sm:p-6 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold text-[#22D3EE] uppercase tracking-wider">
                          {offer.category}
                        </p>
                        <h3 className="font-display text-lg font-bold text-white leading-snug mt-0.5">
                          {offer.name}
                        </h3>
                      </div>
                      <span
                        className={`text-[10px] font-semibold px-2 py-1 rounded-md shrink-0 ${
                          needsCheck
                            ? 'bg-amber-500/15 text-amber-200 border border-amber-400/25'
                            : 'bg-[#39FF88]/10 text-[#39FF88] border border-[#39FF88]/25'
                        }`}
                      >
                        {needsCheck
                          ? tr('Wymaga weryfikacji', 'Prüfung erforderlich')
                          : offer.lastCheckedDate}
                      </span>
                    </div>

                    {offer.bonusBreakdown && (
                      <p className="text-xs text-[#C7D4EE] leading-relaxed">
                        {offer.bonusBreakdown}
                      </p>
                    )}

                    {offer.keyFees && (
                      <p className="text-xs text-[#A8B8D8]">
                        <strong className="text-[#C7D4EE]">
                          {tr('Opłaty:', 'Gebühren:')}
                        </strong>{' '}
                        {offer.keyFees}
                      </p>
                    )}

                    {!offer.keyFees && offer.comment && (
                      <p className="text-xs text-[#A8B8D8] leading-relaxed">
                        {offer.comment}
                      </p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-white/[0.07] flex flex-wrap items-center justify-between gap-3">
                    <span className="text-[11px] text-[#94A8CC]">
                      {offer.sourceLabel || tr('Katalog redakcyjny', 'Redaktionskatalog')}
                    </span>

                    <button
                      type="button"
                      onClick={() => {
                        trackFunnelEvent('offer_terms_opened', {
                          offerId: offer.id,
                          category: 'home_comparison',
                        });
                        setSelectedOffer(offer);
                      }}
                      className="min-h-[40px] px-4 py-2 rounded-xl bg-[#22D3EE]/15 hover:bg-[#22D3EE] text-[#22D3EE] hover:text-[#04130A] border border-[#22D3EE]/35 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <span>
                        {tr('Zobacz warunki i pełne koszty', 'Bedingungen & Kosten')}
                      </span>
                      <ArrowRight size={13} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* ============================================================
          6. SEPARATED B2B SECTION (Sample preview + package test)
          ============================================================ */}
      <section className="rounded-2xl bg-[#09152E] border border-[#22D3EE]/30 p-6 sm:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#22D3EE]">
              <Building2 size={15} />
              <span>{tr('Strefa dla firm (B2B)', 'Bereich für Unternehmen (B2B)')}</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              {tr(
                'Sprawdź kontrahenta po NIP i KRS przed podpisaniem umowy',
                'Geschäftspartner per NIP und KRS vor Vertragsabschluss prüfen'
              )}
            </h2>
            <p className="text-sm text-[#A8B8D8] leading-relaxed">
              {tr(
                'Osobny moduł oparty na publicznych rejestrach (KRS, RDF, Biała Lista VAT MF). Zobacz najpierw strukturę przykładowego raportu.',
                'Separates Modul auf Basis öffentlicher Register (KRS, RDF, MF-Whitelist). Sehen Sie zuerst einen Beispielbericht.'
              )}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                const next = !showSampleReport;
                setShowSampleReport(next);
                if (next) trackFunnelEvent('b2b_sample_viewed', { category: 'b2b_sample' });
              }}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#22D3EE]/12 hover:bg-[#22D3EE]/20 border border-[#22D3EE]/40 text-xs sm:text-sm font-bold text-white inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <FileSearch size={16} className="text-[#22D3EE]" />
              <span>
                {tr('Zobacz przykładowy raport firmy', 'Beispielbericht ansehen')}
              </span>
              {showSampleReport ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
            </button>

            <button
              type="button"
              onClick={() => navigate('/firma')}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-white text-[#060D1F] hover:bg-[#E2ECFF] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <span>{tr('Zamów raport', 'Bericht anfordern')}</span>
              <ArrowRight size={15} />
            </button>
          </div>
        </div>

        {/* Toggleable sample report preview */}
        {showSampleReport && (
          <div className="p-5 rounded-xl bg-[#060D1F]/90 border border-white/[0.1] space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#22D3EE]">
                  {tr('Podgląd zakresu przykładowego raportu', 'Vorschau des Berichtsumfangs')}
                </p>
                <h3 className="font-display text-lg font-bold text-white mt-0.5">
                  {SAMPLE_B2B_REPORT.name}
                </h3>
                <p className="text-xs font-mono text-[#94A8CC] mt-0.5">
                  NIP: {SAMPLE_B2B_REPORT.nip} • KRS: {SAMPLE_B2B_REPORT.krs} •{' '}
                  {SAMPLE_B2B_REPORT.city}
                </p>
              </div>
              <span className="text-[11px] font-mono text-[#94A8CC]">
                {SAMPLE_B2B_REPORT.source}
              </span>
            </div>

            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-[#C7D4EE]">
              {(language === 'de'
                ? SAMPLE_B2B_REPORT.fieldsDe
                : SAMPLE_B2B_REPORT.fieldsPl
              ).map((field) => (
                <li key={field} className="flex items-start gap-2">
                  <Check size={14} className="text-[#39FF88] shrink-0 mt-0.5" />
                  <span>{field}</span>
                </li>
              ))}
            </ul>

            <div className="pt-2 border-t border-white/[0.07] flex flex-wrap items-center justify-between gap-3 text-xs">
              <span className="text-[#94A8CC]">
                {tr(
                  'Dane publiczne są punktem startowym i nie zastępują audytu prawnego.',
                  'Öffentliche Daten ersetzen keine rechtliche Einzelprüfung.'
                )}
              </span>
              <button
                type="button"
                onClick={() => navigate(`/firma?krs=${SAMPLE_B2B_REPORT.krs}`)}
                className="text-[#22D3EE] hover:text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <span>{tr('Otwórz pełną kartę w module KRS', 'Im KRS-Modul öffnen')}</span>
                <ArrowRight size={13} />
              </button>
            </div>
          </div>
        )}

        {/* Demand-validation packages (no fake prices or revenue guarantees) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {b2bPackages.map((pkg) => (
            <div
              key={pkg.id}
              className="p-4 rounded-xl bg-[#060D1F]/60 border border-white/[0.08] flex flex-col justify-between gap-3"
            >
              <div className="space-y-1.5">
                <h3 className="font-display text-sm font-bold text-white">{pkg.name}</h3>
                <p className="text-xs text-[#A8B8D8] leading-relaxed">{pkg.scope}</p>
              </div>
              <div className="space-y-2 pt-2 border-t border-white/[0.06]">
                <p className="text-[10px] text-[#94A8CC]">{pkg.note}</p>
                <button
                  type="button"
                  onClick={() => {
                    trackFunnelEvent('b2b_package_interest', { packageId: pkg.id });
                    setSelectedPackageMsg(
                      tr(
                        `Zainteresowanie pakietem „${pkg.name}” — przejdź do modułu /firma lub napisz na ${EDITORIAL_AUTHOR.email}.`,
                        `Interesse an „${pkg.name}“ – nutzen Sie das Modul /firma oder schreiben Sie an ${EDITORIAL_AUTHOR.email}.`
                      )
                    );
                  }}
                  className="text-xs font-semibold text-[#22D3EE] hover:text-white inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>{tr('Zgłoś zainteresowanie', 'Interesse vormerken')}</span>
                  <ArrowRight size={12} />
                </button>
              </div>
            </div>
          ))}
        </div>

        {selectedPackageMsg && (
          <div className="p-3 rounded-xl bg-[#22D3EE]/10 border border-[#22D3EE]/30 text-xs text-white flex items-center justify-between gap-3">
            <span>{selectedPackageMsg}</span>
            <button
              type="button"
              onClick={() => navigate('/firma')}
              className="shrink-0 font-bold text-[#39FF88] hover:underline cursor-pointer"
            >
              {tr('Otwórz /firma →', '/firma öffnen →')}
            </button>
          </div>
        )}
      </section>

      {/* ============================================================
          7. EDITORIAL TRUST, METHODOLOGY & SEO GUIDES STRIP
          ============================================================ */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-2xl font-extrabold text-white tracking-tight flex items-center gap-2">
              <BookOpen size={20} className="text-[#22D3EE]" />
              <span>{tr('Poradniki i metodyka', 'Ratgeber & Methodik')}</span>
            </h2>
            <p className="text-sm text-[#A8B8D8]">
              {tr(
                'Materiały redakcyjne podpisane przez Zespół RaportFinansowy24.',
                'Redaktionelle Leitfäden von Team RaportFinansowy24.'
              )}
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-semibold">
            <button
              type="button"
              onClick={() => navigate('/metodologia')}
              className="inline-flex items-center gap-1 text-[#C7D4EE] hover:text-white cursor-pointer"
            >
              <ShieldCheck size={14} className="text-[#39FF88]" />
              <span>{tr('Metodyka', 'Methodik')}</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/poradniki')}
              className="inline-flex items-center gap-1 text-[#22D3EE] hover:text-white cursor-pointer"
            >
              <span>{tr('Wszystkie poradniki', 'Alle Ratgeber')}</span>
              <ArrowRight size={13} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {EDITORIAL_GUIDES.map((guide) => (
            <button
              key={guide.slug}
              type="button"
              onClick={() => navigate(`/poradniki/${guide.slug}`)}
              className="rf-panel rf-panel-interactive p-5 text-left flex flex-col justify-between gap-3 cursor-pointer"
            >
              <div className="space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#22D3EE]">
                  {tr(guide.categoryPl, guide.categoryDe)}
                </p>
                <h3 className="font-display text-sm font-bold text-white leading-snug">
                  {tr(guide.titlePl, guide.titleDe)}
                </h3>
              </div>
              <span className="text-xs font-semibold text-[#94A8CC] inline-flex items-center gap-1">
                <span>{tr(guide.readTimePl, guide.readTimeDe)}</span>
                <ArrowRight size={12} className="text-[#22D3EE]" />
              </span>
            </button>
          ))}
        </div>

        <div className="pt-2 flex flex-wrap items-center justify-between gap-3 text-xs text-[#94A8CC]">
          <span>
            {tr('Redakcja i korekty:', 'Redaktion:')}{' '}
            <strong className="text-[#C7D4EE]">{EDITORIAL_AUTHOR.name}</strong>
          </span>
          <a
            href={`mailto:${EDITORIAL_AUTHOR.email}`}
            className="inline-flex items-center gap-1.5 text-[#22D3EE] hover:text-white transition-colors"
          >
            <Mail size={13} />
            <span>{EDITORIAL_AUTHOR.email}</span>
          </a>
        </div>
      </section>

      {/* Modals */}
      <NeedAdvisorWizard
        isOpen={wizardOpen}
        onClose={() => setWizardOpen(false)}
        onSelectRoute={(route, reason) => {
          setWizardOpen(false);
          setWizardBanner(reason);
          navigate(route);
        }}
      />

      <OfferComparisonModal
        offer={selectedOffer}
        source="home-comparison"
        onClose={() => setSelectedOffer(null)}
      />
    </div>
  );
}
