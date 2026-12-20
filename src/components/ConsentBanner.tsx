import React, { useEffect, useState } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import {
  ConsentStatus,
  getAnalyticsConsent,
  setAnalyticsConsent,
  subscribeAnalyticsConsent,
} from '../lib/analyticsConsent';

export const ConsentBanner: React.FC = () => {
  const { tr } = useLanguage();
  const [status, setStatus] = useState<ConsentStatus>(() => getAnalyticsConsent());
  const [showDetails, setShowDetails] = useState(false);

  useEffect(() => {
    return subscribeAnalyticsConsent(setStatus);
  }, []);

  if (status !== 'unset') return null;

  return (
    <div
      role="region"
      aria-label={tr('Ustawienia zgody na pomiary analityczne', 'Einwilligungseinstellungen für Analyse')}
      className="fixed bottom-3 left-3 right-3 sm:left-auto sm:right-5 sm:bottom-5 sm:max-w-md z-50 rounded-2xl bg-[#0B1733]/98 border border-slate-500/30 shadow-2xl p-4 text-slate-200 backdrop-blur-md"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <ShieldCheck size={18} className="text-[#22D3EE] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="text-xs font-bold text-white font-display">
              {tr('Zgoda na anonimowe pomiary ścieżki', 'Anonyme Pfadmessung')}
            </p>
            <p className="text-[11px] leading-relaxed text-slate-300">
              {tr(
                'Pomiary uruchamiamy wyłącznie po Twojej zgodzie. Nie zapisujemy e-maili, numerów NIP/KRS ani kwot kredytu w analityce.',
                'Messungen starten erst nach Ihrer Zustimmung. Wir speichern keine E-Mails, NIP/KRS oder Kreditbeträge in der Analyse.'
              )}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setAnalyticsConsent('rejected')}
          aria-label={tr('Odrzuć i zamknij', 'Ablehnen und schließen')}
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
        >
          <X size={15} />
        </button>
      </div>

      {showDetails && (
        <div className="mt-3 p-2.5 rounded-xl bg-[#060D1F] border border-slate-700/60 text-[11px] text-slate-300 space-y-1 leading-relaxed">
          <p>
            {tr(
              'Zakres zdarzeń po zgodzie: wybór potrzeby, użycie kreatora, ukończenie kalkulatora, otwarcie warunków oferty, przejście do partnera oraz podgląd raportu B2B.',
              'Ereignisse nach Zustimmung: Bedürfniswahl, Assistent, Rechner-Abschluss, Öffnen von Angebotsbedingungen, Partnerklick und B2B-Vorschau.'
            )}
          </p>
          <p className="text-slate-400">
            {tr(
              'Ustawienie możesz zmienić w każdej chwili w stopce strony.',
              'Die Einstellung lässt sich jederzeit im Footer ändern.'
            )}
          </p>
        </div>
      )}

      <div className="mt-3.5 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setAnalyticsConsent('accepted')}
          className="rf-btn-primary px-3.5 py-2 rounded-xl text-xs cursor-pointer min-h-[38px]"
        >
          {tr('Akceptuj pomiary', 'Akzeptieren')}
        </button>
        <button
          type="button"
          onClick={() => setAnalyticsConsent('rejected')}
          className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-200 bg-white/5 hover:bg-white/10 border border-slate-600/40 transition-colors cursor-pointer min-h-[38px]"
        >
          {tr('Odrzuć', 'Ablehnen')}
        </button>
        <button
          type="button"
          onClick={() => setShowDetails((prev) => !prev)}
          className="px-2 py-2 text-[11px] font-medium text-[#22D3EE] hover:text-white transition-colors cursor-pointer"
        >
          {showDetails ? tr('Ukryj szczegóły', 'Weniger') : tr('Szczegóły', 'Details')}
        </button>
      </div>
    </div>
  );
};
