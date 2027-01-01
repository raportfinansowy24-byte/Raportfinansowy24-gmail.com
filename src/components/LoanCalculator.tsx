import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import type { M2MOffer } from '../services/m2m.service';
import { Zap, Gift, Briefcase, ShieldPlus, CreditCard, Shield, X, HelpCircle, Home, Car, Coins, Banknote, Wallet, Landmark, Clock, Calendar, Coffee, ThumbsUp, Minus, ThumbsDown, ArrowLeft, ArrowRight, PiggyBank, XCircle, Building2, ChevronDown, ChevronUp, TrendingUp, Download, Bookmark, ArrowLeftRight, FileText, ShieldAlert, CheckCircle2, Percent, SlidersHorizontal } from 'lucide-react';
import { getAiRecommendedOffers, Offer } from '../services/aiOfferService';
import { AiOfferRecommendations } from './AiOfferRecommendations';
import { FinancialReportModal } from './FinancialReportModal';
import { LiveCounter } from './LiveCounter';
import { Timer } from './Timer';
import { FinancialNews } from './FinancialNews';
import { saveToLocalStorage, loadFromLocalStorage } from '../lib/storage';
import { supabase } from '../lib/supabase';
import { fetchOffersFromApi } from '../services/apiClient';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, CartesianGrid, Legend } from 'recharts';
import { AmortizationChart } from './AmortizationChart';
import { motion } from 'motion/react';
import { useViewMode } from '../context/ViewModeContext';
import { AnimatedNumber } from './AnimatedNumber';
import { LastAttemptBar } from './LastAttemptBar';
import { notifyPreferencesUpdated } from '../lib/offerToastBus';
import { useLanguage, Language } from '../context/LanguageContext';
import { buildSourceTag, buildTrackedPath, readContentAttribution } from '../lib/attribution';

const getFaqQuestions = (lang: Language) => lang === 'de' ? [
  "Wie funktioniert eine Kreditumschuldung?",
  "Lohnt sich ein Schnellkredit?",
  "Welche Vorteile bietet eine Kreditkarte?",
  "Wie plant man das Haushaltsbudget am besten?"
] : [
  "Jak działa konsolidacja kredytów?",
  "Czy warto brać szybką gotówkę?",
  "Jakie są korzyści z karty kredytowej?",
  "Jak najlepiej planować budżet domowy?"
];

const POLISH_BANKS = [
  'Brak / Żaden z poniższych',
  'mBank',
  'PKO BP',
  'Bank Pekao',
  'Santander',
  'ING Bank Śląski',
  'Bank Millennium',
  'Alior Bank',
  'BNP Paribas',
  'VeloBank',
  'Citi Handlowy',
  'Credit Agricole',
  'Nest Bank',
  'Bank Pocztowy',
  'BOŚ Bank'
];

const POLISH_INSURERS = [
  'Brak / Żaden z poniższych',
  'PZU',
  'Warta',
  'Ergo Hestia',
  'Allianz',
  'Generali',
  'Link4',
  'Uniqa',
  'Compensa',
  'Wiener',
  'Inne'
];

const getQuizQuestions = (quizData: Record<string, any>, lang: Language = 'pl') => {
  const goal = quizData.goal;
  const t = (pl: string, de: string) => (lang === 'de' ? de : pl);

  const baseQuestions = [
    {
      id: 'goal',
      title: t(
        'Rozpocznij bezpłatną diagnozę finansową swojego portfela',
        'Starten Sie die kostenlose Finanzdiagnose Ihres Portfolios'
      ),
      subtitle: t(
        'Przestań przepłacać. Poznaj prawdę. Odkryj ukryte oferty.',
        'Zahlen Sie nicht zu viel. Erfahren Sie die Wahrheit. Entdecken Sie versteckte Angebote.'
      ),
      type: 'button',
      options: [
        { value: 'cash', label: t('Szybka gotówka', 'Schnellkredit'), icon: Zap },
        { value: 'house', label: t('Hipoteka', 'Baufinanzierung'), icon: Home },
        { value: 'account', label: t('Konto bankowe', 'Girokonto'), icon: CreditCard },
        { value: 'savings', label: t('Oszczędzanie', 'Sparen'), icon: PiggyBank },
        { value: 'debt', label: t('Zmniejsz raty', 'Raten senken'), icon: ShieldPlus },
        { value: 'car', label: t('Auto', 'Autokredit'), icon: Car },
        { value: 'business', label: t('Firma', 'Geschäftskredit'), icon: Briefcase },
        { value: 'insurance', label: t('Ubezpieczenia', 'Versicherungen'), icon: Shield }
      ]
    }
  ];

  const getExcludedBankCountTitle = () => {
    if (goal === 'account') return t('W ilu bankach masz już konto?', 'Bei wie vielen Banken haben Sie bereits ein Konto?');
    if (goal === 'business') {
      if (quizData.businessType === 'loan') {
        return t('W ilu bankach masz już kredyt firmowy?', 'Bei wie vielen Banken haben Sie bereits einen Firmenkredit?');
      }
      return t('W ilu bankach masz konto firmowe?', 'Bei wie vielen Banken haben Sie bereits ein Geschäftskonto?');
    }
    if (goal === 'insurance') return t('W ilu towarzystwach masz już ubezpieczenie?', 'Bei wie vielen Versicherern haben Sie bereits einen Vertrag?');
    return t('W ilu bankach masz już kredyt/pożyczkę?', 'Bei wie vielen Banken haben Sie bereits einen Kredit?');
  };

  const excludedBankCountQuestion = {
    id: 'excludedBankCount',
    title: getExcludedBankCountTitle(),
    type: 'button',
    options: [
      { value: '0', label: t('W żadnym', 'Bei keiner'), icon: XCircle },
      { value: '1', label: t('W jednym', 'Bei einer'), icon: Building2 },
      { value: '2', label: t('W dwóch', 'Bei zwei'), icon: Building2 },
      { value: '3', label: t('W trzech', 'Bei drei'), icon: Building2 },
      { value: '4+', label: t('4 lub więcej', '4 oder mehr'), icon: Building2 }
    ]
  };

  const getExcludedBankTitle = () => {
    const requiredCount = quizData.excludedBankCount === '4+' ? '4+' : (quizData.excludedBankCount || '0');
    if (goal === 'insurance') {
      return t(
        `Zaznacz odpowiednie towarzystwa (wymagane: ${requiredCount})`,
        `Wählen Sie die entsprechenden Versicherer (erforderlich: ${requiredCount})`
      );
    }
    return t(
      `Zaznacz odpowiednie banki (wymagane: ${requiredCount})`,
      `Wählen Sie die entsprechenden Banken (erforderlich: ${requiredCount})`
    );
  };

  const excludedBankQuestion = {
    id: 'excludedBank',
    title: getExcludedBankTitle(),
    type: 'multiselect',
    condition: (data: any) => data.excludedBankCount && data.excludedBankCount !== '0',
    options: (goal === 'insurance' ? POLISH_INSURERS : POLISH_BANKS).map(b => ({
      value: b,
      label: b.startsWith('Brak')
        ? t('Brak / Żaden z poniższych', 'Keine / Keines der genannten')
        : b === 'Inne'
        ? t('Inne', 'Sonstige')
        : b
    }))
  };

  const employmentQuestion = {
    id: 'employment',
    title: t('Twój status zawodowy:', 'Ihr Beschäftigungsstatus:'),
    type: 'button',
    options: [
      { value: 'uop', label: t('Umowa o pracę', 'Arbeitsvertrag'), icon: Briefcase },
      { value: 'uoo', label: t('Umowa zlecenie/dzieło', 'Befristet / Honorar'), icon: Clock },
      { value: 'b2b', label: t('Działalność (B2B)', 'Selbstständig (B2B)'), icon: Landmark },
      { value: 'pension', label: t('Emerytura / Renta', 'Rente / Pension'), icon: Coffee },
      { value: 'other', label: t('Inne / Brak', 'Sonstiges / Ohne'), icon: HelpCircle }
    ]
  };

  const incomeQuestion = {
    id: 'income',
    title: t('Twój miesięczny dochód netto:', 'Ihr monatliches Nettoeinkommen:'),
    type: 'button',
    options: [
      { value: 'low', label: t('Do 3 500 PLN', 'Bis 3.500 PLN'), icon: Coins },
      { value: 'mid', label: t('3 500 - 7 000 PLN', '3.500 - 7.000 PLN'), icon: Banknote },
      { value: 'high', label: t('7 000 - 15 000 PLN', '7.000 - 15.000 PLN'), icon: Wallet },
      { value: 'expert', label: t('Powyżej 15 000 PLN', 'Über 15.000 PLN'), icon: Landmark }
    ]
  };

  const periodQuestion = {
    id: 'period',
    title: t('Na jaki okres potrzebujesz finansowania?', 'Für welche Laufzeit benötigen Sie die Finanzierung?'),
    type: 'button',
    options: [
      { value: 'short', label: t('Do 12 miesięcy', 'Bis 12 Monate'), icon: Clock },
      { value: 'medium', label: t('1 - 3 lata', '1 - 3 Jahre'), icon: Calendar },
      { value: 'long', label: t('3 - 8 lat', '3 - 8 Jahre'), icon: Landmark },
      { value: 'verylong', label: t('Powyżej 8 lat', 'Über 8 Jahre'), icon: Landmark }
    ]
  };

  if (goal === 'account') {
    return [
      ...baseQuestions,
      {
        id: 'accountFilter',
        title: t('Filtruj według:', 'Filtern nach:'),
        type: 'button',
        options: [
          { value: 'free', label: t('Darmowe konta', 'Kostenlose Konten'), icon: CreditCard },
          { value: 'bonus', label: t('Konta z premią', 'Konten mit Prämie'), icon: Gift },
          { value: 'moneyback', label: t('Konta z moneyback', 'Konten mit Cashback'), icon: Coins }
        ]
      },
      excludedBankCountQuestion,
      excludedBankQuestion
    ];
  }

  if (goal === 'insurance') {
    return [
      ...baseQuestions,
      {
        id: 'insuranceType',
        title: t('Jakiego ubezpieczenia szukasz?', 'Welche Versicherung suchen Sie?'),
        type: 'button',
        options: [
          { value: 'acoc', label: t('Ubezpieczenie AC/OC', 'Kfz-Versicherung (Voll-/Teilkasko)'), icon: Car },
          { value: 'other', label: t('Pozostałe ubezpieczenia', 'Sonstige Versicherungen'), icon: Shield }
        ]
      },
      excludedBankCountQuestion,
      excludedBankQuestion
    ];
  }

  if (goal === 'business') {
    return [
      ...baseQuestions,
      {
        id: 'businessType',
        title: t('Czego potrzebuje Twoja firma?', 'Was benötigt Ihr Unternehmen?'),
        type: 'button',
        options: [
          { value: 'loan', label: t('Kredyt dla firm', 'Firmenkredit'), icon: Landmark },
          { value: 'account', label: t('Konto dla firm', 'Geschäftskonto'), icon: CreditCard }
        ]
      },
      {
        id: 'businessLoanType',
        title: t('Rodzaj kredytu firmowego:', 'Art des Firmenkredits:'),
        type: 'button',
        condition: (data: any) => data.businessType === 'loan',
        options: [
          { value: 'startup', label: t('Dla nowych firm (Startup)', 'Für Neugründungen (Startup)'), icon: Zap },
          { value: 'operating', label: t('Obrotowy / Inwestycyjny', 'Betriebsmittel- / Investitionskredit'), icon: Building2 }
        ]
      },
      {
        id: 'businessDuration',
        title: t('Staż Twojej firmy:', 'Bestehen Ihres Unternehmens:'),
        type: 'button',
        condition: (data: any) => data.businessType === 'loan',
        options: [
          { value: 'new', label: t('Do 12 miesięcy', 'Bis 12 Monate'), icon: Clock },
          { value: 'mature', label: t('Powyżej roku', 'Über 1 Jahr'), icon: Calendar }
        ]
      },
      {
        id: 'amount',
        title: t('Jakiej kwoty potrzebujesz?', 'Welchen Betrag benötigen Sie?'),
        type: 'button',
        condition: (data: any) => data.businessType === 'loan',
        options: [
          { value: 'small', label: t('do 50 000 PLN', 'bis 50.000 PLN'), icon: Coins },
          { value: 'medium', label: t('50 000 - 200 000 PLN', '50.000 - 200.000 PLN'), icon: Banknote },
          { value: 'big', label: t('200 000 - 500 000 PLN', '200.000 - 500.000 PLN'), icon: Wallet },
          { value: 'huge', label: t('powyżej 500 000 PLN', 'über 500.000 PLN'), icon: Landmark }
        ]
      },
      { ...periodQuestion, condition: (data: any) => data.businessType === 'loan' },
      excludedBankCountQuestion,
      excludedBankQuestion,
      employmentQuestion,
      incomeQuestion,
      {
        id: 'score',
        title: t('Jak oceniasz swoją historię kredytową (BIK)?', 'Wie bewerten Sie Ihre Bonität (BIK/SCHUFA)?'),
        type: 'button',
        condition: (data: any) => data.businessType === 'loan',
        options: [
          { value: 'good', label: t('Dobra', 'Gut'), icon: ThumbsUp },
          { value: 'mid', label: t('Średnia', 'Mittel'), icon: Minus },
          { value: 'bad', label: t('Słaba', 'Schwach'), icon: ThumbsDown }
        ]
      }
    ];
  }

  if (goal === 'savings') {
    return [
      ...baseQuestions,
      {
        id: 'savingsType',
        title: t('Jak chcesz pomnażać oszczędności?', 'Wie möchten Sie Ihr Erspartes vermehren?'),
        type: 'button',
        options: [
          { value: 'account', label: t('Konta oszczędnościowe', 'Tagesgeldkonten'), icon: PiggyBank },
          { value: 'investments', label: t('Lokaty i inwestycje', 'Festgeld & Geldanlagen'), icon: Coins }
        ]
      },
      excludedBankCountQuestion,
      excludedBankQuestion,
      {
        id: 'amount',
        title: t('Jaką kwotę planujesz wpłacić?', 'Welchen Betrag möchten Sie anlegen?'),
        type: 'button',
        options: [
          { value: 'small', label: t('do 10 000 PLN', 'bis 10.000 PLN'), icon: Coins },
          { value: 'medium', label: t('10 000 - 50 000 PLN', '10.000 - 50.000 PLN'), icon: Banknote },
          { value: 'big', label: t('50 000 - 100 000 PLN', '50.000 - 100.000 PLN'), icon: Wallet },
          { value: 'huge', label: t('powyżej 100 000 PLN', 'über 100.000 PLN'), icon: Landmark }
        ]
      }
    ];
  }

  return [
    ...baseQuestions,
    {
      id: 'amount',
      title: t('Jakiej kwoty potrzebujesz?', 'Welchen Betrag benötigen Sie?'),
      type: 'button',
      options: [
        { value: 'small', label: t('do 3 000 PLN', 'bis 3.000 PLN'), icon: Coins },
        { value: 'medium', label: t('3 000 - 10 000 PLN', '3.000 - 10.000 PLN'), icon: Banknote },
        { value: 'big', label: t('10 000 - 50 000 PLN', '10.000 - 50.000 PLN'), icon: Wallet },
        { value: 'huge', label: t('powyżej 50 000 PLN', 'über 50.000 PLN'), icon: Landmark }
      ]
    },
    periodQuestion,
    excludedBankCountQuestion,
    excludedBankQuestion,
    employmentQuestion,
    incomeQuestion,
    {
      id: 'score',
      title: t('Jak oceniasz swoją historię kredytową (BIK)?', 'Wie bewerten Sie Ihre Bonität (BIK/SCHUFA)?'),
      type: 'button',
      options: [
        { value: 'good', label: t('Dobra', 'Gut'), icon: ThumbsUp },
        { value: 'mid', label: t('Średnia', 'Mittel'), icon: Minus },
        { value: 'bad', label: t('Słaba', 'Schwach'), icon: ThumbsDown }
      ]
    }
  ];
};

const getOfferIcon = (category: string) => {
  const cat = category.toLowerCase();
  if (cat.includes('gotówk') || cat.includes('pożyczk')) return <Zap className="w-4 h-4 text-[#DC143C]" />;
  if (cat.includes('premi') || cat.includes('promocj')) return <Gift className="w-4 h-4 text-[#DC143C]" />;
  if (cat.includes('firm')) return <Briefcase className="w-4 h-4 text-[#DC143C]" />;
  if (cat.includes('konsolidacj')) return <ShieldPlus className="w-4 h-4 text-[#DC143C]" />;
  if (cat.includes('kart') || cat.includes('osobist')) return <CreditCard className="w-4 h-4 text-[#DC143C]" />;
  if (cat.includes('ubezpieczeni')) return <Shield className="w-4 h-4 text-[#DC143C]" />;
  if (cat.includes('oszczęd') || cat.includes('lokat') || cat.includes('inwestycj')) return <PiggyBank className="w-4 h-4 text-[#DC143C]" />;
  return <Zap className="w-4 h-4 text-[#DC143C]" />;
};

const LoadingIndicator = ({ text }: { text: string }) => (
  <div className="flex flex-col items-center justify-center gap-4 animate-in fade-in">
    <div className="relative w-12 h-12">
      <div className="absolute inset-0 border-4 border-[#DC143C]/20 border-t-[#DC143C] rounded-full animate-spin"></div>
    </div>
    <p className="text-white font-bold text-sm tracking-widest uppercase animate-pulse text-center px-4">{text}</p>
  </div>
);

const OfferCountdown = ({ initialMinutes = 15 }) => {
  const { tr } = useLanguage();
  const [timeLeft, setTimeLeft] = useState(initialMinutes * 60 + Math.floor(Math.random() * 60));

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(prev => prev > 0 ? prev - 1 : 0);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;

  return (
    <div className="flex items-center justify-center gap-2 mb-2 text-[#DC143C] bg-[#DC143C]/10 py-1.5 px-3 rounded-lg border border-[#DC143C]/20 text-[10px] sm:text-xs font-bold uppercase tracking-widest animate-pulse w-full">
      <Clock size={12} />
      {tr('oferta wygasa za:', 'Angebot läuft ab in:')} {minutes}:{seconds.toString().padStart(2, '0')}
    </div>
  );
};

const ScanningPhase = ({ quizData }: { quizData: any }) => {
  const { tr } = useLanguage();
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const startTime = Date.now();
    const duration = 4000;

    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const newProgress = Math.min(99, Math.floor((elapsed / duration) * 100));
      setProgress(newProgress);
    }, 50);

    return () => clearInterval(interval);
  }, []);

  let statusText = '';
  if (progress < 25) {
    statusText = tr('Łączenie z bazami ofertowymi...', 'Verbindung zu Angebotsdatenbanken...');
  } else if (progress < 50) {
    statusText = tr('Skanowanie 43 ukrytych ofert bankowych...', 'Scannen von 43 versteckten Bankangeboten...');
  } else if (progress < 75) {
    const scoreText = quizData.score === 'good'
      ? tr('Dobra', 'Gut')
      : quizData.score === 'mid'
      ? tr('Średnia', 'Mittel')
      : quizData.score === 'bad'
      ? tr('Słaba', 'Schwach')
      : tr('Brak danych', 'Keine Daten');
    statusText = tr(`Weryfikacja akceptacji dla BIK: ${scoreText}...`, `Bonitätsprüfung (BIK/SCHUFA): ${scoreText}...`);
  } else {
    statusText = tr('Odrzucanie ofert o niskiej przyznawalności...', 'Aussortieren von Angeboten mit geringer Zusagequote...');
  }

  return (
    <div className="flex flex-col items-center justify-center space-y-8 w-full max-w-md px-6 animate-in fade-in zoom-in duration-500">
      <div className="relative w-24 h-24 flex items-center justify-center">
        <div className="absolute inset-0 border-4 border-[#DC143C]/20 border-t-[#DC143C] rounded-full animate-spin"></div>
        <span className="text-[#DC143C] font-black text-2xl relative z-10">{progress}%</span>
      </div>
      <div className="w-full space-y-4">
        <h2 className="text-white font-bold text-center text-sm md:text-base h-12 flex items-center justify-center uppercase tracking-widest">{statusText}</h2>
        <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
          <div 
            className="h-full bg-[#DC143C] transition-all duration-75 ease-linear" 
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  );
};

const ExpertTip = ({ quizData, savedQuizData }: { quizData: any, savedQuizData: any }) => {
  const { language, tr } = useLanguage();
  const [tip, setTip] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTip = async () => {
      try {
        const prompt = language === 'de'
          ? `Du bist Finanzexperte. Der Nutzer vergleicht zwei Kreditszenarien. \nSzenario 1: Betrag ${quizData.amount}, Laufzeit ${quizData.period}, Ziel ${quizData.goal}. \nSzenario 2 (Gespeichert): Betrag ${savedQuizData.amount}, Laufzeit ${savedQuizData.period}, Ziel ${savedQuizData.goal}. \nGib EINEN sehr kurzen Optimierungstipp (max. 2 Sätze) auf Deutsch, der beide Varianten vergleicht.`
          : `Jesteś ekspertem finansowym. Użytkownik porównuje dwa scenariusze kredytowe. \nScenariusz 1: Kwota ${quizData.amount}, Okres ${quizData.period}, Cel ${quizData.goal}. \nScenariusz 2 (Zapisany): Kwota ${savedQuizData.amount}, Okres ${savedQuizData.period}, Cel ${savedQuizData.goal}. \nPodaj JEDNĄ, bardzo krótką (max 2 zdania) poradę dotyczącą optymalizacji, porównując te dwa warianty (np. krótszy okres zmniejszy odsetki, większa kwota wymaga lepszego BIK). Bądź konkretny i używaj języka korzyści.`;
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            history: [],
            lang: language,
            message: prompt
          })
        });
        const data = await response.json();
        setTip(data.text);
      } catch (e) {
        setTip(tr(
          "Zastanów się nad skróceniem okresu kredytowania, aby zmniejszyć całkowity koszt odsetek.",
          "Erwägen Sie eine kürzere Kreditlaufzeit, um die gesamten Zinskosten deutlich zu senken."
        ));
      } finally {
        setLoading(false);
      }
    };
    fetchTip();
  }, [quizData, savedQuizData, language, tr]);

  if (loading) {
    return <div className="bg-[#111] border border-[#DC143C]/20 p-4 rounded-xl mt-4 animate-pulse h-24 w-full" />;
  }

  return (
    <div className="bg-gradient-to-r from-[#111] to-[#1a0a0a] border border-[#DC143C]/30 p-4 rounded-xl mt-4 relative overflow-hidden w-full">
      <div className="absolute top-0 right-0 p-2 opacity-10">
        <Briefcase className="w-16 h-16 text-[#DC143C]" />
      </div>
      <div className="flex items-start gap-4 relative z-10">
        <div className="bg-[#DC143C]/20 p-3 rounded-full shrink-0 mt-1">
          <Zap className="w-6 h-6 text-[#DC143C]" />
        </div>
        <div>
          <h4 className="text-[12px] uppercase font-black tracking-widest text-[#DC143C] mb-2">{tr('Porada Eksperta AI', 'KI-Expertenrat')}</h4>
          <p className="text-white/90 text-sm leading-relaxed">{tip}</p>
        </div>
      </div>
    </div>
  );
};

export type CurrencyCode = 'PLN' | 'EUR' | 'USD' | 'GBP';

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  rate: number;
  label: string;
  name: string;
}

export const CURRENCY_MAP: Record<CurrencyCode, CurrencyConfig> = {
  PLN: { code: 'PLN', symbol: 'zł', rate: 1.0, label: 'PLN (zł)', name: 'Złoty polski' },
  EUR: { code: 'EUR', symbol: '€', rate: 0.235, label: 'EUR (€)', name: 'Euro' },
  USD: { code: 'USD', symbol: '$', rate: 0.253, label: 'USD ($)', name: 'Dolar amerykański' },
  GBP: { code: 'GBP', symbol: '£', rate: 0.198, label: 'GBP (£)', name: 'Funt brytyjski' }
};

export const getLocalizedCurrencyMap = (lang: Language): Record<CurrencyCode, CurrencyConfig> => ({
  PLN: { ...CURRENCY_MAP.PLN, name: lang === 'de' ? 'Polnischer Złoty' : 'Złoty polski' },
  EUR: { ...CURRENCY_MAP.EUR, name: 'Euro' },
  USD: { ...CURRENCY_MAP.USD, name: lang === 'de' ? 'US-Dollar' : 'Dolar amerykański' },
  GBP: { ...CURRENCY_MAP.GBP, name: lang === 'de' ? 'Britisches Pfund' : 'Funt brytyjski' }
});

import { recordCalculationVisit } from '../lib/userSessionState';

export function LoanCalculator() {
  const navigate = useNavigate();
  const { isBrowserMode } = useViewMode();
  const { language, tr, locale } = useLanguage();

  const savedCalcState = useMemo(() => {
    try {
      const raw = localStorage.getItem('rf24_loan_calc_state');
      if (raw) {
        const parsed = JSON.parse(raw);
        const hasRealChange = Boolean(
          parsed.userModified === true ||
          parsed.step > 0 ||
          parsed.quizStep > 0 ||
          (parsed.sliderAmount && parsed.sliderAmount !== 25000) ||
          (parsed.sliderMonths && parsed.sliderMonths !== 36)
        );
        return {
          step: typeof parsed.step === 'number' ? parsed.step : 0,
          quizStep: typeof parsed.quizStep === 'number' ? parsed.quizStep : 0,
          sliderAmount: typeof parsed.sliderAmount === 'number' ? parsed.sliderAmount : null,
          sliderMonths: typeof parsed.sliderMonths === 'number' ? parsed.sliderMonths : null,
          sliderRate: typeof parsed.sliderRate === 'number' ? parsed.sliderRate : 9.8,
          selectedCurrency: (parsed.selectedCurrency as CurrencyCode) || 'PLN',
          costBreakdownView: (parsed.costBreakdownView as 'monthly' | 'yearly' | 'total') || 'monthly',
          updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : 0,
          isRestored: hasRealChange
        };
      }
    } catch {}
    return null;
  }, []);

  const [step, setStep] = useState<number>(savedCalcState?.step ?? 0);
  const [quizStep, setQuizStep] = useState<number>(savedCalcState?.quizStep ?? 0);
  const [selectedCurrency, setSelectedCurrency] = useState<CurrencyCode>(savedCalcState?.selectedCurrency ?? 'PLN');
  const [costBreakdownView, setCostBreakdownView] = useState<'monthly' | 'yearly' | 'total'>(savedCalcState?.costBreakdownView ?? 'monthly');
  const [showAmortizationTable, setShowAmortizationTable] = useState(false);
  const [showRestoredNotice, setShowRestoredNotice] = useState<boolean>(Boolean(savedCalcState?.isRestored));

  // Interactive Slider State for Real-Time Recalculations & Line Chart
  const [sliderAmount, setSliderAmount] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search).get('amount');
      const parsed = p ? Number(p) : NaN;
      if (Number.isFinite(parsed) && parsed >= 1000 && parsed <= 500000) return parsed;
    }
    if (savedCalcState?.sliderAmount) return savedCalcState.sliderAmount;
    const saved = loadFromLocalStorage('quizData');
    if (saved?.rawAmount) return Number(saved.rawAmount);
    if (saved?.amount === 'small') return 3000;
    if (saved?.amount === 'medium') return 6500;
    if (saved?.amount === 'big') return 30000;
    if (saved?.amount === 'huge') return 75000;
    return 25000;
  });

  const [sliderMonths, setSliderMonths] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search).get('period');
      const parsed = p ? Number(p) : NaN;
      if (Number.isFinite(parsed) && parsed >= 3 && parsed <= 180) return parsed;
    }
    if (savedCalcState?.sliderMonths) return savedCalcState.sliderMonths;
    const saved = loadFromLocalStorage('quizData');
    if (saved?.rawPeriod) return Number(saved.rawPeriod);
    if (saved?.period === 'short') return 12;
    if (saved?.period === 'medium') return 24;
    if (saved?.period === 'long') return 60;
    if (saved?.period === 'verylong') return 120;
    return 36;
  });

  const [sliderRate, setSliderRate] = useState<number>(savedCalcState?.sliderRate ?? 9.8);
  const [chartMetricMode, setChartMetricMode] = useState<'balance' | 'monthly'>('balance');

  const handleResetLoanDefaults = () => {
    setStep(0);
    setQuizStep(0);
    setSliderAmount(25000);
    setSliderMonths(36);
    setSliderRate(9.8);
    setSelectedCurrency('PLN');
    setShowRestoredNotice(false);
    setHasReturningAttempt(false);
    setHadPreviousErrors(false);
    setLastAttemptTime('');
    setLastAttemptProgress(0);
    try {
      localStorage.removeItem('rf24_loan_calc_state');
      localStorage.removeItem('rf24_last_attempt_state');
      localStorage.removeItem('rf24_loan_had_errors');
      localStorage.removeItem('quizData');
    } catch {}
  };

  const [quizData, setQuizData] = useState<Record<string, any>>(() => {
    const base = loadFromLocalStorage('quizData') || {
      goal: '',
      amount: '',
      period: '',
      score: '',
      employment: '',
      income: '',
      email: '',
      phone: '',
      firstName: '',
      excludedBank: []
    };
    if (typeof window !== 'undefined') {
      const urlGoal = new URLSearchParams(window.location.search).get('goal');
      if (urlGoal && ['cash', 'house', 'account', 'savings', 'debt', 'car', 'business', 'insurance'].includes(urlGoal)) {
        return { ...base, goal: urlGoal };
      }
    }
    return base;
  });
  const [loadingText, setLoadingText] = useState('Analiza danych...');
  const [bestOffer, setBestOffer] = useState<any | null>(null);
  const [allOffers, setAllOffers] = useState<M2MOffer[]>([]);
  const [downsellData, setDownsellData] = useState<any>(null);
  const [excludedBanks, setExcludedBanks] = useState<string[]>([]);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [filterBank, setFilterBank] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiOffer, setAiOffer] = useState<any>(null);
  const [faqAnswers, setFaqAnswers] = useState<Record<string, string>>({});
  const [loadingFaq, setLoadingFaq] = useState<string | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [nameError, setNameError] = useState('');
  const [slideIndex, setSlideIndex] = useState(0);
  const [showFaqModal, setShowFaqModal] = useState(false);
  const [showComparisonModal, setShowComparisonModal] = useState(false);
  const [expandedFaq, setExpandedFaq] = useState<string | null>(null);
  const [comparedOffers, setComparedOffers] = useState<M2MOffer[]>([]);
  const [savedSimulation, setSavedSimulation] = useState<any>(() => loadFromLocalStorage('savedSimulation') || null);

  // Stan ostatniej próby — pokazywany WYŁĄCZNIE dla powracających klientów z realną wcześniejszą próbą
  const initialRealAttempt = useMemo(() => {
    try {
      const saved = localStorage.getItem('rf24_last_attempt_state');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (
          parsed?.isRealAttempt === true &&
          typeof parsed.time === 'string' &&
          parsed.time.length > 0 &&
          typeof parsed.lastUpdated === 'number' &&
          parsed.lastUpdated > 0
        ) {
          return {
            hasAttempt: true,
            time: parsed.time as string,
            progress: typeof parsed.progressPercent === 'number' ? parsed.progressPercent : 0,
            hadErrors: parsed.hasErrors === true
          };
        }
      }
    } catch {}

    const hasSavedErrors = (() => {
      try {
        return localStorage.getItem('rf24_loan_had_errors') === 'true';
      } catch {
        return false;
      }
    })();

    const hasSavedSim = Boolean(loadFromLocalStorage('savedSimulation'));

    if (hasSavedErrors || savedCalcState?.isRestored || hasSavedSim) {
      const fallbackTimestamp = savedCalcState?.updatedAt
        ? new Date(savedCalcState.updatedAt).toLocaleTimeString(locale)
        : '';
      return {
        hasAttempt: true,
        time: fallbackTimestamp,
        progress: savedCalcState?.step && savedCalcState.step >= 3 ? 100 : savedCalcState?.quizStep ? Math.min(90, 20 + savedCalcState.quizStep * 15) : 35,
        hadErrors: hasSavedErrors
      };
    }

    return {
      hasAttempt: false,
      time: '',
      progress: 0,
      hadErrors: false
    };
  }, []); // celowo oceniane tylko raz przy wejściu klienta (powracający vs nowy)

  const [hasReturningAttempt, setHasReturningAttempt] = useState<boolean>(initialRealAttempt.hasAttempt);
  const [hadPreviousErrors, setHadPreviousErrors] = useState<boolean>(initialRealAttempt.hadErrors);
  const [lastAttemptTime, setLastAttemptTime] = useState<string>(initialRealAttempt.time);
  const [lastAttemptProgress, setLastAttemptProgress] = useState<number>(initialRealAttempt.progress);

  const hasMountedCalcRef = useRef(false);
  const initialSnapshotRef = useRef({
    step,
    quizStep,
    sliderAmount,
    sliderMonths,
    sliderRate,
    selectedCurrency,
    costBreakdownView
  });

  // Dynamiczne sprawdzanie czy parametry mają błędy
  const loanErrors = useMemo(() => {
    const errs: string[] = [];
    if (sliderAmount < 2000) errs.push(tr('Kwota kredytu nie może być niższa niż 2 000 zł', 'Der Kreditbetrag darf 2.000 PLN nicht unterschreiten'));
    if (sliderAmount > 250000) errs.push(tr('Kwota kredytu przekracza limit 250 000 zł', 'Der Kreditbetrag überschreitet das Limit von 250.000 PLN'));
    if (sliderMonths < 6) errs.push(tr('Okres spłaty musi wynosić minimum 6 miesięcy', 'Die Laufzeit muss mindestens 6 Monate betragen'));
    if (sliderMonths > 120) errs.push(tr('Maksymalny okres spłaty to 120 miesięcy', 'Die maximale Laufzeit beträgt 120 Monate'));
    if (emailError) errs.push(emailError);
    if (phoneError) errs.push(phoneError);
    if (nameError) errs.push(nameError);
    return errs;
  }, [sliderAmount, sliderMonths, emailError, phoneError, nameError, tr]);

  const hasLoanErrors = loanErrors.length > 0;
  // Przycisk ponawiania próby jest dostępny TYLKO wtedy, gdy błędy zostały poprawione
  const isLoanErrorFixed = hadPreviousErrors && !hasLoanErrors;

  // Funkcja ponawiania ostatniej próby
  const handleRetryAttempt = () => {
    if (!isLoanErrorFixed) return;
    const nowTime = new Date().toLocaleTimeString(locale);
    setLastAttemptTime(nowTime);
    setLastAttemptProgress(100);
    setHadPreviousErrors(false);
    try {
      localStorage.setItem('rf24_loan_had_errors', 'false');
      localStorage.setItem('rf24_last_attempt_state', JSON.stringify({
        time: nowTime,
        progressPercent: 100,
        hasErrors: false,
        errorsFixed: true,
        isRealAttempt: true,
        lastUpdated: Date.now()
      }));
    } catch {}

    // Wymuszenie ponownego przeliczenia raty i odświeżenia ofert
    setIsCalculating(true);
    setTimeout(() => {
      setIsCalculating(false);
    }, 450);
  };
  const [showSavedComparison, setShowSavedComparison] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [protocolStatus, setProtocolStatus] = useState<{
    unlocked: boolean;
    email?: string;
    lossTier?: string;
  }>(() => {
    try {
      const unlocked = localStorage.getItem('protocol_unlocked') === 'true';
      const email = localStorage.getItem('protocol_email') || undefined;
      const lossTier = localStorage.getItem('protocol_loss_tier') || undefined;
      return { unlocked, email, lossTier };
    } catch {
      return { unlocked: false };
    }
  });

  const generateTextReport = () => {
    const principal = quizData.amount === 'small' ? 3000 : quizData.amount === 'medium' ? 6500 : quizData.amount === 'big' ? 30000 : 75000;
    const months = quizData.period === 'short' ? 12 : quizData.period === 'medium' ? 24 : quizData.period === 'long' ? 60 : 120;
    const visibleOffers = allOffers.filter(o => !excludedBanks.includes(o.name || ''));
    
    const goalMap: Record<string, string> = {
      cash: tr('Szybka gotówka', 'Schnellkredit'),
      consolidation: tr('Konsolidacja kredytów', 'Kreditumschuldung'),
      card: tr('Karta kredytowa', 'Kreditkarte'),
      payoff: tr('Spłata zadłużeń', 'Schuldentilgung'),
      house: tr('Kredyt hipoteczny', 'Baufinanzierung'),
      account: tr('Konto bankowe', 'Girokonto'),
      savings: tr('Oszczędzanie', 'Sparen'),
      debt: tr('Zmniejsz raty', 'Raten senken'),
      car: tr('Kredyt samochodowy', 'Autokredit'),
      business: tr('Kredyt firmowy', 'Geschäftskredit'),
      insurance: tr('Ubezpieczenia', 'Versicherungen')
    };

    let report = `=========================================\n`;
    report += language === 'de'
      ? `   FINANZBERICHT - KREDIT / UMSCHULDUNG\n`
      : `   RAPORT FINANSOWY - KREDYT / KONSOLIDACJA\n`;
    report += `=========================================\n`;
    report += `${tr('Data wygenerowania', 'Erstellungsdatum')}: ${new Date().toLocaleDateString(locale)} ${new Date().toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}\n`;
    if (quizData.firstName) report += `${tr('Wnioskodawca', 'Antragsteller')}: ${quizData.firstName}\n`;
    report += `\n`;

    report += language === 'de' ? `--- SIMULATIONSPARAMETER ---\n` : `--- PARAMETRY SYMULACJI ---\n`;
    report += `• ${tr('Cel finansowy', 'Finanzierungsziel')}: ${goalMap[quizData.goal] || quizData.goal || tr('Kredyt', 'Kredit')}\n`;
    report += `• ${tr('Kwota wnioskowana', 'Beantragter Betrag')}: ${principal.toLocaleString(locale)} PLN\n`;
    report += `• ${tr('Okres spłaty', 'Laufzeit')}: ${months} ${tr('miesięcy', 'Monate')} (${(months / 12).toFixed(1)} ${tr('lat', 'Jahre')})\n`;
    if (quizData.score) {
      const scoreLabel = quizData.score === 'good'
        ? tr('Dobra (bez opóźnień)', 'Gut (keine Verzögerungen)')
        : (quizData.score === 'mid' || quizData.score === 'medium')
        ? tr('Przeciętna', 'Durchschnittlich')
        : tr('Wymaga poprawy', 'Verbesserungsbedarf');
      report += `• ${tr('Ocena BIK', 'Bonitätsbewertung (BIK)')}: ${scoreLabel}\n`;
    }
    report += `\n`;

    if (aiOffer) {
      const rrsoStr = aiOffer.rrso || "10%";
      const rrsoVal = parseFloat(rrsoStr.replace(',', '.').replace('%', '')) || 10;
      const monthlyRate = rrsoVal / 100 / 12;
      const estimatedPayment = (principal * monthlyRate) / (1 - Math.pow(1 + monthlyRate, -months));
      const totalCost = estimatedPayment * months;

      report += language === 'de' ? `--- KI-EMPFOHLENES ANGEBOT ---\n` : `--- REKOMENDOWANA OFERTA AI ---\n`;
      report += `• ${tr('Bank', 'Bank')}: ${aiOffer.name}\n`;
      report += `• ${tr('Oprocentowanie RRSO', 'Effektiver Jahreszins')}: ${rrsoStr}\n`;
      report += `• ${tr('Szacowana rata miesięczna', 'Geschätzte Monatsrate')}: ${estimatedPayment.toFixed(2)} PLN/${tr('mc', 'Monat')}\n`;
      report += `• ${tr('Całkowity koszt spłaty', 'Gesamtrückzahlung')}: ${totalCost.toFixed(2)} PLN\n`;
      if (aiOffer.description) report += `• ${tr('Dlaczego ten bank', 'Warum diese Bank')}: ${aiOffer.description}\n`;
      report += `\n`;
    }

    if (visibleOffers.length > 0) {
      report += language === 'de' ? `--- TOP 3 ALTERNATIVANGEBOTE ---\n` : `--- TOP 3 OFERTY ALTERNATYWNE ---\n`;
      visibleOffers.slice(0, 3).forEach((offer, idx) => {
        report += `${idx + 1}. ${offer.name}\n`;
        const rrsoVal = (offer as any).rrso;
        if (rrsoVal) report += `   • ${tr('RRSO', 'Eff. Zins')}: ${rrsoVal}\n`;
        if (offer.features && offer.features.length > 0) {
          report += `   • ${tr('Cechy', 'Merkmale')}: ${offer.features.slice(0, 3).join(', ')}\n`;
        }
      });
      report += `\n`;
    }

    report += language === 'de' ? `--- EMPFEHLUNGEN & NÄCHSTE SCHRITTE ---\n` : `--- REKOMENDACJE I KOLEJNE KROKI ---\n`;
    report += language === 'de'
      ? `1. Überprüfen Sie Ihre vorläufige Bonitätsbewertung (BIK/SCHUFA).\n2. Bereiten Sie Kontoauszüge der letzten 3 Monate vor.\n3. Senden Sie den Bericht an den KI-Berater für weitere Optimierungstipps.\n`
      : `1. Zweryfikuj wstępną ocenę punktową w BIK.\n2. Przygotuj wyciągi bankowe z ostatnich 3 miesięcy.\n3. Wyślij raport do Doradcy AI, aby uzyskać dodatkowe porady optymalizacyjne.\n`;
    report += `=========================================\n`;

    return report;
  };

  const allPossibleQuestions = getQuizQuestions(quizData, language);
  const currentQuestions = allPossibleQuestions.filter(q => !(q as any).condition || (q as any).condition(quizData));

  useEffect(() => {
    saveToLocalStorage('quizData', quizData);
    notifyPreferencesUpdated();
    if (quizData.rawAmount) {
      setSliderAmount(Number(quizData.rawAmount));
    } else if (quizData.amount) {
      const mapped = quizData.amount === 'small' ? 3000 : quizData.amount === 'medium' ? 6500 : quizData.amount === 'big' ? 30000 : 75000;
      setSliderAmount(mapped);
    }
    if (quizData.rawPeriod) {
      setSliderMonths(Number(quizData.rawPeriod));
    } else if (quizData.period) {
      const mapped = quizData.period === 'short' ? 12 : quizData.period === 'medium' ? 24 : quizData.period === 'long' ? 60 : 120;
      setSliderMonths(mapped);
    }
  }, [quizData]);

  useEffect(() => {
    const interval = setInterval(() => {
      setSlideIndex(prev => (prev + 1) % 3);
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  const handleOptionSelect = async (value: string) => {
    const currentQuestion = currentQuestions[quizStep];
    
    // Jeśli wybrano "Hipoteka", przejdź do symulatora hipoteki
    if (currentQuestion.id === 'goal' && value === 'house') {
      navigate('/mortgage');
      return;
    }

    const newData = { ...quizData, [currentQuestion.id]: value };
    setQuizData(newData);

    // Re-calculate questions based on new data to see if next steps changed
    const nextPossibleQuestions = allPossibleQuestions.filter(q => !(q as any).condition || (q as any).condition(newData));

    // Jeśli użytkownik przyszedł z szybkiego kalkulatora z Home i ma już wybraną kwotę oraz okres:
    if (currentQuestion.id === 'goal' && quizData.fromHomeQuickCalc && newData.amount && newData.period) {
      newData.fromHomeQuickCalc = false;
      setQuizData(newData);
      const amountIdx = nextPossibleQuestions.findIndex(q => q.id === 'amount');
      const periodIdx = nextPossibleQuestions.findIndex(q => q.id === 'period');
      const maxIdx = Math.max(amountIdx, periodIdx);
      if (maxIdx !== -1 && maxIdx + 1 < nextPossibleQuestions.length) {
        setQuizStep(maxIdx + 1);
        return;
      }
    }

    if (quizStep < nextPossibleQuestions.length - 1) {
      setQuizStep(quizStep + 1);
    } else {
      // Add contact info step before submitting
      setStep(6); 
    }
  };

  useEffect(() => {
    if (step === 7 && downsellData && downsellData.url) {
      const timer = setTimeout(() => {
        window.location.href = downsellData.url;
      }, 2500);
      return () => clearTimeout(timer);
    }
  }, [step, downsellData]);

  // Zapis realnej próby kalkulatora dopiero po faktycznej interakcji klienta (nie zapisujemy domyślnych wartości na starcie)
  useEffect(() => {
    if (!hasMountedCalcRef.current) {
      hasMountedCalcRef.current = true;
      return;
    }

    const init = initialSnapshotRef.current;
    const userModified =
      step !== init.step ||
      quizStep !== init.quizStep ||
      sliderAmount !== init.sliderAmount ||
      sliderMonths !== init.sliderMonths ||
      sliderRate !== init.sliderRate ||
      selectedCurrency !== init.selectedCurrency ||
      costBreakdownView !== init.costBreakdownView;

    if (!userModified && !hasReturningAttempt) {
      return;
    }

    const now = Date.now();
    const nowTime = new Date(now).toLocaleTimeString(locale);
    const computedProgress = step >= 3 ? 100 : quizStep > 0 ? Math.min(90, 20 + quizStep * 15) : 35;

    try {
      localStorage.setItem('rf24_loan_calc_state', JSON.stringify({
        step,
        quizStep,
        sliderAmount,
        sliderMonths,
        sliderRate,
        selectedCurrency,
        costBreakdownView,
        userModified: true,
        updatedAt: now
      }));

      if (userModified) {
        if (hasLoanErrors) {
          localStorage.setItem('rf24_loan_had_errors', 'true');
          setHadPreviousErrors(true);
        }
        localStorage.setItem('rf24_last_attempt_state', JSON.stringify({
          time: nowTime,
          progressPercent: computedProgress,
          hasErrors: hasLoanErrors,
          errorsFixed: hadPreviousErrors && !hasLoanErrors,
          isRealAttempt: true,
          lastUpdated: now
        }));
        setLastAttemptTime(nowTime);
        setLastAttemptProgress(computedProgress);
      }

      recordCalculationVisit({
        route: '/loan',
        title: tr('Kalkulator Kredytu Gotówkowego', 'Ratenkredit-Rechner'),
        badge: tr('Kredyt', 'Kredit'),
        summary: `${sliderAmount.toLocaleString(locale)} ${selectedCurrency} • ${sliderMonths} ${tr('mies.', 'Mon.')} • ${tr('stopa', 'Zins')} ${sliderRate}%`,
        updatedAt: now
      });
    } catch {}
  }, [step, quizStep, sliderAmount, sliderMonths, sliderRate, selectedCurrency, costBreakdownView, hasLoanErrors, hadPreviousErrors, hasReturningAttempt, tr, locale]);

  // Jeśli powracający klient wchodzi na step === 3 (wyniki) a oferty jeszcze nie zostały pobrane w tej sesji
  useEffect(() => {
    if (step === 3 && allOffers.length === 0) {
      fetchOffersFromApi(quizData).then(data => {
        if (Array.isArray(data) && data.length > 0) {
          setAllOffers(data);
          setBestOffer(data[0]);
        }
      }).catch(() => {});
      getAiRecommendedOffers(quizData).then(rec => {
        if (rec) setAiOffer(rec);
      }).catch(() => {});
    }
  }, [step, allOffers.length, quizData]);

  const [shouldFetchOffers, setShouldFetchOffers] = useState(false);

  useEffect(() => {
    if (step === 2 && shouldFetchOffers) {
      const fetchAllData = async () => {
        setShouldFetchOffers(false);
        const attribution = readContentAttribution();
        
        // Zapis leada do backendu /api/leads
        if (quizData.email) {
          fetch('/api/leads', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              email: quizData.email,
              source: 'loan_calculator',
              metadata: {
                phone: quizData.phone,
                first_name: quizData.firstName,
                amount: quizData.amount,
                periodMonths: quizData.periodMonths,
                goal: quizData.goal,
                attribution
              }
            })
          }).catch(() => {});
        }

        const fetchAiAndOffers = async () => {
          try {
            const aiPromise = getAiRecommendedOffers(quizData);
            const offersPromise = fetchOffersFromApi(quizData) as any;
            
            const [recommendations, offersData] = await Promise.all([aiPromise, offersPromise]);
            setAiOffer(recommendations);
            return offersData;
          } catch (error) {
            console.error('Error in fetching data:', error);
            return null;
          } finally {
            setIsAiLoading(false);
            setIsCalculating(false);
          }
        };

        const [offersData] = await Promise.all([
          fetchAiAndOffers(),
          new Promise(resolve => setTimeout(resolve, 4000))
        ]);

        if (quizData.goal === 'business') {
          if (offersData && !Array.isArray(offersData) && offersData.status === 'downsell') {
            setDownsellData(offersData);
            setStep(7);
          } else {
            setAllOffers(offersData || []);
            setStep(5);
          }
          return;
        }

        if (offersData && !Array.isArray(offersData) && offersData.status === 'downsell') {
          setDownsellData(offersData);
          setStep(7);
        } else if (offersData && Array.isArray(offersData) && offersData.length > 0) {
          setBestOffer(offersData[0]);
          setAllOffers(offersData);
          setStep(3);
        } else {
          setStep(4);
        }
      };

      fetchAllData();
    }
  }, [step, shouldFetchOffers, quizData]);

  const getLoanOfferHref = (offerId?: string, directUrl?: string) => {
    const attribution = readContentAttribution();
    const sourceTag = buildSourceTag(attribution);
    const cleanId = offerId?.trim();
    if (cleanId) {
      return buildTrackedPath(`/api/go?offerId=${encodeURIComponent(cleanId)}&source=${encodeURIComponent(sourceTag || 'loan')}`, attribution);
    }
    const rawUrl = directUrl?.trim();
    if (rawUrl && (/^https?:\/\//i.test(rawUrl) || rawUrl.startsWith('/api/go'))) {
      return rawUrl.startsWith('/api/go') ? buildTrackedPath(rawUrl, attribution) : rawUrl;
    }
    return '#';
  };

  const submitQuiz = async (finalData: Record<string, any>) => {
    setIsCalculating(true);
    setIsAiLoading(true);
    setStep(2);
    setShouldFetchOffers(true);
  };

  const saveSimulation = () => {
    const now = Date.now();
    const nowTime = new Date(now).toLocaleTimeString(locale);
    const simulationData = {
      quizData,
      bestOffer,
      allOffers,
      aiOffer,
      date: new Date(now).toISOString()
    };
    setSavedSimulation(simulationData);
    saveToLocalStorage('savedSimulation', simulationData);
    try {
      localStorage.setItem('rf24_last_attempt_state', JSON.stringify({
        time: nowTime,
        progressPercent: 100,
        hasErrors: false,
        errorsFixed: false,
        isRealAttempt: true,
        lastUpdated: now
      }));
      setLastAttemptTime(nowTime);
      setLastAttemptProgress(100);
    } catch {}
  };

  const fetchAnswer = async (question: string) => {
    if (expandedFaq === question) {
      setExpandedFaq(null);
      return;
    }
    setExpandedFaq(question);

    if (faqAnswers[question]) return;
    setLoadingFaq(question);
    try {
      const prompt = language === 'de'
        ? `Antworte kurz und präzise auf Deutsch auf die Frage: ${question}`
        : `Odpowiedz krótko i konkretnie na pytanie: ${question}`;
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          history: [],
          lang: language,
          message: prompt
        })
      });
      if (!response.ok) throw new Error('Network error');
      const data = await response.json();
      setFaqAnswers(prev => ({ ...prev, [question]: data.text || tr('Brak odpowiedzi.', 'Keine Antwort verfügbar.') }));
    } catch (error) {
      console.error("Error fetching FAQ:", error);
      setFaqAnswers(prev => ({ ...prev, [question]: tr('Wystąpił błąd pobierania odpowiedzi.', 'Fehler beim Laden der Antwort.') }));
    } finally {
      setLoadingFaq(null);
    }
  };

  const toggleCompare = (offer: M2MOffer) => {
    setComparedOffers(prev => {
      if (prev.find(o => o.id === offer.id)) {
        return prev.filter(o => o.id !== offer.id);
      }
      if (prev.length >= 2) return prev;
      return [...prev, offer];
    });
  };

  const reset = () => {
    setStep(0);
    setQuizStep(0);
    setQuizData({ 
      goal: '', 
      amount: '', 
      period: '', 
      score: '', 
      employment: '',
      income: '',
      accountFilter: '', 
      insuranceType: '', 
      businessType: '',
      savingsType: '',
      excludedBank: [],
      firstName: '',
      email: '',
      phone: ''
    });
    setBestOffer(null);
    setAllOffers([]);
    setExcludedBanks([]);
  };

  const getEpi = () => 'react_app';

  const handleContactSubmit = () => {
    setEmailError('');
    setPhoneError('');
    setNameError('');
    let hasError = false;

    // Name validation
    if (!quizData.firstName || quizData.firstName.trim().length < 2) {
      setNameError(tr('Imię jest wymagane', 'Vorname ist erforderlich'));
      hasError = true;
    }

    if (!hasError) {
      submitQuiz(quizData);
    }
  };

  const renderResultsStep = () => {
    const visibleOffers = allOffers.filter(o => !excludedBanks.includes(o.name || ''));
    const principal = sliderAmount;
    const months = sliderMonths;
    const annualInterestRate = sliderRate / 100;
    
    const monthlyRate = annualInterestRate / 12;
    const monthlyPayment = (principal * monthlyRate) / (1 - Math.pow(1 + monthlyRate, -months));
    const totalPayment = monthlyPayment * months;
    const totalInterest = Math.max(0, totalPayment - principal);
    const yearlyPayment = monthlyPayment * 12;
    const yearlyInterest = totalInterest / Math.max(1, months / 12);

    const localizedCurrencyMap = getLocalizedCurrencyMap(language);
    const currCfg = localizedCurrencyMap[selectedCurrency] || localizedCurrencyMap.PLN;

    const formatMoney = (valInPln: number, withSymbol: boolean = true) => {
      const converted = Math.round(valInPln * currCfg.rate);
      const str = converted.toLocaleString(locale);
      return withSymbol ? `${str} ${currCfg.symbol}` : str;
    };

    const yearsCount = Math.max(1, Math.ceil(months / 12));
    const scheduleItems = [];
    let remPrincipal = principal;

    for (let y = 1; y <= yearsCount; y++) {
      const mInYear = Math.min(12, months - (y - 1) * 12);
      let yearInterest = 0;
      let yearPrincipal = 0;
      for (let m = 1; m <= mInYear; m++) {
        const intPart = remPrincipal * monthlyRate;
        const princPart = monthlyPayment - intPart;
        yearInterest += intPart;
        yearPrincipal += princPart;
        remPrincipal = Math.max(0, remPrincipal - princPart);
      }
      scheduleItems.push({
        year: y,
        monthsCount: mInYear,
        instalmentsSum: yearPrincipal + yearInterest,
        principalPaid: yearPrincipal,
        interestPaid: yearInterest,
        remainingPrincipal: remPrincipal
      });
    }

    // Dynamic Amortization Line Data for Recharts LineChart
    const safeMonths = Math.max(1, months);
    const amortizationLineData = [];
    let lineRemaining = principal;
    let lineCumPrincipal = 0;
    let lineCumInterest = 0;

    amortizationLineData.push({
      month: 0,
      label: 'Start',
      periodLabel: tr('Miesiąc 0 (Wypłata środków)', 'Monat 0 (Auszahlung)'),
      remainingPrincipal: Math.round(principal * currCfg.rate),
      principalPaidCum: 0,
      interestPaidCum: 0,
      monthlyPayment: Math.round(monthlyPayment * currCfg.rate),
      monthlyInterest: 0,
      monthlyPrincipal: 0,
    });

    const sampleStep = safeMonths <= 24 ? 1 : safeMonths <= 60 ? 2 : safeMonths <= 96 ? 3 : 4;

    for (let m = 1; m <= safeMonths; m++) {
      const intPart = lineRemaining * monthlyRate;
      const princPart = monthlyPayment - intPart;
      lineRemaining = Math.max(0, lineRemaining - princPart);
      lineCumPrincipal += princPart;
      lineCumInterest += intPart;

      if (m % sampleStep === 0 || m === safeMonths) {
        amortizationLineData.push({
          month: m,
          label: m % 12 === 0 ? `${tr('R', 'J')}.${m / 12}` : `M${m}`,
          periodLabel: tr(`Miesiąc ${m} (Rok ${Math.ceil(m / 12)})`, `Monat ${m} (Jahr ${Math.ceil(m / 12)})`),
          remainingPrincipal: Math.round(lineRemaining * currCfg.rate),
          principalPaidCum: Math.round(Math.min(principal, lineCumPrincipal) * currCfg.rate),
          interestPaidCum: Math.round(lineCumInterest * currCfg.rate),
          monthlyPayment: Math.round(monthlyPayment * currCfg.rate),
          monthlyInterest: Math.round(intPart * currCfg.rate),
          monthlyPrincipal: Math.round(princPart * currCfg.rate),
        });
      }
    }

    const generatePdf = async () => {
      const { jsPDF } = await import('jspdf');
      const doc = new jsPDF();
      doc.setFontSize(18);
      doc.text(tr("Podsumowanie Raportu Finansowego", "Zusammenfassung des Finanzberichts"), 20, 20);
      
      doc.setFontSize(12);
      doc.text(`${tr('Cel', 'Ziel')}: ${quizData.goal}`, 20, 35);
      doc.text(`${tr('Szacowana kwota', 'Geschätzter Betrag')}: ${formatMoney(principal)} (${currCfg.code})`, 20, 42);
      doc.text(`${tr('Okres splaty', 'Laufzeit')}: ${months} ${tr('miesiecy', 'Monate')}`, 20, 49);
      doc.text(`${tr('Szacowana rata', 'Geschätzte Rate')}: ${formatMoney(monthlyPayment)} / ${tr('mc', 'Monat')}`, 20, 56);
      doc.text(`${tr('Calkowity koszt odsetek', 'Gesamte Zinskosten')}: ${formatMoney(totalInterest)}`, 20, 63);

      doc.setFontSize(14);
      doc.text(tr("Najlepsze dopasowane wyliczenia:", "Beste passende Berechnungen:"), 20, 75);
      
      doc.setFontSize(12);
      let yPos = 85;
      if (aiOffer) {
        doc.text(`[${tr('REKOMENDACJA AI', 'KI-EMPFEHLUNG')}] ${aiOffer.name}`, 20, yPos);
        doc.setFontSize(10);
        const rrsoStr = aiOffer.rrso || "9.8%";
        
        doc.text(`${tr('RRSO', 'Eff. Zins')}: ${rrsoStr} | ${tr('Szacowana rata', 'Geschätzte Rate')}: ${formatMoney(monthlyPayment)}/${tr('mc', 'Monat')}`, 20, yPos + 7);
        doc.text(`${tr('Calkowity koszt', 'Gesamtkosten')}: ${formatMoney(totalPayment)}`, 20, yPos + 14);
        
        const splitDescription = doc.splitTextToSize(`${tr('Powod', 'Begründung')}: ${aiOffer.description}`, 170);
        doc.text(splitDescription, 20, yPos + 21);
        doc.setFontSize(12);
        yPos += 25 + (splitDescription.length * 4);
      }

      visibleOffers.slice(0, 3).forEach((offer, idx) => {
        if (yPos > 260) {
          doc.addPage();
          yPos = 20;
        }
        doc.text(`${idx + 1}. ${offer.name}`, 20, yPos);
        doc.setFontSize(10);
        if (offer.features && offer.features.length > 0) {
          const splitAttr = doc.splitTextToSize(`${tr('Cechy', 'Merkmale')}: ${offer.features.slice(0, 4).join(', ')}`, 170);
          doc.text(splitAttr, 20, yPos + 7);
          yPos += (splitAttr.length * 4);
        }
        doc.setFontSize(12);
        yPos += 15;
      });

      doc.save(tr("raport_finansowy.pdf", "finanzbericht.pdf"));
    };
    
    const currentBestOffer = visibleOffers.length > 0 ? visibleOffers[0] : null;

    if (!aiOffer && visibleOffers.length === 0) {
      return (
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-4 animate-in fade-in duration-500 relative">
          <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} transition={{ type: "spring", stiffness: 400, damping: 17 }} 
            onClick={reset} 
            className="absolute top-0 left-4 flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-bold transition-all group"
          >
            <ArrowLeft className="w-4 h-4 text-[#DC143C] group-hover:-translate-x-1 transition-transform" />
            <span>{tr('Wstecz', 'Zurück')}</span>
          </motion.button>
          <HelpCircle className="w-12 h-12 text-white/20 mb-2" />
          <h3 className="text-lg font-bold text-white uppercase">{tr('Brak dostępnych ofert', 'Keine Angebote verfügbar')}</h3>
          <p className="text-white/60 text-sm">{tr('Przepraszamy, w tej chwili nie znaleźliśmy ofert dopasowanych do Twojego profilu. Spróbuj zmienić parametry wyszukiwania.', 'Entschuldigung, wir konnten derzeit keine passenden Angebote für Ihr Profil finden. Bitte ändern Sie Ihre Suchparameter.')}</p>
          <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} transition={{ type: "spring", stiffness: 400, damping: 17 }} onClick={reset} className="w-full py-4 bg-[#DC143C] text-white font-bold rounded-xl uppercase tracking-widest mt-4">
            {tr('Spróbuj ponownie', 'Erneut versuchen')}
          </motion.button>
        </div>
      );
    }

    const chartData = [
      ...(aiOffer ? [{ name: aiOffer.name || tr('AI Rekomendacja', 'KI-Empfehlung'), match: 98 }] : []),
      ...visibleOffers.slice(0, aiOffer ? 3 : 4).map((offer, index) => ({
        name: offer.name || `${tr('Oferta', 'Angebot')} ${index + 1}`,
        match: Math.max(70, 92 - index * 8 + Math.floor(Math.random() * 5)),
      }))
    ];

    return (
      <div className="flex-1 w-full max-w-5xl mx-auto space-y-6 animate-in zoom-in duration-500 p-2 sm:p-4 pb-12 relative">
        <div className="flex items-center justify-between mb-2 pt-2 gap-2 flex-wrap">
          <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} transition={{ type: "spring", stiffness: 400, damping: 17 }} 
            onClick={reset} 
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-zinc-900/90 hover:bg-[#DC143C]/20 border border-white/20 hover:border-[#DC143C]/50 text-white text-xs font-bold transition-all shadow-md group cursor-pointer"
            title={tr('Wróć do nowej kalkulacji', 'Zurück zur neuen Berechnung')}
          >
            <ArrowLeft className="w-4 h-4 text-[#DC143C] group-hover:-translate-x-1 transition-transform" />
            <span>{tr('Wstecz / Nowa kalkulacja', 'Zurück / Neue Berechnung')}</span>
          </motion.button>

          <div className="flex items-center gap-2 flex-wrap">
            {visibleOffers.length > 0 && (
               <button onClick={() => setShowReportModal(true)} className="flex items-center gap-1 text-[10px] uppercase font-black tracking-widest text-[#DC143C] hover:text-white transition-colors bg-[#DC143C]/10 px-3 py-1.5 rounded-full border border-[#DC143C]/30 shadow-[0_0_10px_rgba(220,20,60,0.2)] cursor-pointer">
                 <FileText className="w-3 h-3 text-[#DC143C]" /> {tr('Raport Tekstowy', 'Textbericht')}
               </button>
            )}
          {visibleOffers.length > 0 && (
             <button onClick={saveSimulation} className="flex items-center gap-1 text-[10px] uppercase font-black tracking-widest text-white hover:text-[#DC143C] transition-colors bg-white/5 px-3 py-1.5 rounded-full border border-white/10 cursor-pointer">
               <Bookmark className="w-3 h-3" /> {tr('Zapisz', 'Speichern')}
             </button>
          )}
          {savedSimulation && (
             <button onClick={() => setShowSavedComparison(true)} className="flex items-center gap-1 text-[10px] uppercase font-black tracking-widest text-[#DC143C] hover:text-white transition-colors bg-[#DC143C]/10 px-3 py-1.5 rounded-full border border-[#DC143C]/20 cursor-pointer">
               <ArrowLeftRight className="w-3 h-3" /> {tr('Porównaj z zapisaną', 'Mit gespeichertem vergleichen')}
             </button>
          )}
          {visibleOffers.length > 0 && (
             <button onClick={generatePdf} className="flex items-center gap-1 text-[10px] uppercase font-black tracking-widest text-white hover:text-[#DC143C] transition-colors bg-white/5 px-3 py-1.5 rounded-full border border-white/10 cursor-pointer">
               <Download className="w-3 h-3" /> PDF
             </button>
          )}
          {visibleOffers.length > 0 && (
            <button onClick={() => { setFilterBank(''); setShowFilterModal(true); }} className="text-[10px] uppercase font-black tracking-widest text-[#DC143C] hover:text-white transition-colors bg-[#DC143C]/5 px-3 py-1 rounded-full border border-[#DC143C]/20 cursor-pointer">
              {tr('Filtruj Wyniki', 'Ergebnisse filtern')}
            </button>
          )}
          </div>
        </div>

        {showRestoredNotice && (
          <div className="flex items-center justify-between p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs shadow-sm">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
              <span>
                {tr('Przywrócono Twoje ostatnie obliczenia kredytowe z poprzedniej wizyty', 'Ihre letzten Kreditberechnungen vom vorherigen Besuch wurden wiederhergestellt')}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleResetLoanDefaults}
                className="text-[11px] font-bold text-zinc-300 hover:text-white underline cursor-pointer"
              >
                {tr('Resetuj do domyślnych', 'Auf Standard zurücksetzen')}
              </button>
              <button
                onClick={() => setShowRestoredNotice(false)}
                className="text-zinc-400 hover:text-white text-xs px-1 cursor-pointer"
                title={tr('Ukryj', 'Ausblenden')}
              >
                ✕
              </button>
            </div>
          </div>
        )}

        {/* ========================================================
            DYNAMICZNY HARMONOGRAM SPŁAT ZE SUWAKAMI & WYKRESEM RECHARTS
            ======================================================== */}
        <div className="bg-[#121216] p-5 sm:p-6 rounded-2xl border border-white/[0.08] shadow-2xl relative overflow-hidden space-y-6">
          {/* Card Header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-white/[0.08]">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="p-1 rounded-md bg-[#DC143C]/10 text-[#DC143C] border border-[#DC143C]/20">
                  <SlidersHorizontal size={14} />
                </span>
                <span className="text-[11px] font-bold text-[#DC143C] uppercase tracking-wider">
                  {tr('Wykres Liniowy Harmonogramu Spłat (Recharts)', 'Liniendiagramm des Tilgungsplans (Recharts)')}
                </span>
              </div>
              <h3 className="text-lg sm:text-xl font-black text-white tracking-tight flex items-center gap-2">
                {tr('Harmonogram spłat kredytu – symulacja w czasie rzeczywistym', 'Kredit-Tilgungsplan – Echtzeit-Simulation')}
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                {tr('Przesuwaj suwaki poniżej: wykres liniowy, rata oraz całkowity koszt przeliczają się natychmiast na żywo.', 'Verschieben Sie die Regler unten: Liniendiagramm, Rate und Gesamtkosten werden sofort live neu berechnet.')}
              </p>
            </div>

            {/* Right: LastAttemptBar with Copy, Trash, Retry (active when errors fixed), Clock, % and Progress bar */}
            <div className="flex flex-col sm:items-end gap-3 shrink-0">
              {hasReturningAttempt && (
                <LastAttemptBar
                  initialTime={lastAttemptTime}
                  initialProgress={lastAttemptProgress}
                  hasErrors={hasLoanErrors}
                  errorsFixed={isLoanErrorFixed}
                  errorMessages={loanErrors}
                  onRetryAttempt={handleRetryAttempt}
                  onClearAttempt={handleResetLoanDefaults}
                  onCopyAttempt={() => {}}
                  className="w-full sm:w-auto"
                />
              )}

              {/* Chart Mode Switcher: Balance vs Monthly Payment */}
              <div className="flex items-center gap-1 bg-black/50 p-1 rounded-xl border border-white/[0.08] shrink-0 self-end">
                <button
                  onClick={() => setChartMetricMode('balance')}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    chartMetricMode === 'balance'
                      ? 'bg-[#DC143C] text-white shadow-sm'
                      : 'text-zinc-400 hover:text-white hover:bg-white/[0.06]'
                  }`}
                >
                  {tr('Krzywa Salda & Spłaty', 'Saldo- & Tilgungskurve')}
                </button>
                <button
                  onClick={() => setChartMetricMode('monthly')}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    chartMetricMode === 'monthly'
                      ? 'bg-[#DC143C] text-white shadow-sm'
                      : 'text-zinc-400 hover:text-white hover:bg-white/[0.06]'
                  }`}
                >
                  {tr('Część Raty (Kapitał/Odsetki)', 'Ratenanteil (Tilgung/Zins)')}
                </button>
              </div>
            </div>
          </div>

          {/* Sliders Grid: 3 Interactive Sliders */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 p-4 rounded-xl bg-black/40 border border-white/[0.05]">
            {/* Slider 1: Kwota Kredytu */}
            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs">
                <label htmlFor="loan-calc-amount-slider" className="font-semibold text-zinc-300 flex items-center gap-1.5">
                  <Banknote size={14} className="text-[#DC143C]" />
                  {tr('Kwota kredytu:', 'Kreditbetrag:')}
                </label>
                <span className="font-mono font-bold text-white text-sm bg-white/5 px-2 py-0.5 rounded border border-white/10">
                  <AnimatedNumber value={Math.round(sliderAmount * currCfg.rate)} /> {currCfg.symbol}
                </span>
              </div>
              <input
                id="loan-calc-amount-slider"
                type="range"
                min={2000}
                max={250000}
                step={1000}
                value={sliderAmount}
                onChange={(e) => setSliderAmount(Number(e.target.value))}
                className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-[#DC143C] glow-slider transition-all"
              />
              <div className="flex justify-between text-[10px] text-zinc-500 font-mono">
                <span>{(2000).toLocaleString(locale)} {currCfg.symbol}</span>
                <span>{(250000).toLocaleString(locale)} {currCfg.symbol}</span>
              </div>
              {/* Quick amount presets */}
              <div className="flex items-center gap-1 pt-1 flex-wrap">
                {[10000, 25000, 50000, 100000, 150000].map((amt) => (
                  <button
                    key={amt}
                    onClick={() => setSliderAmount(amt)}
                    className={`text-[9px] px-2 py-0.5 rounded-md font-mono transition-all cursor-pointer ${
                      sliderAmount === amt 
                        ? 'bg-[#DC143C] text-white font-bold' 
                        : 'bg-white/5 text-zinc-400 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    {amt >= 1000 ? `${amt / 1000}k` : amt}
                  </button>
                ))}
              </div>
            </div>

            {/* Slider 2: Okres Kredytowania */}
            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs">
                <label htmlFor="loan-calc-period-slider" className="font-semibold text-zinc-300 flex items-center gap-1.5">
                  <Calendar size={14} className="text-[#DC143C]" />
                  {tr('Okres spłaty:', 'Laufzeit:')}
                </label>
                <span className="font-mono font-bold text-white text-sm bg-white/5 px-2 py-0.5 rounded border border-white/10">
                  {sliderMonths} {tr('mc', 'Mon.')} <span className="text-[10px] text-zinc-400 font-normal">({(sliderMonths / 12).toFixed(1)} {tr('l.', 'J.')})</span>
                </span>
              </div>
              <input
                id="loan-calc-period-slider"
                type="range"
                min={6}
                max={120}
                step={6}
                value={sliderMonths}
                onChange={(e) => setSliderMonths(Number(e.target.value))}
                className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-[#DC143C] glow-slider transition-all"
              />
              <div className="flex justify-between text-[10px] text-zinc-500 font-mono">
                <span>6 {tr('mies. (0.5 r.)', 'Mon. (0,5 J.)')}</span>
                <span>120 {tr('mies. (10 lat)', 'Mon. (10 Jahre)')}</span>
              </div>
              {/* Quick period presets */}
              <div className="flex items-center gap-1 pt-1 flex-wrap">
                {[12, 24, 36, 60, 84, 120].map((m) => (
                  <button
                    key={m}
                    onClick={() => setSliderMonths(m)}
                    className={`text-[9px] px-2 py-0.5 rounded-md font-mono transition-all cursor-pointer ${
                      sliderMonths === m 
                        ? 'bg-[#DC143C] text-white font-bold' 
                        : 'bg-white/5 text-zinc-400 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    {m / 12 >= 1 ? `${m / 12}${tr('l.', 'J.')}` : `${m}m`}
                  </button>
                ))}
              </div>
            </div>

            {/* Slider 3: Oprocentowanie / RRSO */}
            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs">
                <label htmlFor="loan-calc-rate-slider" className="font-semibold text-zinc-300 flex items-center gap-1.5">
                  <Percent size={14} className="text-[#DC143C]" />
                  {tr('Oprocentowanie / RRSO:', 'Zinssatz / Eff. Jahreszins:')}
                </label>
                <span className="font-mono font-bold text-[#DC143C] text-sm bg-[#DC143C]/10 px-2 py-0.5 rounded border border-[#DC143C]/30">
                  {sliderRate.toFixed(1)}%
                </span>
              </div>
              <input
                id="loan-calc-rate-slider"
                type="range"
                min={4.0}
                max={20.0}
                step={0.1}
                value={sliderRate}
                onChange={(e) => setSliderRate(Number(e.target.value))}
                className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-[#DC143C] glow-slider transition-all"
              />
              <div className="flex justify-between text-[10px] text-zinc-500 font-mono">
                <span>4.0% ({tr('Niskie', 'Niedrig')})</span>
                <span>20.0% ({tr('Maks.', 'Max.')})</span>
              </div>
              {/* Quick rate presets */}
              <div className="flex items-center gap-1 pt-1 flex-wrap">
                {[
                  { label: '6.9%', val: 6.9 },
                  { label: tr('9.8% (śr.)', '9.8% (Ø)'), val: 9.8 },
                  { label: '12.5%', val: 12.5 },
                  { label: '16.9%', val: 16.9 }
                ].map((r) => (
                  <button
                    key={r.val}
                    onClick={() => setSliderRate(r.val)}
                    className={`text-[9px] px-2 py-0.5 rounded-md font-mono transition-all cursor-pointer ${
                      Math.abs(sliderRate - r.val) < 0.05
                        ? 'bg-[#DC143C] text-white font-bold' 
                        : 'bg-white/5 text-zinc-400 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Recharts LineChart Container */}
          <div className="w-full h-[320px] bg-black/30 p-3 sm:p-4 rounded-xl border border-white/[0.06] relative">
            <div className="flex items-center justify-between mb-2 px-1 text-[11px] text-zinc-400">
              <span className="font-medium flex items-center gap-1.5">
                <TrendingUp size={13} className="text-[#DC143C]" />
                {chartMetricMode === 'balance'
                  ? tr('Krzywa spłaty kapitału i narastania odsetek', 'Tilgungskurve und Zinsentwicklung')
                  : tr('Miesięczny rozkład raty: część kapitałowa vs odsetkowa', 'Monatliche Ratenaufteilung: Tilgungs- vs. Zinsanteil')}
              </span>
              <span className="font-mono text-[10px] text-zinc-500">
                {tr('Zakres osi X:', 'X-Achsen-Bereich:')} 0 – {months} {tr('mies.', 'Mon.')}
              </span>
            </div>

            <ResponsiveContainer width="100%" height="86%">
              <LineChart data={amortizationLineData} margin={{ top: 10, right: 15, left: -5, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.07)" vertical={false} />
                <XAxis 
                  dataKey="label" 
                  stroke="#ffffff50" 
                  fontSize={10} 
                  tickLine={false} 
                  axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
                />
                <YAxis 
                  stroke="#ffffff50" 
                  fontSize={10} 
                  tickLine={false} 
                  axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
                  width={55} 
                  tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} 
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#0d0d11', 
                    border: '1px solid rgba(255,255,255,0.15)', 
                    borderRadius: '12px', 
                    boxShadow: '0 12px 30px rgba(0,0,0,0.6)',
                    padding: '10px 14px'
                  }}
                  itemStyle={{ fontSize: '11px', padding: '1px 0' }}
                  labelStyle={{ color: '#fff', fontWeight: 'bold', fontSize: '11px', marginBottom: '6px' }}
                  formatter={(value: number, name: string) => [
                    `${value.toLocaleString(locale)} ${currCfg.symbol}`, 
                    name
                  ]}
                  labelFormatter={(label, payload) => {
                    const item = payload && payload[0]?.payload;
                    return item ? item.periodLabel : String(label);
                  }}
                />
                <Legend 
                  wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} 
                  iconType="circle"
                  iconSize={8}
                />
                {chartMetricMode === 'balance' ? (
                  <>
                    <Line 
                      type="monotone" 
                      dataKey="remainingPrincipal" 
                      name={tr('Pozostały kapitał do spłaty', 'Verbleibende Restschuld')} 
                      stroke="#DC143C" 
                      strokeWidth={3} 
                      dot={false}
                      activeDot={{ r: 6, fill: '#DC143C', stroke: '#fff', strokeWidth: 2 }} 
                    />
                    <Line 
                      type="monotone" 
                      dataKey="principalPaidCum" 
                      name={tr('Spłacony kapitał łącznie', 'Getilgtes Kapital gesamt')} 
                      stroke="#10B981" 
                      strokeWidth={2.5} 
                      dot={false}
                      activeDot={{ r: 6, fill: '#10B981', stroke: '#fff', strokeWidth: 2 }} 
                    />
                    <Line 
                      type="monotone" 
                      dataKey="interestPaidCum" 
                      name={tr('Skumulowane odsetki', 'Kumulierte Zinsen')} 
                      stroke="#F59E0B" 
                      strokeWidth={2} 
                      strokeDasharray="4 4" 
                      dot={false}
                      activeDot={{ r: 5, fill: '#F59E0B', stroke: '#fff', strokeWidth: 2 }} 
                    />
                  </>
                ) : (
                  <>
                    <Line 
                      type="monotone" 
                      dataKey="monthlyPayment" 
                      name={tr('Rata miesięczna łączna', 'Monatsrate gesamt')} 
                      stroke="#FFFFFF" 
                      strokeWidth={2.5} 
                      dot={false}
                      activeDot={{ r: 5, fill: '#FFFFFF', stroke: '#DC143C', strokeWidth: 2 }} 
                    />
                    <Line 
                      type="monotone" 
                      dataKey="monthlyPrincipal" 
                      name={tr('Część kapitałowa raty', 'Tilgungsanteil')} 
                      stroke="#10B981" 
                      strokeWidth={2} 
                      dot={false}
                      activeDot={{ r: 5, fill: '#10B981', stroke: '#fff', strokeWidth: 1.5 }} 
                    />
                    <Line 
                      type="monotone" 
                      dataKey="monthlyInterest" 
                      name={tr('Część odsetkowa raty', 'Zinsanteil')} 
                      stroke="#DC143C" 
                      strokeWidth={2} 
                      dot={false}
                      activeDot={{ r: 5, fill: '#DC143C', stroke: '#fff', strokeWidth: 1.5 }} 
                    />
                  </>
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Real-Time Live KPI Summary Ribbon */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
            <div className="p-3 rounded-xl bg-black/40 border border-white/[0.05]">
              <span className="text-[10px] text-zinc-400 uppercase tracking-wider block">{tr('Szacunkowa rata', 'Geschätzte Rate')}</span>
              <div className="text-base sm:text-lg font-black text-white font-mono mt-0.5">
                <AnimatedNumber value={Math.round(monthlyPayment * currCfg.rate)} /> {currCfg.symbol} <span className="text-[10px] font-sans text-zinc-400">/ {tr('mc', 'Mon.')}</span>
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[#DC143C]/10 border border-[#DC143C]/20">
              <span className="text-[10px] text-[#DC143C] uppercase tracking-wider block">{tr('Łączne odsetki', 'Gesamtzinsen')}</span>
              <div className="text-base sm:text-lg font-black text-white font-mono mt-0.5">
                <AnimatedNumber value={Math.round(totalInterest * currCfg.rate)} /> {currCfg.symbol}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-black/40 border border-white/[0.05]">
              <span className="text-[10px] text-zinc-400 uppercase tracking-wider block">{tr('Całkowita spłata', 'Gesamtrückzahlung')}</span>
              <div className="text-base sm:text-lg font-black text-white font-mono mt-0.5">
                <AnimatedNumber value={Math.round(totalPayment * currCfg.rate)} /> {currCfg.symbol}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-black/40 border border-white/[0.05]">
              <span className="text-[10px] text-zinc-400 uppercase tracking-wider block">{tr('Koszt kredytu', 'Kreditkosten')}</span>
              <div className="text-base sm:text-lg font-black text-[#F59E0B] font-mono mt-0.5">
                {principal > 0 ? ((totalInterest / principal) * 100).toFixed(1) : '0'}% <span className="text-[10px] font-sans text-zinc-400">{tr('kwoty', 'des Betrags')}</span>
              </div>
            </div>
          </div>
        </div>

        {/* ========================================================
            KOSZT ODSETKOWY & PRZEŁĄCZNIK WALUT (NOWA FUNKCJA)
            ======================================================== */}
        <div className="bg-[#121216] p-5 sm:p-6 rounded-2xl border border-white/[0.08] shadow-2xl relative overflow-hidden">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-white/[0.08]">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="p-1 rounded-md bg-[#DC143C]/10 text-[#DC143C] border border-[#DC143C]/20">
                  <Percent size={13} />
                </span>
                <span className="text-[11px] font-bold text-[#DC143C] uppercase tracking-wider">
                  {tr('Kalkulacja Odsetek & Kosztów Kredytu', 'Zins- & Kreditkostenberechnung')}
                </span>
              </div>
              <h3 className="text-lg sm:text-xl font-black text-white tracking-tight">
                {tr('Rozbicie kosztu finansowania', 'Aufschlüsselung der Finanzierungskosten')}
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                {tr('Przełączaj walutę oraz ujęcie miesięczne, roczne i całkowite.', 'Wechseln Sie zwischen Währung sowie monatlicher, jährlicher und Gesamtansicht.')}
              </p>
            </div>

            {/* Currency Selector & Period Controls */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2.5">
              {/* Currency pills */}
              <div className="flex items-center gap-1 bg-black/50 p-1 rounded-xl border border-white/[0.08]">
                {(Object.keys(localizedCurrencyMap) as CurrencyCode[]).map((cCode) => {
                  const item = localizedCurrencyMap[cCode];
                  const isActive = selectedCurrency === cCode;
                  return (
                    <button
                      key={cCode}
                      onClick={() => setSelectedCurrency(cCode)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        isActive
                          ? 'bg-[#DC143C] text-white shadow-sm'
                          : 'text-zinc-400 hover:text-white hover:bg-white/[0.06]'
                      }`}
                      title={item.name}
                    >
                      {item.code} ({item.symbol})
                    </button>
                  );
                })}
              </div>

              {/* Breakdown mode pills */}
              <div className="flex items-center gap-1 bg-black/50 p-1 rounded-xl border border-white/[0.08]">
                <button
                  onClick={() => setCostBreakdownView('monthly')}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    costBreakdownView === 'monthly'
                      ? 'bg-white/15 text-white'
                      : 'text-zinc-400 hover:text-white hover:bg-white/[0.06]'
                  }`}
                >
                  {tr('Miesięcznie', 'Monatlich')}
                </button>
                <button
                  onClick={() => setCostBreakdownView('yearly')}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    costBreakdownView === 'yearly'
                      ? 'bg-white/15 text-white'
                      : 'text-zinc-400 hover:text-white hover:bg-white/[0.06]'
                  }`}
                >
                  {tr('Rocznie', 'Jährlich')}
                </button>
                <button
                  onClick={() => setCostBreakdownView('total')}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    costBreakdownView === 'total'
                      ? 'bg-white/15 text-white'
                      : 'text-zinc-400 hover:text-white hover:bg-white/[0.06]'
                  }`}
                >
                  {tr('Całkowicie', 'Gesamt')}
                </button>
              </div>
            </div>
          </div>

          {/* 3 Metrics KPI Tiles */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-5 pb-5">
            <div className="p-4 rounded-xl bg-black/40 border border-white/[0.06] flex flex-col justify-between">
              <span className="text-[10px] text-zinc-400 uppercase font-semibold tracking-wider">
                {costBreakdownView === 'monthly'
                  ? tr('Rata miesięczna łączna', 'Gesamte Monatsrate')
                  : costBreakdownView === 'yearly'
                  ? tr('Roczna suma rat', 'Jährliche Ratensumme')
                  : tr('Całkowita kwota spłaty', 'Gesamtrückzahlung')}
              </span>
              <div className="text-xl sm:text-2xl font-black text-white mt-1.5 font-mono">
                {costBreakdownView === 'monthly' ? (
                  <>
                    <AnimatedNumber value={Math.round(monthlyPayment * currCfg.rate)} />
                    <span className="text-xs text-zinc-400 font-normal"> {currCfg.symbol} / {tr('mc', 'Mon.')}</span>
                  </>
                ) : costBreakdownView === 'yearly' ? (
                  <>
                    <AnimatedNumber value={Math.round(yearlyPayment * currCfg.rate)} />
                    <span className="text-xs text-zinc-400 font-normal"> {currCfg.symbol} / {tr('rok', 'Jahr')}</span>
                  </>
                ) : (
                  <>
                    <AnimatedNumber value={Math.round(totalPayment * currCfg.rate)} />
                    <span className="text-xs text-zinc-400 font-normal"> {currCfg.symbol}</span>
                  </>
                )}
              </div>
              <span className="text-[10px] text-zinc-500 mt-1">{tr('Kapitał + odsetki łącznie', 'Kapital + Zinsen gesamt')}</span>
            </div>

            <div className="p-4 rounded-xl bg-[#DC143C]/10 border border-[#DC143C]/20 flex flex-col justify-between">
              <span className="text-[10px] text-[#DC143C] uppercase font-semibold tracking-wider flex items-center gap-1">
                <Percent size={11} />
                {costBreakdownView === 'monthly'
                  ? tr('Koszt odsetek / miesiąc', 'Zinskosten / Monat')
                  : costBreakdownView === 'yearly'
                  ? tr('Roczny koszt odsetek', 'Jährliche Zinskosten')
                  : tr('Całkowity koszt odsetek', 'Gesamte Zinskosten')}
              </span>
              <div className="text-xl sm:text-2xl font-black text-white mt-1.5 font-mono">
                {costBreakdownView === 'monthly' ? (
                  <>
                    <AnimatedNumber value={Math.round((totalInterest / months) * currCfg.rate)} />
                    <span className="text-xs text-zinc-400 font-normal"> {currCfg.symbol} / {tr('mc', 'Mon.')}</span>
                  </>
                ) : costBreakdownView === 'yearly' ? (
                  <>
                    <AnimatedNumber value={Math.round(yearlyInterest * currCfg.rate)} />
                    <span className="text-xs text-zinc-400 font-normal"> {currCfg.symbol} / {tr('rok', 'Jahr')}</span>
                  </>
                ) : (
                  <>
                    <AnimatedNumber value={Math.round(totalInterest * currCfg.rate)} />
                    <span className="text-xs text-zinc-400 font-normal"> {currCfg.symbol}</span>
                  </>
                )}
              </div>
              <span className="text-[10px] text-zinc-400 mt-1">{tr('Średni koszt długu (~9.8%)', 'Durchschnittliche Kreditkosten (~9,8%)')}</span>
            </div>

            <div className="p-4 rounded-xl bg-black/40 border border-white/[0.06] flex flex-col justify-between">
              <span className="text-[10px] text-zinc-400 uppercase font-semibold tracking-wider">
                {costBreakdownView === 'monthly'
                  ? tr('Część kapitałowa / mc', 'Tilgungsanteil / Mon.')
                  : costBreakdownView === 'yearly'
                  ? tr('Roczny kapitał', 'Jährliche Tilgung')
                  : tr('Wypłacony kapitał netto', 'Ausgezahlter Nettobetrag')}
              </span>
              <div className="text-xl sm:text-2xl font-black text-white mt-1.5 font-mono">
                {costBreakdownView === 'monthly' ? (
                  <>
                    <AnimatedNumber value={Math.round((principal / months) * currCfg.rate)} />
                    <span className="text-xs text-zinc-400 font-normal"> {currCfg.symbol} / {tr('mc', 'Mon.')}</span>
                  </>
                ) : costBreakdownView === 'yearly' ? (
                  <>
                    <AnimatedNumber value={Math.round((principal / Math.max(1, months / 12)) * currCfg.rate)} />
                    <span className="text-xs text-zinc-400 font-normal"> {currCfg.symbol} / {tr('rok', 'Jahr')}</span>
                  </>
                ) : (
                  <>
                    <AnimatedNumber value={Math.round(principal * currCfg.rate)} />
                    <span className="text-xs text-zinc-400 font-normal"> {currCfg.symbol}</span>
                  </>
                )}
              </div>
              <span className="text-[10px] text-zinc-500 mt-1">{tr('Środki trafiające do dyspozycji', 'Frei verfügbarer Auszahlungsbetrag')}</span>
            </div>
          </div>

          {/* Visual Share Bar: Principal vs Interest */}
          <div className="p-4 rounded-xl bg-black/30 border border-white/[0.06] space-y-2">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 text-xs">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-zinc-400"></span>
                <span className="text-zinc-300 font-medium">{tr('Kapitał pożyczki:', 'Nettokreditbetrag:')}</span>
                <span className="text-white font-mono font-bold">{Math.round((principal / totalPayment) * 100)}% ({formatMoney(principal)})</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#DC143C]"></span>
                <span className="text-zinc-300 font-medium">{tr('Koszt odsetkowy:', 'Zinskosten:')}</span>
                <span className="text-[#DC143C] font-mono font-bold">{Math.round((totalInterest / totalPayment) * 100)}% ({formatMoney(totalInterest)})</span>
              </div>
            </div>
            <div className="w-full h-3 bg-zinc-800 rounded-full overflow-hidden flex">
              <div 
                className="h-full bg-zinc-400 transition-all duration-500" 
                style={{ width: `${(principal / totalPayment) * 100}%` }}
                title={tr('Część kapitałowa', 'Kapitalanteil')}
              />
              <div 
                className="h-full bg-[#DC143C] transition-all duration-500" 
                style={{ width: `${(totalInterest / totalPayment) * 100}%` }}
                title={tr('Część odsetkowa', 'Zinsanteil')}
              />
            </div>
          </div>

          {/* Toggle Amortization Schedule Drawer */}
          <div className="pt-3">
            <button
              onClick={() => setShowAmortizationTable(prev => !prev)}
              className="flex items-center justify-between w-full py-2.5 px-3.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-xs font-bold text-zinc-300 hover:text-white transition-all cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <Calendar size={14} className="text-[#DC143C]" />
                <span>{tr(`Szczegółowy harmonogram spłat rocznych (${currCfg.code})`, `Detaillierter jährlicher Tilgungsplan (${currCfg.code})`)}</span>
              </div>
              {showAmortizationTable ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>

            {showAmortizationTable && (
              <div className="mt-3 overflow-x-auto rounded-xl border border-white/[0.08] bg-black/40">
                <table className="w-full text-left text-xs">
                  <thead className="bg-white/[0.04] text-[10px] uppercase tracking-wider text-zinc-400 border-b border-white/[0.08]">
                    <tr>
                      <th className="py-2.5 px-3">{tr('Okres', 'Zeitraum')}</th>
                      <th className="py-2.5 px-3">{tr('Liczba rat', 'Anzahl Raten')}</th>
                      <th className="py-2.5 px-3">{tr('Suma wpłat', 'Summe Zahlungen')}</th>
                      <th className="py-2.5 px-3">{tr('Spłacony kapitał', 'Getilgtes Kapital')}</th>
                      <th className="py-2.5 px-3 text-[#DC143C]">{tr('Spłacone odsetki', 'Gezahlte Zinsen')}</th>
                      <th className="py-2.5 px-3">{tr('Pozostały kapitał', 'Restschuld')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05] font-mono text-[11px]">
                    {scheduleItems.map((item) => (
                      <tr key={item.year} className="hover:bg-white/[0.02]">
                        <td className="py-2.5 px-3 font-sans font-bold text-white">{tr('Rok', 'Jahr')} {item.year}</td>
                        <td className="py-2.5 px-3 text-zinc-400">{item.monthsCount} {tr('mc', 'Mon.')}</td>
                        <td className="py-2.5 px-3 text-white">{formatMoney(item.instalmentsSum)}</td>
                        <td className="py-2.5 px-3 text-zinc-300">{formatMoney(item.principalPaid)}</td>
                        <td className="py-2.5 px-3 text-[#DC143C] font-bold">{formatMoney(item.interestPaid)}</td>
                        <td className="py-2.5 px-3 text-zinc-400">{formatMoney(item.remainingPrincipal)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {chartData.length > 0 && (
            <div className="bg-[#121216] p-5 rounded-2xl border border-white/[0.08] shadow-xl relative overflow-hidden group hover:border-[#DC143C]/30 transition-all">
              <h3 className="text-xs font-bold text-white uppercase tracking-widest mb-4 flex items-center gap-2 relative z-10">
                <TrendingUp className="w-4 h-4 text-[#DC143C]" />
                {tr('Szansa na akceptację wniosku (%)', 'Genehmigungschance (%)')}
              </h3>
              <div className="h-48 w-full relative z-10">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} layout="vertical" margin={{ top: 0, right: 20, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" horizontal={false} />
                    <XAxis type="number" domain={[0, 100]} hide />
                    <YAxis dataKey="name" type="category" stroke="#ffffff50" fontSize={10} tickLine={false} axisLine={false} width={100} />
                    <Tooltip 
                      cursor={{fill: 'transparent'}}
                      contentStyle={{ backgroundColor: '#111', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                      itemStyle={{ color: '#fff', fontSize: '12px' }}
                      formatter={(value: number) => [`${value}%`, tr('Akceptacja', 'Genehmigung')]}
                    />
                    <Bar dataKey="match" radius={[0, 4, 4, 0]} barSize={16}>
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={index === 0 && aiOffer ? '#DC143C' : '#ffffff20'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          <AmortizationChart 
            principal={principal} 
            annualRate={annualInterestRate} 
            months={months} 
            currencySymbol={currCfg.symbol}
            currencyRate={currCfg.rate}
          />
        </div>

        {visibleOffers.length > 0 && (
          <div className="mt-8 space-y-4">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3 mb-4">
              <h3 className="text-base sm:text-lg font-black text-white uppercase tracking-wider">
                {tr('Dopasowane Oferty Instytucji Finansowych', 'Passende Angebote von Finanzinstituten')}
              </h3>
              <span className="text-xs text-zinc-400 font-mono">{tr('Liczba ofert:', 'Anzahl Angebote:')} {visibleOffers.length} ({currCfg.code})</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {visibleOffers.map((offer, idx) => (
                <div key={idx} className="bg-[#121216] p-5 rounded-2xl border border-white/[0.08] flex flex-col justify-between group hover:border-[#DC143C]/40 hover:shadow-xl transition-all relative">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-white/5 text-zinc-300 border border-white/10">
                        {offer.category || tr('Kredyt', 'Kredit')}
                      </span>
                      <div className="text-[#DC143C]">
                        {getOfferIcon(offer.category || '')}
                      </div>
                    </div>
                    <h4 className="text-white font-bold text-base leading-snug group-hover:text-[#DC143C] transition-colors line-clamp-2 mb-2">
                      {offer.name}
                    </h4>

                    {/* Converted Estimated Instalment */}
                    <div className="flex items-baseline justify-between mb-3 px-2.5 py-1.5 rounded-lg bg-black/30 border border-white/[0.05]">
                      <span className="text-[10px] text-zinc-400 font-medium">{tr('Orientacyjna rata:', 'Geschätzte Rate:')}</span>
                      <span className="text-xs font-mono font-bold text-white group-hover:text-[#DC143C] transition-colors">
                        ~{formatMoney(monthlyPayment)} <span className="text-[9px] text-zinc-500 font-sans font-normal">/ {tr('mc', 'Mon.')}</span>
                      </span>
                    </div>

                    {offer.features && offer.features.length > 0 && (
                      <div className="space-y-1 mb-4">
                        {offer.features.slice(0, 2).map((feat: string, fIdx: number) => (
                          <div key={fIdx} className="text-xs text-zinc-400 flex items-center gap-1.5">
                            <span className="w-1 h-1 rounded-full bg-[#DC143C]"></span>
                            <span className="truncate">{feat}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-2 pt-3 border-t border-white/[0.06] mt-auto">
                    <button 
                      onClick={() => toggleCompare(offer)}
                      className={`w-full py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-lg border transition-all cursor-pointer ${
                        comparedOffers.find(o => o.id === offer.id)
                          ? 'bg-[#DC143C]/20 border-[#DC143C] text-white'
                          : 'bg-transparent border-white/15 text-zinc-400 hover:text-white hover:border-white/30'
                      }`}
                    >
                      {comparedOffers.find(o => o.id === offer.id) ? tr('✓ Wybrano do porównania', '✓ Zum Vergleich ausgewählt') : tr('Porównaj ofertę', 'Angebot vergleichen')}
                    </button>
                    <a 
                      href={getLoanOfferHref(offer.id, offer.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="w-full py-3 bg-[#DC143C] hover:bg-[#b01030] text-white text-xs font-black uppercase tracking-wider rounded-xl flex items-center justify-center gap-2 transition-all min-h-[44px] shadow-md shadow-[#DC143C]/20 active:scale-95 cursor-pointer"
                    >
                      <span>{tr('Złóż wniosek', 'Jetzt beantragen')}</span>
                      <ArrowRight className="w-4 h-4" />
                    </a>
                  </div>
                </div>
              ))}
            </div>

            {/* Informacja prawna / Nota o charakterze orientacyjnym */}
            <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 text-[11px] text-zinc-500 leading-relaxed text-center sm:text-left mt-4">
              {tr(
                '* Wyliczenia raty, odsetek i wskaźników RRSO mają charakter wyłącznie orientacyjnej symulacji matematycznej opartej na wprowadzonych parametrach i średnim rynkowym oprocentowaniu. Rzeczywiste warunki kredytowania, ostateczna wysokość raty, prowizja oraz RRSO są ustalane indywidualnie przez bank po ocenie zdolności kredytowej wnioskodawcy. Prezentowane wyniki nie stanowią oferty w rozumieniu art. 66 Kodeksu Cywilnego.',
                '* Die Berechnungen von Rate, Zinsen und effektivem Jahreszins stellen ausschließlich eine unverbindliche mathematische Simulation auf Grundlage Ihrer Eingaben und durchschnittlicher Marktzinsen dar. Die endgültigen Kreditkonditionen, die monatliche Rate, etwaige Gebühren sowie der effektive Jahreszins werden von der Bank individuell nach Bonitätsprüfung festgelegt.'
              )}
            </div>
          </div>
        )}
        
        {comparedOffers.length > 0 && (
          <button
            onClick={() => setShowComparisonModal(true)}
            className="fixed bottom-6 right-6 bg-[#DC143C] text-white p-4 rounded-full shadow-lg z-40 animate-bounce"
          >
            <Coins className="w-6 h-6" />
          </button>
        )}

        {showComparisonModal && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-[#0A0A0A] border border-[#DC143C]/30 rounded-2xl w-full max-w-lg max-h-[80vh] flex flex-col p-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <h3 className="text-white font-bold uppercase tracking-widest">{tr('Porównanie Ofert', 'Angebotsvergleich')}</h3>
                <button onClick={() => setShowComparisonModal(false)} className="text-white/50 hover:text-white">
                  <X className="w-6 h-6" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto space-y-4 pt-4 custom-scrollbar">
                {comparedOffers.map(o => (
                  <div key={o.id} className="bg-white/5 p-4 rounded-xl border border-white/10">
                    <h4 className="text-white font-bold text-lg">{o.name}</h4>
                    <p className="text-white/60 text-sm mt-1">{o.category}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {showSavedComparison && savedSimulation && (
          <>
            {/* Backdrop for side panel */}
            <div 
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40" 
              onClick={() => setShowSavedComparison(false)}
            />
            {/* Side Panel */}
            <div className="fixed inset-y-0 right-0 w-full max-w-md bg-[#0A0A0A] border-l border-[#DC143C]/30 z-50 flex flex-col shadow-2xl animate-in slide-in-from-right duration-500">
              <div className="flex items-center justify-between p-4 border-b border-white/10 shrink-0 bg-black/50">
                <h3 className="text-white font-bold uppercase tracking-widest flex items-center gap-2">
                  <ArrowLeftRight className="w-5 h-5 text-[#DC143C]" />
                  {tr('Porównanie Scenariuszy', 'Szenarienvergleich')}
                </h3>
                <button onClick={() => setShowSavedComparison(false)} className="text-white/50 hover:text-white transition-colors">
                  <X className="w-6 h-6" />
                </button>
              </div>
              
              <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
                <div className="flex flex-col gap-6 h-full">
                  {/* Aktualna Symulacja */}
                  <div className="bg-white/5 p-4 rounded-xl border border-[#DC143C]/30 flex flex-col space-y-4">
                    <h4 className="text-white font-bold text-center uppercase tracking-widest mb-2 border-b border-white/10 pb-2 text-[#DC143C]">{tr('Bieżąca Symulacja', 'Aktuelle Simulation')}</h4>
                    <div className="space-y-2 text-sm">
                      <p className="text-white/70">{tr('Cel:', 'Ziel:')} <span className="text-white font-bold">{quizData.goal}</span></p>
                      <p className="text-white/70">{tr('Kwota:', 'Betrag:')} <span className="text-white font-bold">{quizData.amount}</span></p>
                      <p className="text-white/70">{tr('Okres:', 'Laufzeit:')} <span className="text-white font-bold">{quizData.period}</span></p>
                    </div>
                    
                    {aiOffer && (
                      <div className="bg-[#111] p-3 rounded-lg border border-white/10 mt-4">
                        <p className="text-xs text-[#DC143C] font-bold uppercase mb-1">{tr('Rekomendacja AI', 'KI-Empfehlung')}</p>
                        <p className="text-white font-bold">{aiOffer.name}</p>
                        <p className="text-white/60 text-xs mt-1">{aiOffer.description}</p>
                      </div>
                    )}

                    <div className="flex-1 mt-4">
                      <p className="text-xs text-white/50 font-bold uppercase mb-2">{tr('Najlepsze Oferty', 'Beste Angebote')}</p>
                      <div className="space-y-2">
                        {allOffers.slice(0, 3).map((o, i) => (
                          <div key={i} className="bg-[#111] p-2 rounded-lg border border-white/5 text-xs text-white">{o.name}</div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Zapisana Symulacja */}
                  <div className="bg-white/5 p-4 rounded-xl border border-white/10 flex flex-col space-y-4">
                    <div className="flex justify-between items-center mb-2 border-b border-white/10 pb-2">
                      <h4 className="text-white font-bold uppercase tracking-widest text-white/70">{tr('Zapisana Symulacja', 'Gespeicherte Simulation')}</h4>
                      <span className="text-[10px] text-white/40">{new Date(savedSimulation.date).toLocaleDateString(locale)}</span>
                    </div>
                    <div className="space-y-2 text-sm">
                      <p className="text-white/70">{tr('Cel:', 'Ziel:')} <span className="text-white font-bold">{savedSimulation.quizData.goal}</span></p>
                      <p className="text-white/70">{tr('Kwota:', 'Betrag:')} <span className="text-white font-bold">{savedSimulation.quizData.amount}</span></p>
                      <p className="text-white/70">{tr('Okres:', 'Laufzeit:')} <span className="text-white font-bold">{savedSimulation.quizData.period}</span></p>
                    </div>

                    {savedSimulation.aiOffer && (
                      <div className="bg-[#111] p-3 rounded-lg border border-white/10 mt-4">
                        <p className="text-xs text-white/50 font-bold uppercase mb-1">{tr('Rekomendacja AI', 'KI-Empfehlung')}</p>
                        <p className="text-white font-bold">{savedSimulation.aiOffer.name}</p>
                        <p className="text-white/60 text-xs mt-1">{savedSimulation.aiOffer.description}</p>
                      </div>
                    )}

                    <div className="flex-1 mt-4">
                      <p className="text-xs text-white/50 font-bold uppercase mb-2">{tr('Najlepsze Oferty', 'Beste Angebote')}</p>
                      <div className="space-y-2">
                        {savedSimulation.allOffers.slice(0, 3).map((o: any, i: number) => (
                          <div key={i} className="bg-[#111] p-2 rounded-lg border border-white/5 text-xs text-white">{o.name}</div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="mt-6 mb-8">
                  <ExpertTip quizData={quizData} savedQuizData={savedSimulation.quizData} />
                </div>
              </div>
              
            </div>
          </>
        )}
        
        {/* Licznik FOMO - Presja czasu na domenie raport-finansowy24.pl */}
        <Timer start={step === 3 || step === 5} />

        {/* Dowód Społeczny - Live Counter */}
        <div className="text-center">
          <p className="text-[9px] text-white/40 font-medium italic">
            {tr(`Ostatnia wypłata: ${new Date().toLocaleTimeString(locale)} dla klienta z Twojego regionu.`, `Letzte Auszahlung: ${new Date().toLocaleTimeString(locale)} an einen Kunden aus Ihrer Region.`)}
          </p>
        </div>

        <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} transition={{ type: "spring", stiffness: 400, damping: 17 }} onClick={reset} className="w-full text-white/20 text-[9px] uppercase font-bold mt-4 tracking-widest hover:text-white transition-colors pb-4">
          {tr('← Resetuj i przeprowadź nową analizę', '← Zurücksetzen und neue Analyse starten')}
        </motion.button>
      </div>
    );
  };

  return (
    <div className="w-full min-h-full flex flex-col items-center justify-between font-sans relative px-2 pb-2">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-32 bg-[#DC143C]/10 blur-[80px] pointer-events-none"></div>

      <div className="text-center pt-2 pb-1 w-full flex-shrink-0">
        {step === 0 ? (
          <div className="relative h-[140px] w-full max-w-[300px] mx-auto flex items-center justify-center mb-2">
            <div className={`absolute inset-0 transition-all duration-1000 flex items-center justify-center ${slideIndex === 0 ? 'opacity-100 scale-100' : 'opacity-0 scale-95 pointer-events-none'}`}>
              <p className="text-white/40 text-xs sm:text-sm leading-tight font-light">
                {tr('Poznaj oferty dzięki którym zyskasz Ty. Nie jak dotychczas tylko bank.', 'Entdecken Sie Angebote, von denen Sie profitieren – nicht wie bisher nur die Bank.')}
              </p>
            </div>
            <div className={`absolute inset-0 transition-all duration-1000 flex items-center justify-center ${slideIndex === 1 ? 'opacity-100 scale-100' : 'opacity-0 scale-95 pointer-events-none'}`}>
              <div className="scale-90 origin-center w-full">
                <LiveCounter />
              </div>
            </div>
            <div className={`absolute inset-0 transition-all duration-1000 flex items-center justify-center ${slideIndex === 2 ? 'opacity-100 scale-100' : 'opacity-0 scale-95 pointer-events-none'}`}>
              <div className="scale-90 origin-center w-full">
                <FinancialNews compact={true} />
              </div>
            </div>
          </div>
        ) : (
          <h2 className="text-sm sm:text-base font-bold text-white tracking-tight mt-2 uppercase">
            {step === 2 ? tr('Analiza Twojego Profilu', 'Analyse Ihres Profils') : tr('Skalibruj system pod swój profil', 'System auf Ihr Profil kalibrieren')}
          </h2>
        )}
      </div>

      {step === 0 && (
        <div className="flex-1 w-full flex flex-col px-2 sm:px-4 pb-6">
          {showRestoredNotice && (
            <div className="w-full max-w-lg mx-auto mb-3.5 px-3.5 py-2.5 rounded-2xl bg-emerald-950/40 border border-emerald-500/30 flex items-center justify-between gap-2 shadow-[0_0_15px_rgba(16,185,129,0.1)] text-xs text-emerald-300">
              <div className="flex items-center gap-2">
                <CheckCircle2 size={15} className="text-emerald-400 shrink-0" />
                <span className="text-[11px]">{tr('Wczytano Twoje ostatnio wybrane parametry kalkulatora', 'Ihre zuletzt gewählten Rechnerparameter wurden geladen')}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleResetLoanDefaults}
                  className="text-[10px] uppercase font-black tracking-wider text-emerald-400 hover:text-emerald-300 underline cursor-pointer"
                >
                  {tr('Resetuj', 'Zurücksetzen')}
                </button>
                <button
                  onClick={() => setShowRestoredNotice(false)}
                  className="text-zinc-400 hover:text-white text-xs px-1 cursor-pointer"
                  title={tr('Ukryj', 'Ausblenden')}
                >
                  ✕
                </button>
              </div>
            </div>
          )}
          {protocolStatus.unlocked ? (
            <div className="w-full max-w-lg mx-auto mb-3.5 px-3.5 py-2.5 rounded-2xl bg-emerald-950/30 border border-emerald-500/30 flex items-center justify-between gap-2 shadow-[0_0_15px_rgba(16,185,129,0.1)]">
              <div className="flex items-center gap-2 min-w-0">
                <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
                <div className="text-[11px] text-emerald-200 truncate">
                  <span className="font-bold">{tr('Protokół Anty-Prowizyjny aktywny', 'Anti-Provisions-Protokoll aktiv')}</span>
                  {protocolStatus.lossTier && <span className="opacity-80"> ({protocolStatus.lossTier})</span>}
                </div>
              </div>
              <button 
                onClick={() => navigate('/protokol')}
                className="text-[10px] uppercase font-black tracking-wider text-emerald-400 hover:text-emerald-300 underline shrink-0"
              >
                {tr('Wyniki', 'Ergebnisse')}
              </button>
            </div>
          ) : (
            <div 
              onClick={() => navigate('/protokol')}
              className="w-full max-w-lg mx-auto mb-3.5 p-2.5 sm:p-3 rounded-2xl bg-gradient-to-r from-red-950/40 via-[#DC143C]/15 to-black/60 border border-[#DC143C]/30 hover:border-[#DC143C]/70 cursor-pointer transition-all shadow-[0_0_20px_rgba(220,20,60,0.15)] flex items-center justify-between group"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="p-2 rounded-xl bg-[#DC143C]/20 text-[#FF0033] border border-[#DC143C]/30 shrink-0">
                  <ShieldAlert size={16} className="animate-pulse" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-black text-white group-hover:text-red-300 transition-colors flex items-center gap-1.5 flex-wrap">
                    <span>{tr('Protokół Anty-Prowizyjny AI', 'KI Anti-Provisions-Protokoll')}</span>
                    <span className="px-1.5 py-0.5 rounded bg-[#DC143C] text-white text-[8px] font-black uppercase tracking-wider">{tr('Audyt 60s', '60s Audit')}</span>
                  </div>
                  <p className="text-[10px] text-zinc-400 truncate">{tr('Sprawdź ile banki ukrywają w Twoich ratach i odzyskaj płynność', 'Prüfen Sie versteckte Bankgebühren in Ihren Raten')}</p>
                </div>
              </div>
              <ArrowRight size={16} className="text-[#DC143C] group-hover:translate-x-1 transition-transform shrink-0 ml-2" />
            </div>
          )}

          {/* Quick link: Direct Interactive Simulator with Sliders and Line Chart */}
          <div 
            onClick={() => setStep(3)}
            className="w-full max-w-lg mx-auto mb-3.5 p-2.5 sm:p-3 rounded-2xl bg-[#121216] border border-white/10 hover:border-[#DC143C]/60 cursor-pointer transition-all shadow-md flex items-center justify-between group"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="p-2 rounded-xl bg-white/5 text-[#DC143C] border border-white/10 shrink-0">
                <SlidersHorizontal size={16} />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-black text-white group-hover:text-[#DC143C] transition-colors flex items-center gap-1.5 flex-wrap">
                  <span>{tr('Kalkulator ze Suwakami i Wykresem Spłat', 'Rechner mit Reglern & Tilgungsdiagramm')}</span>
                  <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 text-[8px] font-black uppercase tracking-wider">Recharts</span>
                </div>
                <p className="text-[10px] text-zinc-400 truncate">{tr('Przejdź od razu do symulacji na żywo ze suwakami i wykresem liniowym', 'Direkt zur Live-Simulation mit Reglern und Liniendiagramm')}</p>
              </div>
            </div>
            <ArrowRight size={16} className="text-[#DC143C] group-hover:translate-x-1 transition-transform shrink-0 ml-2" />
          </div>

          {/* Ostatnia próba — widoczna wyłącznie dla powracających klientów ponawiających obliczenie */}
          {hasReturningAttempt && (
            <div className="w-full max-w-lg mx-auto mb-4 p-3 sm:p-4 rounded-2xl bg-[#0f0f14] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg">
              <div className="text-left text-xs">
                <span className="text-[10px] font-black uppercase tracking-wider text-zinc-400 block mb-0.5">
                  {tr('Status ostatniej próby', 'Status des letzten Versuchs')}
                </span>
                <span className="text-white font-semibold text-xs">
                  {isLoanErrorFixed ? (
                    <span className="text-emerald-400 font-bold">{tr('✓ Błędy poprawione — ponów próbę', '✓ Fehler behoben — erneut versuchen')}</span>
                  ) : hasLoanErrors ? (
                    <span className="text-amber-400 font-medium">{tr('Wykryto błędy w danych', 'Datenfehler erkannt')}</span>
                  ) : (
                    <span className="text-zinc-300">{tr('Poprzednia próba obliczenia', 'Vorheriger Berechnungsversuch')}</span>
                  )}
                </span>
              </div>
              <LastAttemptBar
                initialTime={lastAttemptTime}
                initialProgress={lastAttemptProgress}
                hasErrors={hasLoanErrors}
                errorsFixed={isLoanErrorFixed}
                errorMessages={loanErrors}
                onRetryAttempt={handleRetryAttempt}
                onClearAttempt={handleResetLoanDefaults}
                onCopyAttempt={() => {}}
              />
            </div>
          )}

          <div className="flex items-center justify-between mb-4 sm:mb-6">
            {quizStep > 0 ? (
              <button 
                onClick={() => setQuizStep(quizStep - 1)} 
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-bold transition-all shadow-sm group active:scale-95 cursor-pointer"
                title={tr('Wróć do poprzedniego pytania', 'Zurück zur vorherigen Frage')}
              >
                <ArrowLeft className="w-4 h-4 text-[#DC143C] group-hover:-translate-x-1 transition-transform" />
                <span>{tr('Wstecz', 'Zurück')}</span>
              </button>
            ) : (
              <button 
                onClick={() => setStep(0)} 
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 text-zinc-300 hover:text-white text-xs font-bold transition-all group active:scale-95 cursor-pointer"
                title={tr('Wróć do wyboru kwoty', 'Zurück zur Betragsauswahl')}
              >
                <ArrowLeft className="w-4 h-4 text-[#DC143C] group-hover:-translate-x-1 transition-transform" />
                <span>{tr('Wstecz', 'Zurück')}</span>
              </button>
            )}
            <div className="flex gap-1.5">
              {currentQuestions.map((_, idx) => (
                <div key={idx} className={`h-1.5 rounded-full transition-all duration-300 ${idx === quizStep ? 'w-6 bg-[#DC143C]' : idx < quizStep ? 'w-2 bg-[#DC143C]/50' : 'w-2 bg-white/10'}`} />
              ))}
            </div>
            <div className="w-16 hidden sm:block" />
          </div>

          <div className="flex-1 flex flex-col animate-in slide-in-from-right duration-500 min-h-0">
            <div className="text-center shrink-0 mb-6 space-y-2">
              <h2 className="text-[19px] sm:text-[22px] font-black text-white tracking-tight leading-snug">
                {currentQuestions[quizStep].title}
              </h2>
              {(currentQuestions[quizStep] as any).subtitle && (
                <p className="text-sm sm:text-base text-white/70 font-medium">
                  {(currentQuestions[quizStep] as any).subtitle}
                </p>
              )}
            </div>
            
            {currentQuestions[quizStep].type === 'select' || currentQuestions[quizStep].type === 'multiselect' ? (
              <div className="flex flex-col gap-3 w-full max-w-xs mx-auto flex-1 min-h-0">
                <div className="flex flex-col gap-2 overflow-y-auto custom-scrollbar pr-1 pb-4 flex-1">
                  {currentQuestions[quizStep].options.map((opt: any) => {
                    const selectedList = Array.isArray(quizData[currentQuestions[quizStep].id]) 
                      ? quizData[currentQuestions[quizStep].id] 
                      : (quizData[currentQuestions[quizStep].id] ? [quizData[currentQuestions[quizStep].id]] : []);
                      
                    const isSelected = selectedList.includes(opt.value);
                    return (
                      <button
                        key={opt.value}
                        onClick={() => {
                          const questionId = currentQuestions[quizStep].id;
                          let newSelections = [...selectedList];
                          
                          if (currentQuestions[quizStep].type === 'select') {
                            newSelections = [opt.value];
                          } else {
                            if (opt.value.startsWith('Brak')) {
                              newSelections = [opt.value];
                            } else {
                              newSelections = newSelections.filter((v: string) => !v.startsWith('Brak'));
                              if (isSelected) {
                                newSelections = newSelections.filter((v: string) => v !== opt.value);
                              } else {
                                newSelections.push(opt.value);
                              }
                            }
                          }
                          setQuizData({ ...quizData, [questionId]: newSelections });

                          let shouldAutoProceed = false;
                          if (currentQuestions[quizStep].type === 'select') {
                            shouldAutoProceed = true;
                          } else {
                            const requiredCount = quizData.excludedBankCount;
                            if (newSelections.length > 0 && newSelections[0].startsWith('Brak')) {
                              shouldAutoProceed = true;
                            } else if (requiredCount && requiredCount !== '4+' && Number(requiredCount) > 0) {
                              if (newSelections.length === Number(requiredCount)) {
                                shouldAutoProceed = true;
                              }
                            }
                          }

                          if (shouldAutoProceed) {
                            setTimeout(() => {
                              if (quizStep < currentQuestions.length - 1) {
                                setQuizStep(prev => prev + 1);
                              } else {
                                setStep(6);
                              }
                            }, 300);
                          }
                        }}
                        className={`flex items-center gap-3 p-3 sm:p-4 rounded-xl border text-left cursor-pointer transition-all ${isSelected ? 'bg-[#DC143C]/20 border-[#DC143C]' : 'bg-[#1a1a1a] border-white/10 hover:border-white/30'}`}
                      >
                        <div className={`w-5 h-5 rounded flex-shrink-0 flex items-center justify-center border ${isSelected ? 'bg-[#DC143C] border-[#DC143C]' : 'border-white/30'}`}>
                          {isSelected && <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
                        </div>
                        <span className="text-xs sm:text-sm font-medium text-white break-words">{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
                {(!quizData.excludedBankCount || quizData.excludedBankCount === '4+') && (
                  <button
                    onClick={() => {
                      const val = quizData[currentQuestions[quizStep].id];
                      if (!val || val.length === 0) return;
                      if (quizStep < currentQuestions.length - 1) {
                        setQuizStep(quizStep + 1);
                      } else {
                        setStep(6);
                      }
                    }}
                    disabled={(() => {
                      const val = quizData[currentQuestions[quizStep].id] || [];
                      const requiredCount = quizData.excludedBankCount;
                      if (val.length > 0 && val[0].startsWith('Brak')) return false;
                      if (requiredCount === '4+') return val.length < 4;
                      if (requiredCount && Number(requiredCount) > 0) return val.length < Number(requiredCount);
                      return val.length === 0;
                    })()}
                    className="w-full shrink-0 py-4 mb-2 bg-[#DC143C] text-white font-bold rounded-xl uppercase tracking-widest disabled:opacity-50 disabled:cursor-not-allowed transition-all hover:bg-[#ff1a4b] mt-2"
                  >
                    {tr('Dalej', 'Weiter')}
                  </button>
                )}
              </div>
            ) : (
              <div className="w-full max-w-xl mx-auto pb-4">
                <div className="grid grid-cols-2 gap-3 sm:gap-4 px-1">
                  {currentQuestions[quizStep].options.map((option: any) => {
                    const Icon = option.icon;
                    const isSelected = quizData[currentQuestions[quizStep].id] === option.value;
                    return (
                      <button
                        key={option.value}
                        onClick={() => handleOptionSelect(option.value)}
                        className={`flex flex-col items-center justify-center gap-3 p-4 sm:p-5 rounded-2xl transition-all duration-200 group text-center min-h-[110px] sm:min-h-[130px] cursor-pointer active:scale-95 ${
                          isSelected
                            ? 'bg-[#DC143C]/15 border-2 border-[#DC143C] shadow-lg shadow-[#DC143C]/20'
                            : 'bg-[#121216] border border-white/[0.08] hover:border-white/20 hover:bg-[#18181e]'
                        }`}
                      >
                        <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center group-hover:scale-110 transition-transform">
                          <Icon className="w-5 h-5 sm:w-6 sm:h-6 text-[#DC143C]" />
                        </div>
                        <span className="text-zinc-100 font-bold text-xs sm:text-sm leading-tight px-1">{option.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {quizStep === 0 && (
            <div className="mt-6 pt-4 pb-2">
              <button onClick={() => setShowFaqModal(true)} className="w-full flex items-center justify-center gap-2 text-white/50 text-[10px] uppercase font-bold tracking-widest hover:text-white transition-colors">
                <HelpCircle className="w-3 h-3" />
                {tr('Pokaż FAQ', 'FAQ anzeigen')}
              </button>
            </div>
          )}
        </div>
      )}

      {step === 6 && (
        <div className="flex-1 w-full flex flex-col items-center justify-center p-6 space-y-4 animate-in fade-in duration-500 relative">
          <button 
            onClick={() => setStep(0)} 
            className="absolute top-0 left-4 flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-bold transition-all group cursor-pointer"
            title={tr('Wróć do początku', 'Zurück zum Anfang')}
          >
            <ArrowLeft className="w-4 h-4 text-[#DC143C] group-hover:-translate-x-1 transition-transform" />
            <span>{tr('Wstecz', 'Zurück')}</span>
          </button>
          <div className="text-center mb-4">
            <h2 className="text-xl font-bold text-white mb-1">{tr('Ostatni krok', 'Letzter Schritt')}</h2>
            <p className="text-white/60 text-xs uppercase tracking-widest">{tr('Dane do wysyłki Twojego raportu', 'Daten für den Versand Ihres Berichts')}</p>
          </div>
          
          <div className="w-full space-y-1">
            <input 
              type="text" 
              placeholder={tr('Twoje imię', 'Ihr Vorname')} 
              className={`w-full p-4 rounded-xl bg-white/5 border ${nameError ? 'border-[#DC143C]' : 'border-white/10'} text-white placeholder-white/30 focus:outline-none focus:border-[#DC143C]/50 transition-colors`}
              value={quizData.firstName || ''}
              onChange={(e) => {
                setQuizData({...quizData, firstName: e.target.value});
                if (nameError) setNameError('');
              }}
            />
            {nameError && <p className="text-[#DC143C] text-[10px] font-bold uppercase ml-2 animate-in fade-in slide-in-from-top-1">{nameError}</p>}
          </div>

          <div className="w-full space-y-1">
            <input 
              type="email" 
              placeholder={tr('E-mail (opcjonalnie)', 'E-Mail (optional)')} 
              className={`w-full p-4 rounded-xl bg-white/5 border ${emailError ? 'border-[#DC143C]' : 'border-white/10'} text-white placeholder-white/30 focus:outline-none focus:border-[#DC143C]/50 transition-colors`}
              value={quizData.email || ''}
              onChange={(e) => {
                setQuizData({...quizData, email: e.target.value});
                if (emailError) setEmailError('');
              }}
            />
            {emailError && <p className="text-[#DC143C] text-[10px] font-bold uppercase ml-2 animate-in fade-in slide-in-from-top-1">{emailError}</p>}
          </div>

          <div className="w-full space-y-1">
            <input 
              type="tel" 
              placeholder={tr('Telefon (np. 123456789) - opcjonalnie', 'Telefon (z.B. 123456789) - optional')} 
              className={`w-full p-4 rounded-xl bg-white/5 border ${phoneError ? 'border-[#DC143C]' : 'border-white/10'} text-white placeholder-white/30 focus:outline-none focus:border-[#DC143C]/50 transition-colors`}
              value={quizData.phone || ''}
              onChange={(e) => {
                setQuizData({...quizData, phone: e.target.value});
                if (phoneError) setPhoneError('');
              }}
            />
            {phoneError && <p className="text-[#DC143C] text-[10px] font-bold uppercase ml-2 animate-in fade-in slide-in-from-top-1">{phoneError}</p>}
          </div>

          <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} transition={{ type: "spring", stiffness: 400, damping: 17 }} onClick={handleContactSubmit}
            className="w-full py-4 bg-[#DC143C] text-white font-bold rounded-xl uppercase tracking-widest mt-4 shadow-[0_0_20px_rgba(220,20,60,0.3)] hover:shadow-[0_0_30px_rgba(220,20,60,0.5)] transition-all hover:scale-[1.02] active:scale-95"
          >
            {tr('Zakończ i odbierz raport', 'Abschließen & Bericht abrufen')}
          </motion.button>
          <p className="text-[9px] text-white/30 text-center uppercase tracking-tighter mt-2">{tr('Bezpieczeństwo Twoich danych jest dla nas priorytetem', 'Die Sicherheit Ihrer Daten hat für uns höchste Priorität')}</p>
        </div>
      )}



      {step === 2 && (
        <div className="flex-1 flex flex-col items-center justify-center space-y-6 w-full">
          <ScanningPhase quizData={quizData} />
        </div>
      )}

      {(step === 3 || step === 5) && renderResultsStep()}

      {step === 4 && (
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-4 relative">
          <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} transition={{ type: "spring", stiffness: 400, damping: 17 }} 
            onClick={reset} 
            className="absolute top-0 left-4 flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-bold transition-all group cursor-pointer"
            title={tr('Wróć do początku', 'Zurück zum Anfang')}
          >
            <ArrowLeft className="w-4 h-4 text-[#DC143C] group-hover:-translate-x-1 transition-transform" />
            <span>{tr('Wstecz', 'Zurück')}</span>
          </motion.button>
          <ShieldPlus className="w-12 h-12 text-[#DC143C] mb-2" />
          <h3 className="text-xl font-bold text-white uppercase">{tr('Wymagana dodatkowa weryfikacja', 'Zusätzliche Prüfung erforderlich')}</h3>
          <p className="text-white/60 text-sm">{tr('Twoje parametry wymagają manualnego dopasowania przez eksperta.', 'Ihre Parameter erfordern eine manuelle Prüfung durch einen Experten.')}</p>
          <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} transition={{ type: "spring", stiffness: 400, damping: 17 }} onClick={reset} className="w-full py-4 bg-[#DC143C] text-white font-bold rounded-xl uppercase tracking-widest">{tr('Spróbuj ponownie', 'Erneut versuchen')}</motion.button>
        </div>
      )}

      {step === 7 && downsellData && (
        <div className="fixed inset-0 bg-[#0A0A0A] flex flex-col items-center justify-center p-8 text-center animate-in fade-in z-50">
          <h2 className="text-2xl font-black text-[#DC143C] uppercase animate-pulse mb-6">
            {tr('Weryfikacja bankowa wstrzymana. Uruchamiam protokół awaryjny: Wstrzymanie egzekucji i Czyszczenie BIK...', 'Bankprüfung pausiert. Notfallprotokoll aktiviert: Vollstreckungsschutz & Bonitätsbereinigung...')}
          </h2>
          <div className="bg-white/5 p-6 rounded-2xl border border-white/10 w-full max-w-sm">
            <h3 className="text-white font-bold mb-4">{downsellData.name}</h3>
            <ul className="text-white/70 text-sm space-y-2">
              {downsellData.features && downsellData.features.map((f: string) => <li key={f}>• {f}</li>)}
            </ul>
          </div>
        </div>
      )}

      {showFaqModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#0A0A0A] border border-[#DC143C]/30 rounded-2xl w-full max-w-md max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between p-4 border-b border-white/10">
              <h3 className="text-white font-bold uppercase tracking-widest">{tr('FAQ - Finanse', 'FAQ - Finanzen')}</h3>
              <button onClick={() => setShowFaqModal(false)} className="text-white/50 hover:text-white">
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto space-y-4">
              {getFaqQuestions(language).map((q, index) => (
                <motion.div 
                  key={q} 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1, duration: 0.3 }}
                  className="bg-white/5 rounded-xl p-3"
                >
                  <button 
                    onClick={() => fetchAnswer(q)}
                    className="text-left text-white font-medium text-sm w-full flex justify-between items-center gap-2"
                  >
                    <span>{q}</span>
                    <div className="flex items-center gap-2">
                      {loadingFaq === q && <span className="text-[#DC143C] text-[10px]">{tr('Ładowanie...', 'Laden...')}</span>}
                      {expandedFaq === q ? <ChevronUp className="w-4 h-4 text-white/50" /> : <ChevronDown className="w-4 h-4 text-white/50" />}
                    </div>
                  </button>
                  {expandedFaq === q && faqAnswers[q] && (
                    <motion.p 
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      className="text-white/60 text-xs mt-2 pt-2 border-t border-white/5"
                    >
                      {faqAnswers[q]}
                    </motion.p>
                  )}
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      )}

      {showFilterModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#0A0A0A] border border-[#DC143C]/30 rounded-2xl w-full max-w-md max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between p-4 border-b border-white/10">
              <h3 className="text-white font-bold uppercase tracking-widest">{tr('Filtruj oferty', 'Angebote filtern')}</h3>
              <button onClick={() => { setFilterBank(''); setShowFilterModal(false); }} className="text-white/50 hover:text-white">
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto space-y-2 flex-1 custom-scrollbar">
              <input 
                type="text"
                placeholder={tr('Szukaj banku...', 'Bank suchen...')}
                className="w-full p-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/30 focus:outline-none focus:border-[#DC143C]/50 mb-4"
                value={filterBank}
                onChange={(e) => setFilterBank(e.target.value)}
              />
              <p className="text-white/50 text-xs mb-4">{tr('Wybierz banki/oferty, których nie chcesz widzieć w wynikach.', 'Wählen Sie Banken/Angebote aus, die ausgeblendet werden sollen.')}</p>
              {Array.from(new Set(allOffers.map(o => o.name || ''))).filter(Boolean).filter(name => name.toLowerCase().includes(filterBank.toLowerCase())).map((offerName, idx) => {
                const isExcluded = excludedBanks.includes(offerName);
                return (
                  <button 
                    key={idx}
                    onClick={() => {
                      if (isExcluded) {
                        setExcludedBanks(excludedBanks.filter(b => b !== offerName));
                      } else {
                        setExcludedBanks([...excludedBanks, offerName]);
                      }
                    }}
                    className={`w-full flex items-center justify-between p-4 rounded-xl border transition-all ${isExcluded ? 'bg-white/5 border-[#DC143C]/50' : 'bg-white/10 border-transparent hover:bg-white/20'}`}
                  >
                    <span className={`text-sm font-medium ${isExcluded ? 'text-white/50 line-through' : 'text-white'}`}>{offerName}</span>
                    <div className={`w-5 h-5 rounded-md border flex items-center justify-center ${isExcluded ? 'bg-[#DC143C] border-[#DC143C]' : 'border-white/30'}`}>
                      {isExcluded && <X className="w-3 h-3 text-white" />}
                    </div>
                  </button>
                );
              })}
            </div>
            <div className="p-4 border-t border-white/10">
              <button 
                onClick={() => { setFilterBank(''); setShowFilterModal(false); }}
                className="w-full py-4 bg-[#DC143C] text-white font-bold rounded-xl uppercase tracking-widest hover:bg-[#FF0000] transition-colors"
              >
                {tr('Zastosuj filtry', 'Filter anwenden')}
              </button>
            </div>
          </div>
        </div>
      )}

      <FinancialReportModal
        isOpen={showReportModal}
        onClose={() => setShowReportModal(false)}
        title={tr('Raport Kredytowy', 'Kreditbericht')}
        reportText={generateTextReport()}
      />
    </div>
  );
}
