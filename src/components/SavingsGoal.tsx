import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AiOfferRecommendations } from './AiOfferRecommendations';
import { Offer } from '../services/aiOfferService';
import { fetchOffersFromApi } from '../services/apiClient';
import { Zap, TrendingUp, FileText, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { motion, useMotionValue, useTransform, animate } from 'motion/react';
import * as d3 from 'd3';
import { FinancialReportModal } from './FinancialReportModal';
import { useViewMode } from '../context/ViewModeContext';
import { recordCalculationVisit } from '../lib/userSessionState';
import { useLanguage } from '../context/LanguageContext';

function AnimatedNumber({ value }: { value: number }) {
  const { locale } = useLanguage();
  const count = useMotionValue(0);
  const rounded = useTransform(count, (latest) => Math.round(latest).toLocaleString(locale));

  useEffect(() => {
    const controls = animate(count, value, { duration: 1, ease: 'easeOut' });
    return () => controls.stop();
  }, [value, count]);

  return <motion.span>{rounded}</motion.span>;
}

interface SavingsChartProps {
  currentSavings: number;
  monthlyContribution: number;
  years: number;
  rateOfReturn: number;
  targetAmount: number;
}

const SavingsChart: React.FC<SavingsChartProps> = ({ currentSavings, monthlyContribution, years, rateOfReturn, targetAmount }) => {
  const { tr } = useLanguage();
  const data = useMemo(() => {
    const points = [];
    const r = rateOfReturn / 100 / 12;
    let balance = currentSavings;
    points.push({ month: 0, balance, target: targetAmount });
    for(let i=1; i<=years*12; i++) {
        balance = balance * (1 + r) + monthlyContribution;
        points.push({ month: i, balance, target: targetAmount });
    }
    return points;
  }, [currentSavings, monthlyContribution, years, rateOfReturn, targetAmount]);

  const width = 600;
  const height = 240;
  const margin = { top: 20, right: 20, bottom: 30, left: 50 };

  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;

  const xScale = d3.scaleLinear()
    .domain([0, years * 12])
    .range([0, innerWidth]);

  const yMax = Math.max(targetAmount, data[data.length-1]?.balance || 0) * 1.1; // Add 10% padding
  const yScale = d3.scaleLinear()
    .domain([0, yMax])
    .range([innerHeight, 0]);

  const lineGenerator = d3.line<{month: number, balance: number, target: number}>()
    .x(d => xScale(d.month))
    .y(d => yScale(d.balance))
    .curve(d3.curveMonotoneX);

  const targetLineGenerator = d3.line<{month: number, balance: number, target: number}>()
    .x(d => xScale(d.month))
    .y(d => yScale(d.target));

  const areaGenerator = d3.area<{month: number, balance: number, target: number}>()
    .x(d => xScale(d.month))
    .y0(innerHeight)
    .y1(d => yScale(d.balance))
    .curve(d3.curveMonotoneX);

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full bg-black/40 border border-[#DC143C]/20 rounded-3xl p-5 mb-6 overflow-hidden"
    >
      <h3 className="text-white/80 text-[10px] font-bold uppercase tracking-[0.2em] mb-4 pl-4 text-center">
        {tr('Symulacja Wzrostu Kapitału', 'Kapitalwachstums-Simulation')}
      </h3>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto drop-shadow-xl" preserveAspectRatio="xMidYMid meet">
        <defs>
          <linearGradient id="chart-gradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#DC143C" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#DC143C" stopOpacity="0" />
          </linearGradient>
        </defs>
        <g transform={`translate(${margin.left},${margin.top})`}>
          {/* Grid */}
          <g className="grid-lines opacity-20">
            {yScale.ticks(5).map((tick, i) => (
              <g key={`y-${i}`} transform={`translate(0, ${yScale(tick)})`}>
                <line x1={0} x2={innerWidth} stroke="url(#chart-gradient)" strokeWidth={0.5} />
                <text x={-10} y={4} fill="rgba(255,255,255,0.6)" fontSize="10" textAnchor="end" className="font-mono">
                  {tick > 1000 ? (tick/1000).toFixed(0) + 'k' : tick}
                </text>
              </g>
            ))}
          </g>

          {/* Area under the growth curve */}
          <path 
             d={areaGenerator(data) || undefined} 
             fill="url(#chart-gradient)" 
          />

          {/* Target Line */}
          <path 
             d={targetLineGenerator(data) || undefined} 
             fill="none" 
             stroke="rgba(255,255,255,0.4)" 
             strokeWidth="1.5" 
             strokeDasharray="4 4" 
          />

          {/* Balance Growth Line */}
          <path 
             d={lineGenerator(data) || undefined} 
             fill="none" 
             stroke="#DC143C" 
             strokeWidth="3" 
             strokeLinecap="round"
          />

          {/* X Axis labels */}
          <g transform={`translate(0, ${innerHeight})`}>
            {xScale.ticks(Math.min(years, 8)).map((tick, i) => {
              if (tick === 0) return null;
              return (
                <g key={`x-${i}`} transform={`translate(${xScale(tick)}, 0)`}>
                  <line y1={0} y2={5} stroke="rgba(255,255,255,0.2)" />
                  <text y={18} fill="rgba(255,255,255,0.6)" fontSize="9" textAnchor="middle" className="font-mono uppercase tracking-widest">
                    {tick / 12} {tick / 12 === 1 ? tr('rok', 'Jahr') : tr('lat', 'Jahre')}
                  </text>
                </g>
              );
            })}
          </g>
        </g>
      </svg>
      
      <div className="flex items-center justify-center gap-6 mt-2">
        <div className="flex items-center gap-2">
          <div className="w-3 h-0.5 bg-[#DC143C]"></div>
          <span className="text-[9px] text-white/50 uppercase tracking-widest">{tr('Kapitał', 'Kapital')}</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-0.5 bg-white/40 border-t border-dashed"></div>
          <span className="text-[9px] text-white/50 uppercase tracking-widest">{tr('Cel', 'Ziel')}</span>
        </div>
      </div>
    </motion.div>
  );
};

export function SavingsGoal() {
  const navigate = useNavigate();
  const { isBrowserMode } = useViewMode();
  const { language, tr, locale } = useLanguage();

  const savedSavings = useMemo(() => {
    try {
      const raw = localStorage.getItem('rf24_savings_state');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.targetAmount === 'number') {
          return {
            targetAmount: parsed.targetAmount,
            currentSavings: parsed.currentSavings,
            years: parsed.years,
            rateOfReturn: parsed.rateOfReturn,
            isRestored: true
          };
        }
      }
    } catch {}
    return {
      targetAmount: 50000,
      currentSavings: 5000,
      years: 5,
      rateOfReturn: 5,
      isRestored: false
    };
  }, []);

  const [targetAmount, setTargetAmount] = useState<number>(savedSavings.targetAmount);
  const [currentSavings, setCurrentSavings] = useState<number>(savedSavings.currentSavings);
  const [years, setYears] = useState<number>(savedSavings.years);
  const [rateOfReturn, setRateOfReturn] = useState<number>(savedSavings.rateOfReturn);
  const [showRestoredNotice, setShowRestoredNotice] = useState<boolean>(savedSavings.isRestored);
  const [showReportModal, setShowReportModal] = useState(false);
  
  const [offers, setOffers] = useState<Offer[]>([]);
  const [isLoadingOffers, setIsLoadingOffers] = useState(false);

  const handleResetSavingsDefaults = () => {
    setTargetAmount(50000);
    setCurrentSavings(5000);
    setYears(5);
    setRateOfReturn(5);
    setShowRestoredNotice(false);
    try {
      localStorage.removeItem('rf24_savings_state');
    } catch {}
  };

  // Automatyczny zapis parametrów i rejestracja okna
  useEffect(() => {
    try {
      localStorage.setItem('rf24_savings_state', JSON.stringify({
        targetAmount,
        currentSavings,
        years,
        rateOfReturn,
        updatedAt: Date.now()
      }));
      recordCalculationVisit({
        route: '/savings',
        title: tr('Plan Oszczędnościowy', 'Sparplan'),
        badge: tr('Oszczędności', 'Sparen'),
        summary: `${tr('Cel', 'Ziel')}: ${targetAmount.toLocaleString(locale)} zł • ${years} ${tr('lat', 'Jahre')} • ${tr('zwrot', 'Rendite')} ${rateOfReturn}%`,
        updatedAt: Date.now()
      });
    } catch {}
  }, [targetAmount, currentSavings, years, rateOfReturn, language, locale]);

  const targetError = targetAmount <= 0 ? tr('Kwota musi być większa od 0', 'Betrag muss größer als 0 sein') : '';
  const currentError = currentSavings < 0 ? tr('Kwota nie może być ujemna', 'Betrag darf nicht negativ sein') : '';
  const yearsError = years <= 0 ? tr('Okres musi być większy od 0', 'Laufzeit muss größer als 0 sein') : '';
  const rateError = rateOfReturn < 0 ? tr('Stopa zwrotu nie może być ujemna', 'Rendite darf nicht negativ sein') : '';

  const isInputValid = !targetError && !currentError && !yearsError && !rateError;

  const { monthlyContribution, totalInvested, interestEarned } = useMemo(() => {
    if (!isInputValid) return { monthlyContribution: 0, totalInvested: 0, interestEarned: 0 };
    
    const r = rateOfReturn / 100 / 12;
    const n = years * 12;
    const futureValueOfCurrent = currentSavings * Math.pow(1 + r, n);
    const amountToSave = targetAmount - futureValueOfCurrent;
    
    let monthly = 0;
    if (r === 0) {
      monthly = amountToSave / n;
    } else {
      monthly = (amountToSave * r) / (Math.pow(1 + r, n) - 1);
    }
    
    monthly = Math.max(0, monthly);
    const invested = currentSavings + (monthly * n);
    const interest = targetAmount - invested;

    return {
      monthlyContribution: monthly,
      totalInvested: invested,
      interestEarned: Math.max(0, interest)
    };
  }, [targetAmount, currentSavings, years, rateOfReturn, isInputValid]);

  const generateTextReport = () => {
    const isDe = language === 'de';
    let report = `=========================================\n`;
    report += isDe
      ? `  FINANZBERICHT - SPAR- & VERMÖGENSPLAN\n`
      : `  RAPORT FINANSOWY - PLAN OSZCZĘDNOŚCIOWY\n`;
    report += `=========================================\n`;
    report += `${isDe ? 'Erstellt am' : 'Data wygenerowania'}: ${new Date().toLocaleDateString(locale)} ${new Date().toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}\n\n`;

    report += isDe ? `--- PARAMETER DES SPARPLANS ---\n` : `--- PARAMETRY PLANU OSZCZĘDZANIA ---\n`;
    report += `• ${isDe ? 'Sparziel (Zielbetrag)' : 'Cel finansowy (kwota docelowa)'}: ${targetAmount.toLocaleString(locale)} PLN\n`;
    report += `• ${isDe ? 'Startkapital' : 'Startowe oszczędności'}: ${currentSavings.toLocaleString(locale)} PLN\n`;
    report += `• ${isDe ? 'Zeithorizont' : 'Horyzont czasowy'}: ${years} ${isDe ? 'Jahre' : 'lat'} (${years * 12} ${isDe ? 'Monate' : 'miesięcy'})\n`;
    report += `• ${isDe ? 'Geschätzte jährliche Rendite' : 'Szacowana roczna stopa zwrotu'}: ${rateOfReturn}%\n\n`;

    report += isDe ? `--- KAPITALBERECHNUNG ---\n` : `--- WYLICZENIA KAPITAŁOWE ---\n`;
    report += `• ${isDe ? 'Erforderliche monatliche Sparrate' : 'Wymagana wpłata miesięczna'}: ${monthlyContribution.toFixed(2)} PLN/${isDe ? 'Mon.' : 'mc'}\n`;
    report += `• ${isDe ? 'Gesamteinzahlung (Eigenkapital)' : 'Łączny wpłacony kapitał'}: ${totalInvested.toFixed(2)} PLN\n`;
    report += `• ${isDe ? 'Geschätzter Zins- / Anlagegewinn' : 'Szacowany zysk z odsetek / inwestycji'}: ${interestEarned.toFixed(2)} PLN\n\n`;

    report += isDe ? `--- NÄCHSTE SCHRITTE ---\n` : `--- KOLEJNE KROKI ---\n`;
    report += isDe
      ? `1. Richten Sie am Gehaltstag einen automatischen Dauerauftrag ein.\n`
      : `1. Skonfiguruj automatyczne zlecenie stałe na dzień wypłaty.\n`;
    report += isDe
      ? `2. Teilen Sie das Kapital auf Tagesgeld-/Sparkonten und Festgeld auf.\n`
      : `2. Rozważ rozdzielenie środków między konto oszczędnościowe a fundusze/obligacje.\n`;
    report += isDe
      ? `3. Prüfen Sie die passenden Festgeld- und Sparkonten für Ihren Anlagebetrag.\n`
      : `3. Skonsultuj z AI najlepsze lokaty lub konta oszczędnościowe dla Twojego kapitału.\n`;
    report += `=========================================\n`;

    return report;
  };

  const fetchOffers = async (type: 'all' | 'account' | 'investments') => {
    setIsLoadingOffers(true);
    setOffers([]);
    
    try {
      const data = await fetchOffersFromApi({
        goal: 'savings',
        savingsType: type === 'all' ? undefined : type
      });
      if (Array.isArray(data)) {
        const normalized: Offer[] = data.map((item) => ({
          id: item.id,
          name: item.name,
          description: item.comment || item.features?.[0] || item.category,
          interestRate: item.params?.oprocentowanie || item.params?.Oprocentowanie || '—',
          maxAmount: item.params?.kwota || item.params?.Kwota || '—',
          rrso: item.params?.rrso || item.params?.RRSO || '—',
          decisionTime: item.params?.decyzja || item.params?.czas || 'Online',
          url: item.url,
          category: item.category,
          params: item.params,
          features: item.features,
          comment: item.comment,
        }));
        setOffers(normalized);
      }
    } catch (error) {
      console.error("Błąd pobierania ofert:", error);
    } finally {
      setIsLoadingOffers(false);
    }
  };

  return (
    <div className="w-full min-h-full flex flex-col items-center font-sans relative px-2 pb-2">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-32 bg-[#DC143C]/10 blur-[80px] pointer-events-none"></div>

      {/* Top back button */}
      <div className="w-full flex items-center justify-between mb-2 px-2 max-w-6xl z-10">
        <button
          onClick={() => navigate('/loan')}
          className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-bold transition-all group cursor-pointer"
          title={tr('Wróć do kalkulatora kredytów', 'Zurück zum Kreditrechner')}
        >
          <ArrowLeft size={14} className="text-[#DC143C] group-hover:-translate-x-1 transition-transform" />
          <span>{tr('Wstecz / Kredyty', 'Zurück / Kredite')}</span>
        </button>
      </div>

      <div className="text-center pt-1 pb-1 w-full flex-shrink-0">
        <div className="flex justify-center mb-1.5">
          <div className="w-6 h-6 rounded-full bg-white/5 border border-white/10 flex items-center justify-center backdrop-blur-sm">
            <span className="text-white/80 font-bold text-[9px] tracking-widest">FF</span>
          </div>
        </div>
        <h1 className="flex flex-col gap-1.5 mb-3 tracking-tight">
          <span className="text-2xl sm:text-3xl font-light text-white/90 uppercase tracking-[0.15em] leading-none">FINANCIAL FREEDOM</span>
          <span className="text-xs sm:text-sm font-medium text-[#DC143C] tracking-widest uppercase leading-none">
            {tr('Zbuduj swój kapitał', 'Bauen Sie Ihr Kapital auf')}
          </span>
        </h1>
        <p className="text-white/40 text-xs sm:text-sm max-w-[320px] mx-auto leading-tight mt-2 font-light mb-6">
          {tr(
            'Oblicz, ile musisz odkładać, aby osiągnąć swój cel finansowy.',
            'Berechnen Sie, wie viel Sie monatlich sparen müssen, um Ihr Finanzziel zu erreichen.'
          )}
        </p>
      </div>

      <div className="w-full flex flex-col px-2 sm:px-4 max-w-6xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start mb-8">
          {/* Left Column / Form Inputs */}
          <div className="lg:col-span-5 space-y-4 sm:space-y-5">
            {showRestoredNotice && (
              <div className="flex items-center justify-between p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs shadow-sm">
                <div className="flex items-center gap-2">
                  <CheckCircle2 size={15} className="text-emerald-400 shrink-0" />
                  <span className="font-medium text-[11px]">
                    {tr(
                      'Przywrócono Twoje ostatnie parametry celu oszczędnościowego',
                      'Ihre letzten Sparziel-Parameter wurden wiederhergestellt'
                    )}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleResetSavingsDefaults}
                    className="text-[11px] font-bold text-zinc-300 hover:text-white underline cursor-pointer"
                  >
                    {tr('Domyślne', 'Standard')}
                  </button>
                  <button
                    onClick={() => setShowRestoredNotice(false)}
                    className="text-zinc-400 hover:text-white text-xs px-1 cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
              </div>
            )}

            <div className="bg-[#121216] p-5 sm:p-6 rounded-2xl border border-white/[0.08] shadow-xl space-y-4">
              <h3 className="text-xs font-bold text-white uppercase tracking-widest flex items-center gap-2 border-b border-white/5 pb-2">
                <span className="w-2 h-2 rounded-full bg-[#DC143C]"></span> {tr('Parametry Oszczędzania', 'Spar-Parameter')}
              </h3>
              <div className="space-y-1.5 text-left">
                <label className="text-[10px] font-medium text-white/50 uppercase tracking-widest">
                  {tr('Kwota docelowa (PLN)', 'Zielbetrag (PLN)')}
                </label>
                <input 
                  type="number" 
                  placeholder={tr('np. 50000', 'z. B. 50000')}
                  value={targetAmount} 
                  onChange={(e) => setTargetAmount(Number(e.target.value))}
                  className={`w-full bg-white/5 border rounded-xl px-3 py-2.5 text-white text-sm focus:ring-2 focus:ring-[#DC143C] focus:border-transparent outline-none transition-all ${targetError ? 'border-[#DC143C]' : 'border-white/10'}`}
                />
                {targetError && <p className="text-[10px] text-[#DC143C] mt-1 uppercase tracking-widest">{targetError}</p>}
              </div>

              <div className="space-y-1.5 text-left">
                <label className="text-[10px] font-medium text-white/50 uppercase tracking-widest">
                  {tr('Obecne oszczędności (PLN)', 'Aktuelle Ersparnisse (PLN)')}
                </label>
                <input 
                  type="number" 
                  placeholder={tr('np. 5000', 'z. B. 5000')}
                  value={currentSavings} 
                  onChange={(e) => setCurrentSavings(Number(e.target.value))}
                  className={`w-full bg-white/5 border rounded-xl px-3 py-2.5 text-white text-sm focus:ring-2 focus:ring-[#DC143C] focus:border-transparent outline-none transition-all ${currentError ? 'border-[#DC143C]' : 'border-white/10'}`}
                />
                {currentError && <p className="text-[10px] text-[#DC143C] mt-1 uppercase tracking-widest">{currentError}</p>}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5 text-left">
                  <label className="text-[10px] font-medium text-white/50 uppercase tracking-widest">
                    {tr('Okres (lata)', 'Laufzeit (Jahre)')}
                  </label>
                  <input 
                    type="number" 
                    placeholder={tr('np. 5', 'z. B. 5')}
                    value={years} 
                    onChange={(e) => setYears(Number(e.target.value))}
                    className={`w-full bg-white/5 border rounded-xl px-3 py-2.5 text-white text-sm focus:ring-2 focus:ring-[#DC143C] focus:border-transparent outline-none transition-all ${yearsError ? 'border-[#DC143C]' : 'border-white/10'}`}
                  />
                  {yearsError && <p className="text-[10px] text-[#DC143C] mt-1 uppercase tracking-widest">{yearsError}</p>}
                </div>

                <div className="space-y-1.5 text-left">
                  <label className="text-[10px] font-medium text-white/50 uppercase tracking-widest">
                    {tr('Zysk (%)', 'Rendite (%)')}
                  </label>
                  <input 
                    type="number" 
                    placeholder={tr('np. 5', 'z. B. 5')}
                    value={rateOfReturn} 
                    onChange={(e) => setRateOfReturn(Number(e.target.value))}
                    className={`w-full bg-white/5 border rounded-xl px-3 py-2.5 text-white text-sm focus:ring-2 focus:ring-[#DC143C] focus:border-transparent outline-none transition-all ${rateError ? 'border-[#DC143C]' : 'border-white/10'}`}
                  />
                  {rateError && <p className="text-[10px] text-[#DC143C] mt-1 uppercase tracking-widest">{rateError}</p>}
                </div>
              </div>
            </div>

            <div className="bg-[#DC143C]/10 rounded-3xl p-5 sm:p-6 border border-[#DC143C]/20 flex flex-col items-center gap-4">
              <div className="text-center w-full">
                <p className="text-[#DC143C] text-[10px] uppercase font-black tracking-[0.2em] mb-2">
                  {tr('Twoja miesięczna wpłata powinna wynosić:', 'Ihre monatliche Sparrate sollte betragen:')}
                </p>
                {isInputValid ? (
                  <p className="text-3xl sm:text-4xl font-black text-white tracking-tighter">
                    {monthlyContribution.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span className="text-lg text-white/40">PLN</span>
                  </p>
                ) : (
                  <p className="text-sm font-medium text-[#DC143C] tracking-tight py-2">
                    {tr('Wprowadź poprawne dane', 'Bitte gültige Daten eingeben')}
                  </p>
                )}
              </div>
              
              <div className="flex flex-col sm:flex-row gap-3 w-full">
                <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} transition={{ type: "spring", stiffness: 400, damping: 17 }}
                  onClick={() => fetchOffers('all')}
                  disabled={isLoadingOffers || !isInputValid}
                  className="flex-1 flex items-center justify-center gap-3 bg-[#DC143C] hover:bg-[#FF0000] text-white px-5 py-3.5 rounded-2xl font-black uppercase tracking-tighter shadow-[0_10px_20px_rgba(220,20,60,0.3)] transition-all disabled:opacity-50 active:scale-95 text-xs sm:text-sm"
                >
                  {isLoadingOffers ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <><Zap size={18} /> {tr('Dopasuj Ofertę', 'Angebot finden')}</>
                  )}
                </motion.button>
                {isInputValid && (
                  <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} transition={{ type: "spring", stiffness: 400, damping: 17 }}
                    onClick={() => setShowReportModal(true)}
                    className="flex items-center justify-center gap-2 bg-white/5 hover:bg-white/10 text-white border border-white/10 px-4 py-3.5 rounded-2xl font-bold uppercase tracking-widest text-xs transition-all active:scale-95"
                  >
                    <FileText size={16} className="text-[#DC143C]" /> {tr('Raport Tekstowy', 'Textbericht')}
                  </motion.button>
                )}
              </div>
            </div>
          </div>

          {/* Right Column / Metrics & Chart */}
          <div className={isBrowserMode ? "lg:col-span-7 space-y-5" : "space-y-4"}>
            <div className="grid grid-cols-2 sm:grid-cols-2 gap-3">
              <div className="p-4 bg-[#111111] rounded-2xl border border-white/5 flex flex-col justify-center items-center text-center">
                <p className="text-white/50 text-[10px] uppercase tracking-widest mb-1">{tr('Wpłacony kapitał', 'Eingezahltes Kapital')}</p>
                <p className="text-base sm:text-lg font-bold text-white flex items-center justify-center gap-1">
                  <TrendingUp className="w-3.5 h-3.5 text-green-500" />
                  {isInputValid ? <AnimatedNumber value={totalInvested} /> : '-'} PLN
                </p>
              </div>
              <div className="p-4 bg-[#111111] rounded-2xl border border-white/5 flex flex-col justify-center items-center text-center">
                <p className="text-white/50 text-[10px] uppercase tracking-widest mb-1">{tr('Zysk z odsetek', 'Zinsgewinn')}</p>
                <p className="text-base sm:text-lg font-bold text-[#DC143C] flex items-center justify-center gap-1">
                  <TrendingUp className="w-3.5 h-3.5" />
                  {isInputValid ? <AnimatedNumber value={interestEarned} /> : '-'} PLN
                </p>
              </div>
            </div>

            {isInputValid && (
              <SavingsChart 
                currentSavings={currentSavings} 
                monthlyContribution={monthlyContribution} 
                years={years} 
                rateOfReturn={rateOfReturn} 
                targetAmount={targetAmount} 
              />
            )}
          </div>
        </div>

        {isLoadingOffers && (
          <div className="flex flex-col items-center justify-center py-8">
            <div className="w-8 h-8 border-2 border-[#DC143C] border-t-transparent rounded-full animate-spin mb-4"></div>
            <p className="text-white/50 text-xs uppercase tracking-widest">{tr('Szukam najlepszych ofert...', 'Suche nach den besten Angeboten...')}</p>
          </div>
        )}

        {!isLoadingOffers && offers.length > 0 && (
          <div className="w-full pb-8">
            <h3 className="text-sm font-bold text-white uppercase tracking-widest text-center mb-4">
              {tr('Najlepsze oferty dla Ciebie', 'Die besten Angebote für Sie')}
            </h3>
            <AiOfferRecommendations offers={offers} />
          </div>
        )}

        <div className="text-center mt-auto pb-4">
          <p className="text-white/30 text-[10px] font-light italic uppercase tracking-widest">
            {tr('"Oszczędzanie to inwestowanie w swoją przyszłość."', '„Sparen bedeutet in die eigene Zukunft zu investieren.“')}
          </p>
        </div>

        {/* Informacja prawna / Nota o charakterze orientacyjnym */}
        <div className="w-full p-4 rounded-xl bg-white/[0.02] border border-white/5 text-[11px] text-zinc-500 leading-relaxed text-center sm:text-left mb-4">
          {tr(
            '* Symulacja planu oszczędzania i zysków z lokat/kont ma charakter czysto modelowy. Rzeczywisty wynik oszczędzania zależy od aktualnych tabel oprocentowania banków, podatku od zysków kapitałowych (podatek Belki) oraz inflacji. Wyliczenia nie stanowią oferty w rozumieniu art. 66 Kodeksu Cywilnego.',
            '* Die Simulation des Sparplans und der Erträge dient ausschließlich als Modellrechnung. Das tatsächliche Ergebnis hängt von den aktuellen Zinssätzen der Banken, der Kapitalertragsteuer (Belka-Steuer) und der Inflation ab. Diese Berechnung stellt kein verbindliches Angebot dar.'
          )}
        </div>
      </div>

      <FinancialReportModal
        isOpen={showReportModal}
        onClose={() => setShowReportModal(false)}
        title={tr('Raport Planu Oszczędnościowego', 'Sparplan-Bericht')}
        reportText={generateTextReport()}
      />
    </div>
  );
}
