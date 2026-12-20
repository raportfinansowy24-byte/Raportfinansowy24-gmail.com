import React, { useEffect, useRef } from 'react';
import { X, ExternalLink, AlertTriangle, ShieldCheck, Info } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { Offer } from '../services/apiClient';
import { AFFILIATE_DISCLOSURE } from '../data/editorialContent';
import { trackFunnelEvent } from '../lib/analyticsConsent';
import { buildTrackedPath, readContentAttribution } from '../lib/attribution';

interface OfferComparisonModalProps {
  offer: Offer | null;
  source?: string;
  onClose: () => void;
}

export const OfferComparisonModal: React.FC<OfferComparisonModalProps> = ({
  offer,
  source = 'home-comparison',
  onClose,
}) => {
  const { language, tr } = useLanguage();
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!offer) return;
    closeButtonRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [offer, onClose]);

  if (!offer) return null;

  const entries = offer.params ? Object.entries(offer.params) : [];
  const hasRrso = entries.some(([k]) => k.toLowerCase().includes('rrso'));
  const needsRefresh =
    offer.freshnessStatus === 'stale' ||
    offer.freshnessStatus === 'unknown' ||
    offer.verificationStatus !== 'verified' ||
    !offer.lastCheckedDate;
  const formattedCheckedDate = (() => {
    const raw = offer.lastSyncedAt || offer.lastCheckedDate;
    if (!raw) return null;
    const parsed = Date.parse(raw);
    if (!Number.isFinite(parsed)) return raw;
    try {
      return new Intl.DateTimeFormat(language === 'de' ? 'de-DE' : 'pl-PL', {
        timeZone: 'Europe/Warsaw',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(parsed));
    } catch {
      return raw.slice(0, 16).replace('T', ' ');
    }
  })();
  const attribution = readContentAttribution();
  const partnerHref = buildTrackedPath(
    `/api/go?offerId=${encodeURIComponent(offer.id)}&source=${encodeURIComponent(source)}`,
    attribution
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#030712]/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="offer-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl rounded-2xl bg-[#0B1733] border border-slate-500/30 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-700/60 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs text-[#22D3EE] font-medium">
              {tr('Krok 1 z 2 · Warunki i pełne koszty przed przejściem', 'Schritt 1 von 2 · Bedingungen & Kosten')}
            </p>
            <h2 id="offer-modal-title" className="text-lg sm:text-xl font-bold text-white mt-0.5 leading-snug">
              {offer.name}
            </h2>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label={tr('Zamknij podgląd warunków', 'Schließen')}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="p-6 space-y-5 overflow-y-auto custom-scrollbar text-sm text-slate-200">
          {/* Source & verification status */}
          <div
            className={`p-3.5 rounded-xl border text-xs leading-relaxed flex items-start gap-2.5 ${
              needsRefresh
                ? 'bg-amber-500/10 border-amber-400/35 text-amber-100'
                : 'bg-emerald-500/10 border-emerald-400/30 text-emerald-100'
            }`}
          >
            {needsRefresh ? (
              <AlertTriangle size={16} className="text-amber-300 shrink-0 mt-0.5" />
            ) : (
              <ShieldCheck size={16} className="text-emerald-300 shrink-0 mt-0.5" />
            )}
            <div className="space-y-0.5">
              <p className="font-semibold">
                {tr('Źródło danych:', 'Datenquelle:')}{' '}
                <span>{offer.sourceLabel || tr('Tomasz Money (toomasz-money.oferty-kredytowe.pl)', 'Tomasz Money (toomasz-money.oferty-kredytowe.pl)')}</span>
                {' · '}
                {formattedCheckedDate
                  ? tr(`Ostatnia synchronizacja: ${formattedCheckedDate}`, `Zuletzt synchronisiert: ${formattedCheckedDate}`)
                  : tr('Wymaga weryfikacji', 'Prüfung erforderlich')}
              </p>
              {needsRefresh && (
                <p className="text-amber-200/90">
                  {tr(
                    'Wiążące oprocentowanie, prowizję, przykład reprezentatywny oraz regulamin promocji sprawdź bezpośrednio w dokumencie banku przed złożeniem wniosku.',
                    'Verbindliche Zinsen, Gebühren, repräsentatives Beispiel und Aktionsregeln prüfen Sie bitte direkt bei der Bank.'
                  )}
                </p>
              )}
            </div>
          </div>

          {/* Key parameters table */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-slate-400 font-display">
              {tr('Kluczowe parametry z katalogu', 'Wichtige Parameter aus dem Katalog')}
            </h3>
            {entries.length > 0 ? (
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 border-y border-slate-700/50 py-3">
                {entries.map(([key, value]) => (
                  <div key={key} className="flex items-baseline justify-between gap-2 text-xs">
                    <dt className="text-slate-400 capitalize">{key}</dt>
                    <dd className="font-mono tabular-nums font-semibold text-white text-right">{value}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="text-xs text-slate-400 border-y border-slate-700/50 py-3">
                {tr(
                  'Katalog nie przekazał jeszcze szczegółowych parametrów kosztowych (np. RRSO lub przykładu reprezentatywnego). Sprawdź je przed decyzją w dokumentach banku.',
                  'Der Katalog liefert noch keine vollständigen Kostenparameter (z. B. RRSO). Bitte prüfen Sie die Bankunterlagen.'
                )}
              </p>
            )}
          </div>

          {/* Bonus breakdown or credit cost note */}
          {(offer.bonusBreakdown || offer.totalCostNote || offer.representativeExample) && (
            <div className="space-y-2 text-xs leading-relaxed">
              {offer.representativeExample && (
                <p className="text-slate-200">
                  <strong className="text-white">{tr('Przykład reprezentatywny:', 'Repräsentatives Beispiel:')}</strong>{' '}
                  {offer.representativeExample}
                </p>
              )}
              {offer.totalCostNote && (
                <p className="text-slate-300">
                  <strong className="text-white">{tr('Koszt całkowity i warunki:', 'Gesamtkosten & Bedingungen:')}</strong>{' '}
                  {offer.totalCostNote}
                </p>
              )}
              {offer.bonusBreakdown && (
                <p className="text-slate-300">
                  <strong className="text-white">{tr('Jak rozumieć kwotę premii:', 'So verstehen Sie die Prämie:')}</strong>{' '}
                  {offer.bonusBreakdown}
                </p>
              )}
            </div>
          )}

          {/* Key fees */}
          {offer.keyFees && (
            <div className="text-xs leading-relaxed">
              <p className="font-semibold text-white mb-1">
                {tr('Kluczowe opłaty i wymogi aktywności', 'Wichtige Gebühren & Bedingungen')}
              </p>
              <p className="text-slate-300">{offer.keyFees}</p>
            </div>
          )}

          {/* Features */}
          {offer.features && offer.features.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-white mb-1.5">
                {tr('Zakres oferty', 'Leistungsübersicht')}
              </p>
              <ul className="space-y-1 text-xs text-slate-300 list-disc pl-4">
                {offer.features.map((feat, i) => (
                  <li key={i}>{feat}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Missing RRSO reminder for credit categories */}
          {!hasRrso &&
            (offer.category.includes('kredyt') || offer.category.includes('pozycz')) && (
              <p className="text-[11px] text-amber-200/90">
                {tr(
                  'Brak wartości RRSO w feedzie dla tej propozycji — nie można jej bezpośrednio porównać cenowo bez sprawdzenia formularza informacyjnego banku.',
                  'Kein RRSO-Wert im Feed vorhanden — bitte prüfen Sie das Informationsblatt der Bank.'
                )}
              </p>
            )}

          {/* Affiliate disclosure right before step 2 CTA */}
          <div className="flex items-start gap-2 pt-3 border-t border-slate-700/50 text-[11px] text-slate-400 leading-relaxed">
            <Info size={14} className="text-[#22D3EE] shrink-0 mt-0.5" />
            <p>{language === 'de' ? AFFILIATE_DISCLOSURE.shortDe : AFFILIATE_DISCLOSURE.shortPl}</p>
          </div>
        </div>

        {/* Footer actions */}
        <div className="px-6 py-4 border-t border-slate-700/60 bg-[#071024] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 transition-colors cursor-pointer min-h-[42px]"
          >
            {tr('Wróć do porównania', 'Zurück zum Vergleich')}
          </button>

          <a
            href={partnerHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() =>
              trackFunnelEvent('partner_click', {
                offerId: offer.id,
                category: offer.category,
                step: 'modal_step_2',
              })
            }
            className="rf-btn-primary inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm min-h-[44px] whitespace-nowrap"
          >
            <span>{tr('Przejdź do banku', 'Zur Bank wechseln')}</span>
            <ExternalLink size={15} />
          </a>
        </div>
      </div>
    </div>
  );
};
