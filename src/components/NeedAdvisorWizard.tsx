import React, { useEffect, useState, useRef } from 'react';
import { X, ArrowRight, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { trackFunnelEvent } from '../lib/analyticsConsent';

interface NeedAdvisorWizardProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectRoute: (route: string, reason: string) => void;
}

type GoalAnswer = 'borrow' | 'account' | 'reduce' | 'save' | 'company' | 'skip';
type PriorityAnswer = 'lowest_cost' | 'fast_check' | 'bonus' | 'skip';
type HorizonAnswer = 'short' | 'long' | 'skip';

export const NeedAdvisorWizard: React.FC<NeedAdvisorWizardProps> = ({
  isOpen,
  onClose,
  onSelectRoute,
}) => {
  const { tr } = useLanguage();
  const [step, setStep] = useState<number>(0);
  const [goal, setGoal] = useState<GoalAnswer>('skip');
  const [priority, setPriority] = useState<PriorityAnswer>('skip');
  const [horizon, setHorizon] = useState<HorizonAnswer>('skip');
  const closeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setStep(0);
    setGoal('skip');
    setPriority('skip');
    setHorizon('skip');
    closeRef.current?.focus();
    trackFunnelEvent('wizard_opened', { step: 'start' });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const getRecommendation = () => {
    if (goal === 'company') {
      return {
        route: '/firma',
        label: tr('Analiza firmy (NIP / KRS)', 'Firmenanalyse (NIP / KRS)'),
        reason: tr(
          'Wybrałeś ścieżkę firmową — przejdziesz od razu do podglądu danych rejestrowych KRS/MF oraz oceny ryzyka kontrahenta.',
          'Sie haben den Unternehmenspfad gewählt — starten Sie direkt mit Registerdaten (KRS/MF).'
        ),
        cta: tr('Zobacz przykładowy raport firmy', 'Beispielbericht ansehen'),
      };
    }

    if (goal === 'account' || priority === 'bonus') {
      return {
        route: '/konta',
        label: tr('Ranking kont z czytelnymi warunkami premii', 'Konten mit transparenten Prämienbedingungen'),
        reason: tr(
          'Najpierw pokażemy różnicę między opłatą za konto, warunkiem aktywności i rodzajem bonusu (premia gotówkowa vs cashback).',
          'Wir trennen Kontogebühren, Aktivitätsbedingungen und Art des Bonus (Direktprämie vs. Cashback).'
        ),
        cta: tr('Przejdź do porównania kont', 'Zum Kontovergleich'),
      };
    }

    if (goal === 'reduce') {
      return {
        route: '/loan?goal=debt',
        label: tr('Konsolidacja i obniżenie miesięcznej raty', 'Umschuldung & Ratenreduzierung'),
        reason: tr(
          'Sprawdzisz, czy połączenie obecnych zobowiązań realnie obniża ratę i jak wpływa na całkowity koszt spłaty w dłuższym okresie.',
          'Prüfen Sie, ob eine Bündelung Ihre Rate senkt und wie sich die Gesamtkosten verändern.'
        ),
        cta: tr('Sprawdź wariant konsolidacji', 'Umschuldung prüfen'),
      };
    }

    if (goal === 'save') {
      return {
        route: '/savings',
        label: tr('Planer celu oszczędnościowego i lokat', 'Sparziel- und Festgeldplaner'),
        reason: tr(
          'Obliczysz nominalny efekt regularnych wpłat i horyzontu czasowego, z jasnym zastrzeżeniem wpływu inflacji i podatku.',
          'Berechnen Sie die Wirkung regelmäßiger Sparraten inklusive Inflationshinweis.'
        ),
        cta: tr('Otwórz kalkulator oszczędzania', 'Sparrechner öffnen'),
      };
    }

    if (goal === 'borrow' && horizon === 'long') {
      return {
        route: '/mortgage',
        label: tr('Symulator kredytu hipotecznego', 'Hypothekenrechner'),
        reason: tr(
          'Dla długiego horyzontu finansowania kluczowe są wkład własny, ryzyko zmiany stóp oraz pełne koszty okołokredytowe.',
          'Bei langfristiger Finanzierung zählen Eigenkapital, Zinsrisiko und Nebenkosten.'
        ),
        cta: tr('Otwórz symulator hipoteki', 'Hypothekenrechner öffnen'),
      };
    }

    if (goal === 'borrow' || priority === 'lowest_cost') {
      return {
        route: '/loan',
        label: tr('Kalkulator raty i całkowitego kosztu kredytu', 'Raten- & Gesamtkostenrechner'),
        reason: tr(
          'Zaczniesz od szacunku orientacyjnego raty i całkowitego kosztu, a następnie porównasz oferty według tych samych parametrów.',
          'Starten Sie mit einer Schätzung von Rate und Gesamtkosten und vergleichen Sie danach Angebote.'
        ),
        cta: tr('Oblicz ratę i porównaj koszt', 'Rate & Kosten berechnen'),
      };
    }

    return {
      route: '/loan',
      label: tr('Bezpieczny punkt startowy: kalkulator kosztów', 'Sicherer Start: Kostenrechner'),
      reason: tr(
        'Ponieważ pominąłeś część pytań, zaczynamy od bezpłatnego kalkulatora szacunkowego — w każdej chwili możesz zmienić kategorię w menu bocznym.',
        'Da Sie Fragen übersprungen haben, starten wir mit dem kostenlosen Schätzrechner — Kategorie jederzeit wechselbar.'
      ),
      cta: tr('Przejdź do kalkulatora', 'Zum Rechner'),
    };
  };

  const recommendation = getRecommendation();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#030712]/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wizard-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-2xl bg-[#0B1733] border border-slate-500/30 shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-700/60 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs text-[#22D3EE] font-medium">
              {step < 3
                ? tr(`Pytanie ${step + 1} z 3`, `Frage ${step + 1} von 3`)
                : tr('Proponowana ścieżka', 'Empfohlener Pfad')}
            </p>
            <h2 id="wizard-title" className="text-lg font-bold text-white">
              {tr('Pomóż mi wybrać', 'Auswahlhilfe')}
            </h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label={tr('Zamknij kreator', 'Schließen')}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {step === 0 && (
            <>
              <p className="text-sm font-medium text-slate-100">
                {tr('Czego najbardziej potrzebujesz dzisiaj?', 'Was brauchen Sie heute am ehesten?')}
              </p>
              <div className="grid grid-cols-1 gap-2">
                {[
                  { id: 'borrow', label: tr('Szukam finansowania (kredyt / pożyczka)', 'Ich suche eine Finanzierung') },
                  { id: 'account', label: tr('Chcę konto osobiste z przejrzystą premią', 'Ich suche ein Konto mit Prämie') },
                  { id: 'reduce', label: tr('Chcę obniżyć obecne raty (konsolidacja)', 'Ich möchte laufende Raten senken') },
                  { id: 'save', label: tr('Szukam miejsca dla oszczędności', 'Ich möchte Ersparnisse anlegen') },
                  { id: 'company', label: tr('Sprawdzam firmę lub kontrahenta (NIP/KRS)', 'Ich prüfe ein Unternehmen (NIP/KRS)') },
                  { id: 'skip', label: tr('Nie wiem / Pomiń', 'Weiß nicht / Überspringen') },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setGoal(opt.id as GoalAnswer);
                      setStep(1);
                    }}
                    className={`w-full text-left px-4 py-3 rounded-xl border text-xs sm:text-sm transition-colors cursor-pointer flex items-center justify-between ${
                      goal === opt.id && opt.id !== 'skip'
                        ? 'bg-[#22D3EE]/12 border-[#22D3EE]/50 text-white'
                        : 'bg-[#0E1B36] hover:bg-[#132347] border-slate-700/70 text-slate-200'
                    }`}
                  >
                    <span>{opt.label}</span>
                    <ArrowRight size={14} className="text-slate-400 shrink-0" />
                  </button>
                ))}
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <p className="text-sm font-medium text-slate-100">
                {tr('Co jest najważniejsze przy decyzji?', 'Was ist Ihnen bei der Entscheidung am wichtigsten?')}
              </p>
              <div className="grid grid-cols-1 gap-2">
                {[
                  { id: 'lowest_cost', label: tr('Najniższy całkowity koszt (RRSO i opłaty)', 'Niedrigste Gesamtkosten (RRSO & Gebühren)') },
                  { id: 'fast_check', label: tr('Szybka symulacja bez składania wniosku', 'Schnelle Schätzung ohne Antrag') },
                  { id: 'bonus', label: tr('Jasne warunki premii na start', 'Klare Prämienbedingungen') },
                  { id: 'skip', label: tr('Nie wiem / Pomiń', 'Weiß nicht / Überspringen') },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setPriority(opt.id as PriorityAnswer);
                      setStep(2);
                    }}
                    className="w-full text-left px-4 py-3 rounded-xl border bg-[#0E1B36] hover:bg-[#132347] border-slate-700/70 text-slate-200 text-xs sm:text-sm transition-colors cursor-pointer flex items-center justify-between"
                  >
                    <span>{opt.label}</span>
                    <ArrowRight size={14} className="text-slate-400 shrink-0" />
                  </button>
                ))}
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <p className="text-sm font-medium text-slate-100">
                {tr('Jaki horyzont czasowy rozważasz?', 'Welchen Zeithorizont planen Sie?')}
              </p>
              <div className="grid grid-cols-1 gap-2">
                {[
                  { id: 'short', label: tr('Krótki lub średni (do kilku lat)', 'Kurz bis mittelfristig (wenige Jahre)') },
                  { id: 'long', label: tr('Długoterminowy (np. mieszkanie / hipoteka)', 'Langfristig (z. B. Immobilie)') },
                  { id: 'skip', label: tr('Nie wiem / Pomiń', 'Weiß nicht / Überspringen') },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setHorizon(opt.id as HorizonAnswer);
                      setStep(3);
                      trackFunnelEvent('wizard_completed', { category: goal, step: 'result' });
                    }}
                    className="w-full text-left px-4 py-3 rounded-xl border bg-[#0E1B36] hover:bg-[#132347] border-slate-700/70 text-slate-200 text-xs sm:text-sm transition-colors cursor-pointer flex items-center justify-between"
                  >
                    <span>{opt.label}</span>
                    <ArrowRight size={14} className="text-slate-400 shrink-0" />
                  </button>
                ))}
              </div>
            </>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-[#060D1F] border border-[#22C55E]/35 space-y-2">
                <div className="flex items-center gap-2 text-[#39FF88] text-xs font-semibold">
                  <CheckCircle2 size={15} />
                  <span>{tr('Sugerowana ścieżka', 'Vorgeschlagener Weg')}</span>
                </div>
                <p className="text-base font-bold text-white">{recommendation.label}</p>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {recommendation.reason}
                </p>
              </div>

              <p className="text-[11px] text-slate-400 leading-relaxed">
                {tr(
                  'To podpowiedź nawigacyjna oparta wyłącznie na Twoich odpowiedziach — nie jest indywidualną poradą finansową.',
                  'Dies ist ein Navigationshinweis auf Basis Ihrer Antworten und keine individuelle Finanzberatung.'
                )}
              </p>

              <button
                type="button"
                onClick={() => {
                  onSelectRoute(recommendation.route, recommendation.reason);
                  onClose();
                }}
                className="rf-btn-primary w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm cursor-pointer min-h-[44px]"
              >
                <span>{recommendation.cta}</span>
                <ArrowRight size={16} />
              </button>
            </div>
          )}

          {step > 0 && (
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors cursor-pointer pt-1"
            >
              <ArrowLeft size={13} />
              <span>{tr('Wróć do poprzedniego pytania', 'Zurück')}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
