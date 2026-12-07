import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { v4 as uuidv4 } from 'uuid';
import { saveToLocalStorage, loadFromLocalStorage } from '../lib/storage';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';
import { Calculator, Save, TrendingUp, AlertCircle, ArrowLeft, Home, Zap, Clock, ShieldCheck, Sparkles, Bookmark, ArrowLeftRight, X, FileText, Percent, Coins, DollarSign, ExternalLink, Check, Copy, Building2, CheckCircle2, ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';
import { getAiRecommendedOffers, Offer } from '../services/aiOfferService';
import { AiOfferRecommendations } from './AiOfferRecommendations';
import { FinancialReportModal } from './FinancialReportModal';
import { useViewMode } from '../context/ViewModeContext';
import { LastAttemptBar } from './LastAttemptBar';
import { useLanguage, Language } from '../context/LanguageContext';

export interface MortgageOfferItem {
  id: string;
  name: string;
  bankName: string;
  rate: number;
  rrso: string;
  margin: string;
  commission: string;
  ltvMax: string;
  minDownPaymentPct: number;
  badge: string;
  features: string[];
  url: string;
}

export const MORTGAGE_BANK_OFFERS: MortgageOfferItem[] = [
  {
    id: "m2m-2160",
    name: "Bank Pekao - Kredyt mieszkaniowy",
    bankName: "Bank Pekao S.A.",
    rate: 7.82,
    rrso: "7.82%",
    margin: "od 1.84%",
    commission: "0%",
    ltvMax: "do 90% LTV",
    minDownPaymentPct: 10,
    badge: "Najniższa marża",
    features: [
      "Wkład własny już od 10% (do 90% LTV)",
      "0 zł prowizji za udzielenie kredytu z kontem",
      "Długi okres spłaty nawet do 30 lat",
      "Gwarancja stałego oprocentowania na 5 lat"
    ],
    url: "https://tmlead.pl/redirect/388900_2160"
  },
  {
    id: "m2m-2374",
    name: "Bank Millennium - Kredyt hipoteczny",
    bankName: "Bank Millennium",
    rate: 7.95,
    rrso: "7.95%",
    margin: "od 1.95%",
    commission: "0 zł",
    ltvMax: "do 90% LTV",
    minDownPaymentPct: 10,
    badge: "0 zł prowizji",
    features: [
      "0 zł prowizji na start i brak opłat przygotowawczych",
      "Bezpłatne wakacje kredytowe raz w roku",
      "Wcześniejsza spłata lub nadpłata bez opłat",
      "Finansowanie nawet do 35 lat"
    ],
    url: "https://tmlead.pl/redirect/388900_2374"
  },
  {
    id: "m2m-3042",
    name: "VeloBank - Kredyt hipoteczny VeloDom",
    bankName: "VeloBank",
    rate: 7.69,
    rrso: "7.69%",
    margin: "od 1.79%",
    commission: "0%",
    ltvMax: "do 90% LTV",
    minDownPaymentPct: 10,
    badge: "Bonus do 5000 zł",
    features: [
      "Gwarancja stałego oprocentowania przez 5 lat",
      "Voucher do 5000 zł do Media Expert lub Agata Meble",
      "Prowizja 0% za udzielenie kredytu",
      "Szybka decyzja w procesie cyfrowym"
    ],
    url: "https://tmlead.pl/redirect/388900_3042"
  },
  {
    id: "m2m-3043",
    name: "VeloBank - VeloDom dla Profesjonalistów",
    bankName: "VeloBank",
    rate: 7.65,
    rrso: "7.65%",
    margin: "od 1.75%",
    commission: "0%",
    ltvMax: "do 90% LTV",
    minDownPaymentPct: 10,
    badge: "Dla Specjalistów",
    features: [
      "Dedykowany dla IT, lekarzy, prawników, architektów",
      "Uproszczona analiza dochodowa na oświadczenie",
      "Bonus 5000 zł na zakupy domowe",
      "Priorytetowa ścieżka rozpatrzenia wniosku"
    ],
    url: "https://tmlead.pl/redirect/388900_3043"
  },
  {
    id: "m2m-3044",
    name: "VeloBank - VeloDom z Refinansowaniem",
    bankName: "VeloBank",
    rate: 7.70,
    rrso: "7.70%",
    margin: "od 1.80%",
    commission: "0 zł",
    ltvMax: "do 90% LTV",
    minDownPaymentPct: 10,
    badge: "Refinansowanie",
    features: [
      "Przenieś drogi kredyt hipoteczny z innego banku",
      "Obniż miesięczną ratę dzięki niższemu RRSO",
      "0 zł prowizji za procedurę refinansowania",
      "Możliwość dobrania dodatkowej kwoty na remont"
    ],
    url: "https://tmlead.pl/redirect/388900_3044"
  },
  {
    id: "m2m-3166",
    name: "Bank Millennium - Eko Kredyt Hipoteczny",
    bankName: "Bank Millennium",
    rate: 7.59,
    rrso: "7.59%",
    margin: "od 1.69%",
    commission: "0 zł",
    ltvMax: "do 90% LTV",
    minDownPaymentPct: 10,
    badge: "Eko Rabat -0.5%",
    features: [
      "Zniżka marży dla lokali energooszczędnych (klasa A/B)",
      "0 zł prowizji przygotowawczej",
      "Bezpłatna wycena nieruchomości online",
      "Ekologiczny bonus obniżający całkowity koszt kredytu"
    ],
    url: "https://tmlead.pl/redirect/388900_3166"
  }
];

export function getLocalizedMortgageOffers(lang: Language): MortgageOfferItem[] {
  if (lang !== 'de') return MORTGAGE_BANK_OFFERS;
  const deMap: Record<string, Partial<MortgageOfferItem>> = {
    'm2m-2160': {
      name: 'Bank Pekao - Wohnungsbaudarlehen',
      margin: 'ab 1.84%',
      ltvMax: 'bis 90% LTV',
      badge: 'Niedrigste Marge',
      features: [
        'Eigenkapital bereits ab 10% (bis 90% LTV)',
        '0 PLN Abschlussgebühr mit Bankkonto',
        'Lange Laufzeit bis zu 30 Jahren',
        'Sollzinsbindung garantiert für 5 Jahre'
      ]
    },
    'm2m-2374': {
      name: 'Bank Millennium - Hypothekendarlehen',
      margin: 'ab 1.95%',
      commission: '0 PLN',
      ltvMax: 'bis 90% LTV',
      badge: '0 PLN Gebühr',
      features: [
        '0 PLN Startgebühr und keine Bearbeitungskosten',
        'Kostenlose Ratenpause einmal pro Jahr',
        'Vorzeitige Rückzahlung oder Sondertilgung kostenlos',
        'Finanzierung bis zu 35 Jahren'
      ]
    },
    'm2m-3042': {
      name: 'VeloBank - Hypothekendarlehen VeloDom',
      margin: 'ab 1.79%',
      ltvMax: 'bis 90% LTV',
      badge: 'Bonus bis 5000 PLN',
      features: [
        '5 Jahre Zinsbindung garantiert',
        'Gutschein bis 5000 PLN für Media Expert oder Agata Meble',
        '0% Abschlussgebühr für die Kreditvergabe',
        'Schnelle digitale Kreditentscheidung'
      ]
    },
    'm2m-3043': {
      name: 'VeloBank - VeloDom für Fachkräfte',
      margin: 'ab 1.75%',
      ltvMax: 'bis 90% LTV',
      badge: 'Für Spezialisten',
      features: [
        'Speziell für IT, Ärzte, Juristen und Architekten',
        'Vereinfachte Einkommensprüfung per Erklärung',
        '5000 PLN Bonus für die Wohneinrichtung',
        'Priorisierte Antragsbearbeitung'
      ]
    },
    'm2m-3044': {
      name: 'VeloBank - VeloDom Umschuldung',
      margin: 'ab 1.80%',
      commission: '0 PLN',
      ltvMax: 'bis 90% LTV',
      badge: 'Umschuldung',
      features: [
        'Teure Hypothek von einer anderen Bank übertragen',
        'Monatsrate durch niedrigeren Effektivzins senken',
        '0 PLN Gebühr für den Umschuldungsprozess',
        'Zusätzlicher Betrag für Renovierung möglich'
      ]
    },
    'm2m-3166': {
      name: 'Bank Millennium - Öko-Hypothekendarlehen',
      margin: 'ab 1.69%',
      commission: '0 PLN',
      ltvMax: 'bis 90% LTV',
      badge: 'Öko-Rabatt -0.5%',
      features: [
        'Margenrabatt für energieeffiziente Immobilien (Klasse A/B)',
        '0 PLN Bearbeitungsgebühr',
        'Kostenlose Online-Immobilienbewertung',
        'Öko-Bonus zur Senkung der Gesamtkosten'
      ]
    }
  };
  return MORTGAGE_BANK_OFFERS.map((o) => ({ ...o, ...(deMap[o.id] || {}) }));
}

import { recordCalculationVisit } from '../lib/userSessionState';

export function MortgageSimulator() {
  const navigate = useNavigate();
  const { isBrowserMode } = useViewMode();
  const { language, tr, locale } = useLanguage();

  // Inicjalizacja z ostatnio wprowadzonych przez klienta wartości
  const initialSavedState = useMemo(() => {
    try {
      const raw = localStorage.getItem('rf24_mortgage_state');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.propertyValue === 'number') {
          return {
            propertyValue: parsed.propertyValue,
            downPayment: parsed.downPayment,
            years: parsed.years,
            interestRate: parsed.interestRate,
            isRestored: true
          };
        }
      }
    } catch {}
    return {
      propertyValue: 500000,
      downPayment: 100000,
      years: 25,
      interestRate: 7.5,
      isRestored: false
    };
  }, []);

  const [propertyValue, setPropertyValue] = useState<number>(initialSavedState.propertyValue);
  const [downPayment, setDownPayment] = useState<number>(initialSavedState.downPayment);
  const [years, setYears] = useState<number>(initialSavedState.years);
  const [interestRate, setInterestRate] = useState<number>(initialSavedState.interestRate);
  const [showRestoredNotice, setShowRestoredNotice] = useState<boolean>(initialSavedState.isRestored);
  
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  
  const [matchedOffer, setMatchedOffer] = useState<Offer | null>(null);
  const [isMatching, setIsMatching] = useState(false);

  const [savedSimulation, setSavedSimulation] = useState<any>(() => loadFromLocalStorage('savedMortgageSimulation') || null);
  const [showSavedComparison, setShowSavedComparison] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);

  const handleResetToDefaults = () => {
    setPropertyValue(500000);
    setDownPayment(100000);
    setYears(25);
    setInterestRate(7.5);
    setShowRestoredNotice(false);
    try {
      localStorage.removeItem('rf24_mortgage_state');
    } catch {}
  };

  // Stan ostatniej próby dla symulatora hipoteki
  const [hadMortgagePreviousErrors, setHadMortgagePreviousErrors] = useState<boolean>(true);
  const [mortgageAttemptTime, setMortgageAttemptTime] = useState<string>('12:03:36');
  const [mortgageAttemptProgress, setMortgageAttemptProgress] = useState<number>(12);

  const mortgageErrors = useMemo(() => {
    const errs: string[] = [];
    if (propertyValue < 100000) errs.push(tr('Wartość nieruchomości musi wynosić min. 100 000 zł', 'Der Immobilienwert muss mind. 100.000 PLN betragen'));
    if (downPayment >= propertyValue) errs.push(tr('Wkład własny nie może być wyższy niż wartość nieruchomości', 'Das Eigenkapital darf den Immobilienwert nicht übersteigen'));
    if (downPayment < propertyValue * 0.10) errs.push(tr('Minimalny wkład własny wynosi 10% (rekomendacja KNF)', 'Das Mindesteigenkapital beträgt 10 % (KNF-Empfehlung)'));
    if (years < 5 || years > 35) errs.push(tr('Okres kredytowania musi mieścić się w przedziale 5 - 35 lat', 'Die Laufzeit muss zwischen 5 und 35 Jahren liegen'));
    return errs;
  }, [propertyValue, downPayment, years, tr]);

  const hasMortgageErrors = mortgageErrors.length > 0;
  // Przycisk ponawiania próby aktywny tylko wtedy, gdy poprawione zostały błędy
  const isMortgageErrorFixed = hadMortgagePreviousErrors && !hasMortgageErrors;

  const handleRetryMortgageAttempt = () => {
    if (!isMortgageErrorFixed) return;
    const now = new Date().toLocaleTimeString(locale);
    setMortgageAttemptTime(now);
    setMortgageAttemptProgress(100);
    setHadMortgagePreviousErrors(false);
  };

  const generateTextReport = () => {
    let report = `=========================================\n`;
    report += tr(
      `   RAPORT FINANSOWY - KREDYT HIPOTECZNY\n`,
      `   FINANZBERICHT - HYPOTHEKENDARLEHEN\n`
    );
    report += `=========================================\n`;
    report += `${tr('Data wygenerowania', 'Erstellungsdatum')}: ${new Date().toLocaleDateString(locale)} ${new Date().toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}\n\n`;

    report += tr(`--- KLUCZOWE PARAMETRY NIERUCHOMOŚCI ---\n`, `--- WICHTIGE IMMOBILIENPARAMETER ---\n`);
    report += `• ${tr('Wartość nieruchomości', 'Immobilienwert')}: ${propertyValue.toLocaleString(locale)} PLN\n`;
    report += `• ${tr('Wkład własny', 'Eigenkapital')}: ${downPayment.toLocaleString(locale)} PLN (${((downPayment / propertyValue) * 100).toFixed(1)}% LTV)\n`;
    report += `• ${tr('Wnioskowana kwota kredytu', 'Beantragter Kreditbetrag')}: ${loanAmount.toLocaleString(locale)} PLN\n`;
    report += `• ${tr('Okres kredytowania', 'Kreditlaufzeit')}: ${years} ${tr('lat', 'Jahre')} (${years * 12} ${tr('miesięcy', 'Monate')})\n`;
    report += `• ${tr('Szacowane oprocentowanie', 'Geschätzter Zinssatz')}: ${interestRate.toFixed(2)}%\n\n`;

    report += tr(`--- WYLICZENIA I RATY ---\n`, `--- BERECHNUNGEN & RATEN ---\n`);
    report += `• ${tr('Miesięczna rata równa', 'Monatliche Annuitätsrate')}: ${monthlyPayment.toFixed(2)} PLN/${tr('mc', 'Monat')}\n`;
    report += `• ${tr('Suma odsetek w okresie spłaty', 'Gesamtzinsen über die Laufzeit')}: ${totalInterest.toFixed(2)} PLN\n`;
    report += `• ${tr('Całkowity koszt kredytu (z kapitałem)', 'Gesamtkreditkosten (inkl. Kapital)')}: ${totalCost.toFixed(2)} PLN\n\n`;

    if (matchedOffer) {
      report += tr(`--- DOPASOWANA OFERTA AI ---\n`, `--- KI-ANGEBOTSEMPFEHLUNG ---\n`);
      report += `• Bank: ${matchedOffer.name}\n`;
      if (matchedOffer.rrso) report += `• ${tr('Oprocentowanie / RRSO', 'Zinssatz / Effektivzins')}: ${matchedOffer.rrso}\n`;
      if (matchedOffer.description) report += `• ${tr('Uzasadnienie', 'Begründung')}: ${matchedOffer.description}\n`;
      report += `\n`;
    }

    report += tr(`--- WSKAZÓWKI OPTYMALIZACYJNE ---\n`, `--- OPTIMIERUNGSHINWEISE ---\n`);
    const dpTip = getDownPaymentTip();
    const yrTip = getYearsTip();
    if (dpTip) report += `• ${dpTip}\n`;
    if (yrTip) report += `• ${yrTip}\n`;
    report += `• ${tr('Pamiętaj o kosztach ubezpieczenia pomostowego i opłacie taksy notarialnej.', 'Berücksichtigen Sie auch Kosten für Zwischenfinanzierungsversicherung und Notargebühren.')}\n`;
    report += `=========================================\n`;

    return report;
  };

  // Pobieranie lub tworzenie ID urządzenia
  const getDeviceId = () => {
    let id = localStorage.getItem('device_id');
    if (!id) {
      id = uuidv4();
      localStorage.setItem('device_id', id);
    }
    return id;
  };

  // Ładowanie preferencji przy starcie
  useEffect(() => {
    const fetchPreferences = async () => {
      if (!isSupabaseConfigured) {
        setIsLoaded(true);
        return;
      }
      try {
        const deviceId = getDeviceId();
        const { data, error } = await supabase
          .from('user_preferences')
          .select('interest_rate, years, property_value, down_payment')
          .eq('device_id', deviceId)
          .maybeSingle();
        
        if (data && !error) {
          if (data.interest_rate) setInterestRate(data.interest_rate);
          if (data.years) setYears(data.years);
          if (data.property_value) setPropertyValue(data.property_value);
          if (data.down_payment) setDownPayment(data.down_payment);
        }
      } catch (err) {
        console.error("Błąd pobierania preferencji:", err);
      } finally {
        setIsLoaded(true);
      }
    };
    fetchPreferences();
  }, []);

  // Automatyczny zapis preferencji (debounced)
  useEffect(() => {
    if (!isLoaded || !isSupabaseConfigured) return;

    const savePreferences = async () => {
      try {
        const deviceId = getDeviceId();
        
        const { data: existing } = await supabase
          .from('user_preferences')
          .select('id')
          .eq('device_id', deviceId)
          .maybeSingle();

        if (existing) {
          await supabase
            .from('user_preferences')
            .update({
              interest_rate: interestRate,
              years: years,
              property_value: propertyValue,
              down_payment: downPayment,
              updated_at: new Date().toISOString()
            })
            .eq('device_id', deviceId);
        } else {
          await supabase
            .from('user_preferences')
            .insert([{
              device_id: deviceId,
              interest_rate: interestRate,
              years: years,
              property_value: propertyValue,
              down_payment: downPayment,
              updated_at: new Date().toISOString()
            }]);
        }
      } catch (err) {
        console.error("Błąd zapisu preferencji:", err);
      }
    };

    const timeoutId = setTimeout(() => {
      savePreferences();
    }, 1500);

    return () => clearTimeout(timeoutId);
  }, [interestRate, years, propertyValue, downPayment, isLoaded]);

  const loanAmount = propertyValue - downPayment;
  const monthlyPayment = loanAmount > 0 && years > 0 && interestRate > 0 
    ? (loanAmount * (interestRate / 100 / 12) * Math.pow(1 + interestRate / 100 / 12, years * 12)) / (Math.pow(1 + interestRate / 100 / 12, years * 12) - 1)
    : 0;

  const calculateOfferMonthlyPayment = (rate: number) => {
    if (loanAmount <= 0 || years <= 0 || rate <= 0) return 0;
    const r = rate / 100 / 12;
    const n = years * 12;
    return (loanAmount * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
  };

  // Automatyczny zapis parametrów do pamięci urządzenia powracającego klienta
  useEffect(() => {
    try {
      localStorage.setItem('rf24_mortgage_state', JSON.stringify({
        propertyValue,
        downPayment,
        years,
        interestRate,
        updatedAt: Date.now()
      }));
      recordCalculationVisit({
        route: '/mortgage',
        title: tr('Symulator Kredytu Hipotecznego', 'Hypothekenrechner'),
        badge: tr('Hipoteka', 'Hypothek'),
        summary: `${propertyValue.toLocaleString(locale)} zł • ${years} ${tr('lat', 'J.')} • ${tr('Rata', 'Rate')}: ${Math.round(monthlyPayment).toLocaleString(locale)} zł/${tr('mc', 'Monat')}`,
        updatedAt: Date.now()
      });
    } catch {}
  }, [propertyValue, downPayment, years, interestRate, monthlyPayment, tr, locale]);

  const getPropertyValueTip = () => {
    if (propertyValue <= 50000) return null;
    const newValue = propertyValue - 50000;
    const newLoan = Math.max(0, newValue - downPayment);
    const newRate = newLoan > 0 ? (newLoan * (interestRate / 100 / 12) * Math.pow(1 + interestRate / 100 / 12, years * 12)) / (Math.pow(1 + interestRate / 100 / 12, years * 12) - 1) : 0;
    const diff = monthlyPayment - newRate;
    if (diff <= 0) return null;
    return tr(
      `Zmniejszenie wartości o 50 tys. zł obniży ratę o ok. ${Math.round(diff)} zł/mc.`,
      `Ein um 50 Tsd. PLN geringerer Wert senkt die Rate um ca. ${Math.round(diff)} PLN/Monat.`
    );
  };

  const getDownPaymentTip = () => {
    const newDownPayment = downPayment + 10000;
    if (newDownPayment >= propertyValue) return null;
    const newLoan = propertyValue - newDownPayment;
    const newRate = (newLoan * (interestRate / 100 / 12) * Math.pow(1 + interestRate / 100 / 12, years * 12)) / (Math.pow(1 + interestRate / 100 / 12, years * 12) - 1);
    const diff = monthlyPayment - newRate;
    if (diff <= 0) return null;
    return tr(
      `Zwiększenie wkładu o 10 tys. zł obniży ratę o ok. ${Math.round(diff)} zł/mc.`,
      `Eine Erhöhung des Eigenkapitals um 10 Tsd. PLN senkt die Rate um ca. ${Math.round(diff)} PLN/Monat.`
    );
  };

  const getYearsTip = () => {
    if (years <= 5) return null;
    const newYears = years - 5;
    const newRate = (loanAmount * (interestRate / 100 / 12) * Math.pow(1 + interestRate / 100 / 12, newYears * 12)) / (Math.pow(1 + interestRate / 100 / 12, newYears * 12) - 1);
    const diffRate = newRate - monthlyPayment;
    const diffTotal = (monthlyPayment * years * 12) - (newRate * newYears * 12);
    if (diffRate <= 0 || diffTotal <= 0) return null;
    return tr(
      `Skrócenie o 5 lat: rata wzrośnie o ${Math.round(diffRate)} zł/mc, ale zaoszczędzisz ${Math.round(diffTotal).toLocaleString('pl-PL')} zł na odsetkach.`,
      `Um 5 Jahre verkürzen: Rate steigt um ${Math.round(diffRate)} PLN/Monat, aber Sie sparen ${Math.round(diffTotal).toLocaleString('de-DE')} PLN an Zinsen.`
    );
  };

  const schedule = useMemo(() => {
    if (loanAmount <= 0 || years <= 0 || interestRate <= 0) return [];

    const p = loanAmount;
    const r = interestRate / 100 / 12;
    const n = years * 12;
    
    let balance = p;
    const result = [];
    
    let yearlyPrincipal = 0;
    let yearlyInterest = 0;
    
    for (let month = 1; month <= n; month++) {
      const interest = balance * r;
      const principal = monthlyPayment - interest;
      
      yearlyPrincipal += principal;
      yearlyInterest += interest;
      balance -= principal;
      
      if (month % 12 === 0 || month === n) {
        result.push({
          year: Math.ceil(month / 12),
          kapital: Math.round(yearlyPrincipal),
          odsetki: Math.round(yearlyInterest),
          saldo: Math.max(0, Math.round(balance)),
        });
        yearlyPrincipal = 0;
        yearlyInterest = 0;
      }
    }
    
    return result;
  }, [loanAmount, years, interestRate, monthlyPayment]);

  const totalInterest = schedule.reduce((sum, year) => sum + year.odsetki, 0);
  const totalCost = loanAmount + totalInterest;

  const [isChartReady, setIsChartReady] = useState(false);
  
  useEffect(() => {
    const timer = setTimeout(() => setIsChartReady(true), 500);
    return () => clearTimeout(timer);
  }, []);

  const saveSimulation = () => {
    const simulationData = {
      propertyValue,
      downPayment,
      years,
      interestRate,
      monthlyPayment,
      totalInterest,
      totalCost,
      date: new Date().toISOString()
    };
    setSavedSimulation(simulationData);
    saveToLocalStorage('savedMortgageSimulation', simulationData);
  };

  const handleMatchOffer = async () => {
    setIsMatching(true);
    setMatchedOffer(null);
    try {
      const quizData = {
        goal: 'house',
        amount: loanAmount.toString(),
        propertyValue: propertyValue.toString(),
        downPayment: downPayment.toString(),
        years: years.toString(),
        score: 'good'
      };

      const recommendation = await getAiRecommendedOffers(quizData);
      setMatchedOffer(recommendation);
      
      if (recommendation?.rrso) {
        const rate = parseFloat(recommendation.rrso.replace(/[^0-9.,]/g, '').replace(',', '.'));
        if (!isNaN(rate) && rate > 0) {
          setInterestRate(rate);
        }
      }
      
      setTimeout(() => {
        const element = document.getElementById('matched-offer-section');
        if (element) element.scrollIntoView({ behavior: 'smooth' });
      }, 100);

    } catch (err) {
      console.error("Błąd dopasowania oferty:", err);
    } finally {
      setIsMatching(false);
    }
  };

  const getMortgageOfferHref = (offerId?: string, directUrl?: string) => {
    const cleanId = offerId?.trim();
    if (cleanId) {
      return `/api/go?offerId=${encodeURIComponent(cleanId)}&source=mortgage`;
    }
    const rawUrl = directUrl?.trim();
    if (rawUrl && (/^https?:\/\//i.test(rawUrl) || rawUrl.startsWith('/api/go'))) {
      return rawUrl;
    }
    return '/api/go?offerId=m2m-2160&source=mortgage';
  };

  const localizedBankOffers = useMemo(() => getLocalizedMortgageOffers(language), [language]);

  return (
    <div className="flex flex-col gap-6 w-full pb-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Header Section */}
      <div className="flex flex-col items-center text-center space-y-2 mb-4">
        <div className="w-full flex justify-between items-center mb-4">
          <motion.button 
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            transition={{ type: "spring", stiffness: 400, damping: 17 }}
            onClick={() => navigate('/loan')}
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white hover:text-white text-xs font-bold transition-all group cursor-pointer"
            title={tr('Wróć do kalkulatora kredytów', 'Zurück zum Kreditrechner')}
          >
            <ArrowLeft size={14} className="text-[#DC143C] group-hover:-translate-x-1 transition-transform" />
            <span>{tr('Wstecz / Kredyty', 'Zurück / Kredite')}</span>
          </motion.button>
          
          <div className="flex items-center gap-2">
            <motion.button 
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              transition={{ type: "spring", stiffness: 400, damping: 17 }}
              onClick={() => setShowReportModal(true)} 
              className="flex items-center gap-1 text-[10px] uppercase font-black tracking-widest text-[#DC143C] hover:text-white transition-colors bg-[#DC143C]/10 px-3 py-1.5 rounded-full border border-[#DC143C]/30 shadow-[0_0_10px_rgba(220,20,60,0.2)]"
            >
              <FileText className="w-3 h-3 text-[#DC143C]" /> {tr('Raport Tekstowy', 'Textbericht')}
            </motion.button>
            <motion.button 
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              transition={{ type: "spring", stiffness: 400, damping: 17 }}
              onClick={saveSimulation} 
              className="flex items-center gap-1 text-[10px] uppercase font-black tracking-widest text-white hover:text-[#DC143C] transition-colors bg-white/5 px-3 py-1.5 rounded-full border border-white/10"
            >
              <Bookmark className="w-3 h-3" /> {tr('Zapisz', 'Speichern')}
            </motion.button>
            {savedSimulation && (
              <motion.button 
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                transition={{ type: "spring", stiffness: 400, damping: 17 }}
                onClick={() => setShowSavedComparison(true)} 
                className="flex items-center gap-1 text-[10px] uppercase font-black tracking-widest text-[#DC143C] hover:text-white transition-colors bg-[#DC143C]/10 px-3 py-1.5 rounded-full border border-[#DC143C]/20"
              >
                <ArrowLeftRight className="w-3 h-3" /> {tr('Porównaj', 'Vergleichen')}
              </motion.button>
            )}
          </div>
        </div>
        
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#DC143C]/10 border border-[#DC143C]/20 text-[#DC143C] text-[10px] font-bold uppercase tracking-widest mb-2">
          <Calculator size={12} />
          {tr('Wylicz Swoją Ratę', 'Rate berechnen')}
        </div>
        <h2 className="text-3xl font-black text-white leading-none tracking-tighter uppercase italic">
          {tr('Wylicz Swoją Ratę', 'Rate berechnen')}
        </h2>
      </div>

      {/* Main Content Layout - Two columns on desktop, stacked on mobile */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start w-full text-left max-w-6xl mx-auto">
        {/* Left Column: Sliders, Monthly Payment Action Card, and Matched Offer */}
        <div className="lg:col-span-6 space-y-6">
          {/* Main Calculator Card */}
          <div className="relative overflow-hidden rounded-2xl bg-[#121216] border border-white/[0.08] shadow-2xl">
            <div className="absolute inset-0 bg-gradient-to-br from-[#DC143C]/5 via-transparent to-transparent opacity-50"></div>
            
            <div className="p-6 space-y-6 relative z-10">
              {showRestoredNotice && (
                <div className="flex items-center justify-between p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs shadow-sm">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 size={15} className="text-emerald-400 shrink-0" />
                    <span className="font-medium">
                      {tr('Przywrócono Twoje ostatnie parametry symulacji hipoteki', 'Ihre letzten Hypothekensimulations-Parameter wurden wiederhergestellt')}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleResetToDefaults}
                      className="text-[11px] font-bold text-zinc-300 hover:text-white underline cursor-pointer"
                    >
                      {tr('Domyślne wartości', 'Standardwerte')}
                    </button>
                    <button
                      onClick={() => setShowRestoredNotice(false)}
                      className="text-zinc-400 hover:text-white text-xs px-1 cursor-pointer"
                      title={tr('Ukryj powiadomienie', 'Hinweis ausblenden')}
                    >
                      ✕
                    </button>
                  </div>
                </div>
              )}

              {/* Pasek ostatniej próby ze zrzutu ekranu z przyciskiem ponawiania po poprawieniu błędów */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-black/40 border border-white/5">
                <div className="text-left text-xs">
                  <span className="text-[10px] font-black uppercase tracking-wider text-zinc-400 block mb-0.5">
                    {tr('Ostatnia próba symulacji', 'Letzter Simulationsversuch')}
                  </span>
                  <span className="text-white font-semibold text-xs">
                    {isMortgageErrorFixed ? (
                      <span className="text-emerald-400 font-bold">{tr('✓ Błędy poprawione — możesz ponowić', '✓ Fehler behoben — erneut versuchen')}</span>
                    ) : hasMortgageErrors ? (
                      <span className="text-amber-400 font-medium">{tr('Popraw błędy parametrów', 'Parameterfehler korrigieren')}</span>
                    ) : (
                      <span className="text-zinc-300">{tr('Zapisany stan kalkulacji', 'Gespeicherter Berechnungsstand')}</span>
                    )}
                  </span>
                </div>
                <LastAttemptBar
                  initialTime={mortgageAttemptTime}
                  initialProgress={mortgageAttemptProgress}
                  hasErrors={hasMortgageErrors}
                  errorsFixed={isMortgageErrorFixed}
                  errorMessages={mortgageErrors}
                  onRetryAttempt={handleRetryMortgageAttempt}
                  onClearAttempt={handleResetToDefaults}
                  onCopyAttempt={() => {}}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-4 group bg-black/30 p-4 rounded-2xl border border-white/5 hover:border-[#DC143C]/30 transition-colors sm:col-span-2 relative">
                  {getPropertyValueTip() && (
                    <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-[#111] border border-[#DC143C]/30 text-white/90 text-[10px] font-bold px-3 py-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-20 shadow-[0_4px_12px_rgba(220,20,60,0.2)]">
                      {getPropertyValueTip()}
                    </div>
                  )}
                  <div className="flex justify-between items-end">
                    <label className="text-[10px] text-white/40 uppercase font-black tracking-widest flex items-center gap-2">
                      <Home size={12} className="group-hover:text-[#DC143C] transition-colors" /> {tr('Wartość Nieruchomości', 'Immobilienwert')}
                    </label>
                    <div className="text-2xl font-black text-white group-hover:text-[#DC143C] transition-colors group-hover:drop-shadow-[0_0_12px_rgba(220,20,60,0.8)]">
                      {propertyValue.toLocaleString(locale)} <span className="text-sm text-white/40">PLN</span>
                    </div>
                  </div>
                  <div className="relative pt-2 pb-2">
                    <motion.input 
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      transition={{ type: "spring", stiffness: 400, damping: 17 }}
                      type="range" 
                      min="50000" 
                      max="5000000" 
                      step="10000"
                      value={propertyValue}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setPropertyValue(val);
                        if (downPayment > val) setDownPayment(val);
                      }}
                      className="w-full h-2 bg-white/10 rounded-lg glow-slider"
                      style={{
                        background: `linear-gradient(to right, #DC143C ${(propertyValue - 50000) / (5000000 - 50000) * 100}%, rgba(255,255,255,0.1) ${(propertyValue - 50000) / (5000000 - 50000) * 100}%)`
                      }}
                    />
                  </div>
                </div>

                <div className="space-y-4 group bg-black/30 p-4 rounded-2xl border border-white/5 hover:border-[#DC143C]/30 transition-colors relative">
                  {getDownPaymentTip() && (
                    <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-[#111] border border-[#DC143C]/30 text-white/90 text-[10px] font-bold px-3 py-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-20 shadow-[0_4px_12px_rgba(220,20,60,0.2)]">
                      {getDownPaymentTip()}
                    </div>
                  )}
                  <div className="flex justify-between items-end">
                    <label className="text-[10px] text-white/40 uppercase font-black tracking-widest flex items-center gap-2">
                      <Zap size={12} className="group-hover:text-[#DC143C] transition-colors" /> {tr('Wkład Własny', 'Eigenkapital')}
                    </label>
                    <div className="text-2xl font-black text-white group-hover:text-[#DC143C] transition-colors group-hover:drop-shadow-[0_0_12px_rgba(220,20,60,0.8)]">
                      {downPayment.toLocaleString(locale)} <span className="text-sm text-white/40">PLN</span>
                    </div>
                  </div>
                  <div className="relative pt-2 pb-2">
                    <motion.input 
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      transition={{ type: "spring", stiffness: 400, damping: 17 }}
                      type="range" 
                      min="0" 
                      max={propertyValue} 
                      step="5000"
                      value={downPayment}
                      onChange={(e) => setDownPayment(Number(e.target.value))}
                      className="w-full h-2 bg-white/10 rounded-lg glow-slider"
                      style={{
                        background: `linear-gradient(to right, #DC143C ${(downPayment) / (propertyValue || 1) * 100}%, rgba(255,255,255,0.1) ${(downPayment) / (propertyValue || 1) * 100}%)`
                      }}
                    />
                  </div>
                </div>

                <div className="space-y-4 group bg-black/30 p-4 rounded-2xl border border-white/5 hover:border-[#DC143C]/30 transition-colors relative">
                  {getYearsTip() && (
                    <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-[#111] border border-[#DC143C]/30 text-white/90 text-[10px] font-bold px-3 py-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-20 shadow-[0_4px_12px_rgba(220,20,60,0.2)]">
                      {getYearsTip()}
                    </div>
                  )}
                  <div className="flex justify-between items-end">
                    <label className="text-[10px] text-white/40 uppercase font-black tracking-widest flex items-center gap-2">
                      <Clock size={12} className="group-hover:text-[#DC143C] transition-colors" /> {tr('Okres Spłaty', 'Laufzeit')}
                    </label>
                    <div className="text-2xl font-black text-white group-hover:text-[#DC143C] transition-colors group-hover:drop-shadow-[0_0_12px_rgba(220,20,60,0.8)]">
                      {years} <span className="text-sm text-white/40">{tr('LATA', 'JAHRE')}</span>
                    </div>
                  </div>
                  <div className="relative pt-2 pb-2">
                    <motion.input 
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      transition={{ type: "spring", stiffness: 400, damping: 17 }}
                      type="range" 
                      min="1" 
                      max="35" 
                      step="1"
                      value={years}
                      onChange={(e) => setYears(Number(e.target.value))}
                      className="w-full h-2 bg-white/10 rounded-lg glow-slider"
                      style={{
                        background: `linear-gradient(to right, #DC143C ${(years - 1) / (35 - 1) * 100}%, rgba(255,255,255,0.1) ${(years - 1) / (35 - 1) * 100}%)`
                      }}
                    />
                  </div>
                </div>

                <div className="space-y-4 group bg-black/30 p-4 rounded-2xl border border-white/5 hover:border-[#DC143C]/30 transition-colors sm:col-span-2">
                  <div className="flex justify-between items-center">
                    <label className="text-[10px] text-white/40 uppercase font-black tracking-widest flex items-center gap-2">
                      <Calculator size={12} className="group-hover:text-[#DC143C] transition-colors" /> {tr('Kwota Kredytu', 'Kreditbetrag')}
                    </label>
                    <div className="text-2xl font-black text-white group-hover:text-[#DC143C] transition-colors group-hover:drop-shadow-[0_0_12px_rgba(220,20,60,0.8)]">
                      {loanAmount.toLocaleString(locale)} <span className="text-sm text-white/40">PLN</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Result Summary */}
              <div className="bg-[#DC143C]/10 rounded-3xl p-6 border border-[#DC143C]/20 flex flex-col sm:flex-row items-center justify-between gap-6">
                <div className="text-center sm:text-left">
                  <span className="text-[10px] text-[#DC143C] uppercase font-black tracking-[0.2em] block mb-1">{tr('Miesięczna Rata', 'Monatliche Rate')}</span>
                  <p className="text-4xl font-black text-white tracking-tighter">
                    {Math.round(monthlyPayment).toLocaleString(locale)} <span className="text-xl text-white/40">{tr('zł', 'PLN')}</span>
                  </p>
                </div>
                <motion.button 
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  transition={{ type: "spring", stiffness: 400, damping: 17 }}
                  onClick={handleMatchOffer}
                  disabled={isMatching}
                  className="w-full sm:w-auto flex items-center justify-center gap-3 bg-[#DC143C] hover:bg-[#FF0000] text-white px-8 py-5 rounded-2xl font-black uppercase tracking-tighter shadow-[0_10px_20px_rgba(220,20,60,0.3)] transition-all disabled:opacity-50 active:scale-95"
                >
                  {isMatching ? (
                    <div className="w-6 h-6 border-3 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <><Zap size={20} /> {tr('Dopasuj Ofertę', 'Angebot finden')}</>
                  )}
                </motion.button>
              </div>
            </div>
          </div>

          {matchedOffer && (
            <div id="matched-offer-section" className="mt-4 animate-in fade-in slide-in-from-bottom-8 duration-1000">
              <AiOfferRecommendations 
                offers={[matchedOffer]} 
                source="mortgage"
              />
            </div>
          )}
        </div>

        {/* Right Column: Key Metrics & Charts */}
        <div className={isBrowserMode ? "lg:col-span-6 space-y-6" : "space-y-6"}>
          {/* Key Metrics Dashboard in Browser Mode */}
          {isBrowserMode && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-zinc-900 border border-white/10 rounded-2xl p-3.5">
                <p className="text-[10px] text-white/40 uppercase font-black tracking-widest mb-1">{tr('Kwota Kredytu', 'Kreditbetrag')}</p>
                <p className="text-base sm:text-lg font-black text-white">{loanAmount.toLocaleString(locale)} {tr('zł', 'PLN')}</p>
              </div>
              <div className="bg-zinc-900 border border-white/10 rounded-2xl p-3.5">
                <p className="text-[10px] text-[#DC143C] uppercase font-black tracking-widest mb-1">{tr('Miesięczna Rata', 'Monatsrate')}</p>
                <p className="text-base sm:text-lg font-black text-[#DC143C]">{Math.round(monthlyPayment).toLocaleString(locale)} {tr('zł', 'PLN')}</p>
              </div>
              <div className="bg-zinc-900 border border-white/10 rounded-2xl p-3.5">
                <p className="text-[10px] text-white/40 uppercase font-black tracking-widest mb-1">{tr('Koszt Odsetek', 'Zinskosten')}</p>
                <p className="text-base sm:text-lg font-black text-white">{Math.round(totalInterest).toLocaleString(locale)} {tr('zł', 'PLN')}</p>
              </div>
              <div className="bg-zinc-900 border border-white/10 rounded-2xl p-3.5">
                <p className="text-[10px] text-white/40 uppercase font-black tracking-widest mb-1">{tr('Wskaźnik LTV', 'LTV-Quote')}</p>
                <p className="text-base sm:text-lg font-black text-white">
                  {propertyValue > 0 ? Math.round((loanAmount / propertyValue) * 100) : 0}%
                </p>
              </div>
            </div>
          )}

          {/* Charts Section */}
          {schedule.length > 0 && (
            <div className="space-y-6">
              <div className="relative overflow-hidden rounded-[32px] bg-zinc-900 border border-white/10 p-6">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-full bg-[#DC143C]/10 flex items-center justify-center text-[#DC143C]">
                    <TrendingUp size={20} />
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-white uppercase tracking-tight">{tr('Struktura Raty', 'Ratenstruktur')}</h3>
                    <p className="text-[10px] text-white/40 uppercase font-bold tracking-widest">{tr('Podział na kapitał i odsetki', 'Aufteilung in Tilgung und Zinsen')}</p>
                  </div>
                </div>
                <div className="h-[250px] w-full text-[10px] font-bold">
                  {isChartReady && (
                    <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
                      <BarChart data={schedule} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
                        <XAxis dataKey="year" stroke="#ffffff20" tick={{fill: '#ffffff30'}} />
                        <YAxis stroke="#ffffff20" tick={{fill: '#ffffff30'}} tickFormatter={(val) => `${val / 1000}k`} />
                        <Tooltip 
                          contentStyle={{ backgroundColor: '#09090b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '16px', padding: '12px' }}
                          itemStyle={{ color: '#fff', fontSize: '12px', fontWeight: 'bold' }}
                          cursor={{ fill: 'rgba(220,20,60,0.05)' }}
                          formatter={(value: number) => [`${value.toLocaleString(locale)} ${tr('zł', 'PLN')}`, '']}
                        />
                        <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px', textTransform: 'uppercase', letterSpacing: '1px', fontSize: '9px' }} />
                        <Bar dataKey="kapital" name={tr('Kapitał', 'Tilgung')} stackId="a" fill="#ffffff" radius={[0, 0, 4, 4]} />
                        <Bar dataKey="odsetki" name={tr('Odsetki', 'Zinsen')} stackId="a" fill="#DC143C" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>
              <div className="relative overflow-hidden rounded-[32px] bg-zinc-900 border border-white/10 p-6">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-full bg-[#DC143C]/10 flex items-center justify-center text-[#DC143C]">
                    <ShieldCheck size={20} />
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-white uppercase tracking-tight">{tr('Spadek Zadłużenia', 'Schuldenabbau')}</h3>
                    <p className="text-[10px] text-white/40 uppercase font-bold tracking-widest">{tr('Progresja spłaty kapitału', 'Verlauf der Restschuld')}</p>
                  </div>
                </div>
                <div className="h-[250px] w-full text-[10px] font-bold">
                  {isChartReady && (
                    <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
                      <LineChart data={schedule} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
                        <XAxis dataKey="year" stroke="#ffffff20" tick={{fill: '#ffffff30'}} />
                        <YAxis stroke="#ffffff20" tick={{fill: '#ffffff30'}} tickFormatter={(val) => `${val / 1000}k`} />
                        <Tooltip 
                          contentStyle={{ backgroundColor: '#09090b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '16px', padding: '12px' }}
                          itemStyle={{ color: '#fff', fontSize: '12px', fontWeight: 'bold' }}
                          formatter={(value: number) => [`${value.toLocaleString(locale)} ${tr('zł', 'PLN')}`, tr('Saldo', 'Restschuld')]}
                        />
                        <Line 
                          type="monotone" 
                          dataKey="saldo" 
                          stroke="#DC143C" 
                          strokeWidth={4} 
                          dot={false} 
                          activeDot={{ r: 6, fill: '#DC143C', stroke: '#fff', strokeWidth: 2 }} 
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ========================================================
          SEKCJA OFERT BANKÓW - PORÓWNYWARKA KREDYTÓW HIPOTECZNYCH
          ======================================================== */}
      <div className="w-full max-w-6xl mx-auto mt-4 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-white/[0.08] pb-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#DC143C]/10 border border-[#DC143C]/20 text-[#DC143C] text-[10px] font-bold uppercase tracking-widest mb-1.5">
              <Building2 size={12} />
              {tr('Aktualne Oferty Banków', 'Aktuelle Bankangebote')}
            </div>
            <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight uppercase">
              {tr('Porównanie Ofert Kredytów Hipotecznych', 'Hypothekenangebote im Vergleich')}
            </h3>
            <p className="text-xs sm:text-sm text-zinc-400 mt-0.5">
              {tr(
                'Rzeczywiste stawki marż i raty przeliczone dla kwoty ',
                'Aktuelle Margen und Raten berechnet für den Betrag '
              )}
              <strong className="text-white">{loanAmount.toLocaleString(locale)} {tr('zł', 'PLN')}</strong>
              {tr(' i okresu ', ' und eine Laufzeit von ')}
              <strong className="text-white">{years} {tr('lat', 'Jahren')}</strong>.
            </p>
          </div>
          <div className="text-xs text-zinc-400 shrink-0">
            {tr('Dostępnych ofert', 'Verfügbare Angebote')}: <strong className="text-[#DC143C]">{localizedBankOffers.length}</strong>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {localizedBankOffers.map((bankOffer) => {
            const offerMonthly = calculateOfferMonthlyPayment(bankOffer.rate);
            const isCurrentSelectedRate = Math.abs(interestRate - bankOffer.rate) < 0.05;

            return (
              <div 
                key={bankOffer.id}
                className={`relative rounded-2xl p-5 flex flex-col justify-between transition-all duration-300 border ${
                  isCurrentSelectedRate
                    ? 'bg-gradient-to-b from-[#1c1822] to-[#121218] border-[#DC143C] shadow-lg shadow-[#DC143C]/20'
                    : 'bg-[#14141a] border-white/[0.08] hover:border-white/20'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      {bankOffer.badge}
                    </span>
                    <span className="text-[11px] font-bold text-zinc-400">
                      {bankOffer.bankName}
                    </span>
                  </div>

                  <h4 className="text-base font-black text-white leading-snug mb-3">
                    {bankOffer.name}
                  </h4>

                  {/* Wyliczona rata dla tego banku */}
                  <div className="p-3.5 rounded-xl bg-black/40 border border-white/[0.06] mb-4">
                    <span className="text-[9px] uppercase font-bold tracking-widest text-zinc-400 block mb-0.5">
                      {tr('Szacowana rata miesięczna', 'Geschätzte Monatsrate')}
                    </span>
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-2xl font-black text-white font-mono">
                        {Math.round(offerMonthly).toLocaleString(locale)}
                      </span>
                      <span className="text-xs font-bold text-zinc-400">{tr('zł / mc', 'PLN / Monat')}</span>
                    </div>
                    <div className="flex items-center justify-between mt-2 pt-2 border-t border-white/5 text-[11px] text-zinc-400">
                      <span>{tr('RRSO', 'Effektivzins')}: <strong className="text-white font-mono">{bankOffer.rrso}</strong></span>
                      <span>{tr('Marża', 'Marge')}: <strong className="text-white font-mono">{bankOffer.margin}</strong></span>
                      <span>{tr('Prowizja', 'Gebühr')}: <strong className="text-emerald-400 font-mono">{bankOffer.commission}</strong></span>
                    </div>
                  </div>

                  {/* Cechy */}
                  <ul className="space-y-1.5 mb-5 text-xs text-zinc-300">
                    {bankOffer.features.slice(0, 3).map((f, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <CheckCircle2 size={13} className="text-[#DC143C] shrink-0 mt-0.5" />
                        <span className="leading-snug text-zinc-300 text-[11px]">{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-2 pt-3 border-t border-white/[0.06]">
                  <button
                    type="button"
                    onClick={() => {
                      setInterestRate(bankOffer.rate);
                      window.scrollTo({ top: 120, behavior: 'smooth' });
                    }}
                    className={`w-full py-2 px-3 rounded-xl text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                      isCurrentSelectedRate
                        ? 'bg-[#DC143C]/20 text-white border border-[#DC143C]/40'
                        : 'bg-white/5 text-zinc-400 hover:text-white hover:bg-white/10 border border-white/5'
                    }`}
                  >
                    {isCurrentSelectedRate
                      ? tr("✓ Aktywna w symulatorze", "✓ Im Rechner aktiv")
                      : tr("Symuluj z tą marżą", "Mit dieser Marge simulieren")}
                  </button>

                  <a
                    href={getMortgageOfferHref(bankOffer.id, bankOffer.url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="w-full py-3 px-4 rounded-xl bg-[#DC143C] hover:bg-[#b01030] text-white text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-md shadow-[#DC143C]/20 transition-all cursor-pointer active:scale-95 text-center"
                  >
                    <span>{tr('Złóż wniosek w banku', 'Bei der Bank beantragen')}</span>
                    <ArrowRight size={14} />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {showSavedComparison && savedSimulation && (
        <>
          <div 
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40" 
            onClick={() => setShowSavedComparison(false)}
          />
          <div className="fixed inset-y-0 right-0 w-full max-w-md bg-[#0A0A0A] border-l border-[#DC143C]/30 z-50 flex flex-col shadow-2xl animate-in slide-in-from-right duration-500">
            <div className="flex items-center justify-between p-4 border-b border-white/10 shrink-0 bg-black/50">
              <h3 className="text-white font-bold uppercase tracking-widest flex items-center gap-2">
                <ArrowLeftRight className="w-5 h-5 text-[#DC143C]" />
                {tr('Porównanie', 'Vergleich')}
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
                    <p className="text-white/70 flex justify-between">{tr('Wartość', 'Wert')}: <span className="text-white font-bold">{propertyValue.toLocaleString(locale)} PLN</span></p>
                    <p className="text-white/70 flex justify-between">{tr('Wkład', 'Eigenkapital')}: <span className="text-white font-bold">{downPayment.toLocaleString(locale)} PLN</span></p>
                    <p className="text-white/70 flex justify-between">{tr('Okres', 'Laufzeit')}: <span className="text-white font-bold">{years} {tr('lat', 'Jahre')}</span></p>
                    <p className="text-white/70 flex justify-between">{tr('RRSO', 'Effektivzins')}: <span className="text-white font-bold">{interestRate}%</span></p>
                  </div>
                  <div className="bg-[#111] p-3 rounded-lg border border-white/10 mt-2">
                    <p className="text-[10px] text-[#DC143C] font-bold uppercase tracking-widest mb-1">{tr('Rata miesięczna', 'Monatliche Rate')}</p>
                    <p className="text-xl font-black text-white">{Math.round(monthlyPayment).toLocaleString(locale)} PLN</p>
                  </div>
                </div>

                {/* Zapisana Symulacja */}
                <div className="bg-white/5 p-4 rounded-xl border border-white/10 flex flex-col space-y-4">
                  <div className="flex justify-between items-center mb-2 border-b border-white/10 pb-2">
                    <h4 className="text-white font-bold uppercase tracking-widest text-white/70">{tr('Zapisana Symulacja', 'Gespeicherte Simulation')}</h4>
                    <span className="text-[10px] text-white/40">{new Date(savedSimulation.date).toLocaleDateString(locale)}</span>
                  </div>
                  <div className="space-y-2 text-sm">
                    <p className="text-white/70 flex justify-between">{tr('Wartość', 'Wert')}: <span className="text-white font-bold">{savedSimulation.propertyValue.toLocaleString(locale)} PLN</span></p>
                    <p className="text-white/70 flex justify-between">{tr('Wkład', 'Eigenkapital')}: <span className="text-white font-bold">{savedSimulation.downPayment.toLocaleString(locale)} PLN</span></p>
                    <p className="text-white/70 flex justify-between">{tr('Okres', 'Laufzeit')}: <span className="text-white font-bold">{savedSimulation.years} {tr('lat', 'Jahre')}</span></p>
                    <p className="text-white/70 flex justify-between">{tr('RRSO', 'Effektivzins')}: <span className="text-white font-bold">{savedSimulation.interestRate}%</span></p>
                  </div>
                  <div className="bg-[#111] p-3 rounded-lg border border-white/10 mt-2">
                    <p className="text-[10px] text-white/50 font-bold uppercase tracking-widest mb-1">{tr('Rata miesięczna', 'Monatliche Rate')}</p>
                    <p className="text-xl font-black text-white">{Math.round(savedSimulation.monthlyPayment).toLocaleString(locale)} PLN</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Informacja prawna / Nota o charakterze orientacyjnym */}
      <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 text-[11px] text-zinc-500 leading-relaxed text-center sm:text-left mt-6">
        {tr(
          '* Symulacja kredytu hipotecznego oraz wyliczenia harmonogramu i nadpłat mają charakter wyłącznie edukacyjno-poglądowy. Rzeczywiste warunki kredytu hipotecznego (w tym marża, wskaźnik WIBOR/WIRON, ubezpieczenia pomostowe i koszty okołokredytowe) określa bank w decyzji kredytowej. Wyliczenie nie stanowi oferty handlowej w rozumieniu art. 66 Kodeksu Cywilnego.',
          '* Die Hypothekensimulation sowie Tilgungs- und Sondertilgungsberechnungen dienen ausschließlich zu Informations- und Bildungszwecken. Die tatsächlichen Kreditkonditionen (einschließlich Marge, WIBOR/WIRON-Referenzzins, Zwischenversicherungen und Nebenkosten) legt die Bank in ihrer Kreditentscheidung fest. Diese Berechnung stellt kein verbindliches Angebot dar.'
        )}
      </div>

      <FinancialReportModal
        isOpen={showReportModal}
        onClose={() => setShowReportModal(false)}
        title={tr('Raport Kredytu Hipotecznego', 'Hypothekenbericht')}
        reportText={generateTextReport()}
      />
    </div>
  );
}
