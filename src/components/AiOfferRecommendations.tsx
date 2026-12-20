import React, { useState, useEffect } from 'react';
import { Offer } from '../services/aiOfferService';
import { ShieldCheck, Clock, ArrowRight, TrendingUp, CheckCircle2, Lock, RefreshCw, AlertTriangle, Info } from 'lucide-react';
import { motion } from 'motion/react';
import { useLanguage } from '../context/LanguageContext';
import { AFFILIATE_DISCLOSURE } from '../data/editorialContent';

interface DailyOfferStatus {
  offerId: string | null;
  campaignActive: boolean | null;
  httpStatus: number | null;
  verificationError?: string | null;
  verifiedAt: string | null;
  verifiedDateDisplay: string | null;
  verifiedTimeDisplay: string | null;
  nextRefreshAt: string | null;
  refreshCycleLabel: string;
  catalogTotalOffers: number;
  catalogLastSyncedAt?: string | null;
  catalogFreshnessStatus?: 'fresh' | 'stale' | 'unknown';
  offerClicksToday: number;
  totalClicksToday: number;
}

export function AiOfferRecommendations({
  offers,
  onSelectOffer,
  source = 'ai-recommendation',
}: {
  offers: Offer[];
  onSelectOffer?: (offer: Offer) => void;
  source?: string;
}) {
  const { tr, locale } = useLanguage();
  const [dailyStatusMap, setDailyStatusMap] = useState<Record<string, DailyOfferStatus>>({});

  useEffect(() => {
    let cancelled = false;
    const primaryOffer = offers[0];
    if (!primaryOffer?.id) return;

    const loadDailyStatus = async () => {
      try {
        const res = await fetch(`/api/offers/daily-status?offerId=${encodeURIComponent(primaryOffer.id)}`);
        if (!res.ok) return;
        const data = (await res.json()) as DailyOfferStatus;
        if (!cancelled) {
          setDailyStatusMap((prev) => ({
            ...prev,
            [primaryOffer.id]: data,
          }));
        }
      } catch {
        // nie zakładamy statusu active przy błędzie sieci
      }
    };

    void loadDailyStatus();
    return () => {
      cancelled = true;
    };
  }, [offers]);

  const buildOfferHref = (offer: Offer): string | null => {
    const cleanId = offer.id?.trim();
    if (!cleanId) return null;
    return `/api/go?offerId=${encodeURIComponent(cleanId)}&source=${encodeURIComponent(source)}`;
  };

  const formatSyncDate = (iso?: string | null): string | null => {
    if (!iso) return null;
    const parsed = Date.parse(iso);
    if (!Number.isFinite(parsed)) return null;
    try {
      return new Intl.DateTimeFormat(locale, {
        timeZone: 'Europe/Warsaw',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(parsed));
    } catch {
      return iso.slice(0, 16).replace('T', ' ');
    }
  };

  if (!offers || offers.length === 0) {
    return (
      <div className="w-full max-w-lg mx-auto rf-panel p-6 text-center space-y-2">
        <AlertTriangle size={24} className="text-amber-300 mx-auto" />
        <p className="text-sm font-bold text-white">
          {tr('Brak dopasowanych ofert w aktualnym katalogu', 'Keine passenden Angebote im aktuellen Katalog')}
        </p>
        <p className="text-xs text-[#A8B8D8]">
          {tr(
            'Nie wyświetlamy ofert zastępczych spoza wybranej kategorii. Zmień kryteria wyszukiwania lub sprawdź ponownie po następnej synchronizacji.',
            'Wir zeigen keine Ersatzangebote aus fremden Kategorien. Bitte ändern Sie die Kriterien oder prüfen Sie es nach der nächsten Synchronisierung.'
          )}
        </p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-lg mx-auto space-y-5 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex flex-col items-center text-center space-y-2 mb-4">
        <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white leading-tight tracking-tight">
          {tr('Dopasowanie z ', 'Auswahl aus dem ')}
          <span className="text-[#22D3EE]">{tr('katalogu ofert', 'Angebotskatalog')}</span>
        </h2>
        <p className="text-[#A8B8D8] text-xs sm:text-sm max-w-md">
          {tr(
            'Prezentujemy wyłącznie parametry obecne w katalogu źródłowym. Najpierw sprawdź warunki i datę weryfikacji, potem przejdź do strony partnera.',
            'Wir zeigen nur Werte aus dem Quellkatalog. Prüfen Sie zuerst Bedingungen und Prüfdatum, bevor Sie zum Partner wechseln.'
          )}
        </p>
      </div>

      <motion.div
        className="space-y-6"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
      >
        {offers.map((offer) => {
          const daily = dailyStatusMap[offer.id];
          const href = buildOfferHref(offer);
          const syncDisplay =
            formatSyncDate(offer.lastSyncedAt || daily?.catalogLastSyncedAt) ||
            (daily?.verifiedDateDisplay
              ? `${daily.verifiedDateDisplay}${daily.verifiedTimeDisplay ? ` (${daily.verifiedTimeDisplay})` : ''}`
              : null);
          const isStale =
            offer.freshnessStatus === 'stale' ||
            offer.freshnessStatus === 'unknown' ||
            daily?.catalogFreshnessStatus === 'stale';
          const statusVerifiedActive = daily?.campaignActive === true && !isStale;
          const paramEntries = offer.params ? Object.entries(offer.params).slice(0, 4) : [];

          return (
            <div key={offer.id} className="rf-panel p-5 sm:p-6 space-y-4 border border-[#22D3EE]/30">
              {/* 1. Status weryfikacji i źródło */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-semibold ${
                    statusVerifiedActive
                      ? 'bg-[#39FF88]/10 text-[#39FF88] border-[#39FF88]/30'
                      : 'bg-amber-500/10 text-amber-200 border-amber-400/30'
                  }`}
                >
                  {statusVerifiedActive ? <ShieldCheck size={13} /> : <AlertTriangle size={13} />}
                  <span>
                    {statusVerifiedActive
                      ? tr('Link aktywny', 'Link aktiv')
                      : daily?.campaignActive === false
                      ? tr('Link wymaga sprawdzenia', 'Link prüfen')
                      : isStale
                      ? tr('Wymaga weryfikacji', 'Prüfung erforderlich')
                      : tr('Weryfikacja w toku', 'Prüfung läuft')}
                  </span>
                </div>

                {daily && daily.catalogTotalOffers > 0 && (
                  <span className="text-[11px] font-mono text-[#94A8CC] tabular-nums">
                    {tr('Katalog:', 'Katalog:')} {daily.catalogTotalOffers} {tr('ofert', 'Angebote')}
                  </span>
                )}
              </div>

              {/* 2. Nazwa i źródło */}
              <div className="space-y-1">
                <p className="text-[11px] text-[#22D3EE] font-semibold">
                  {offer.sourceLabel || 'Tomasz Money (toomasz-money.oferty-kredytowe.pl)'}
                </p>
                <h3 className="font-display text-xl sm:text-2xl font-extrabold text-white leading-snug">
                  {offer.name}
                </h3>
              </div>

              {/* 3. Opis / podstawa dopasowania */}
              {offer.description && (
                <div className="rounded-xl p-3.5 bg-[#060D1F]/70 border border-white/[0.08] text-xs sm:text-sm text-[#C7D4EE] leading-relaxed">
                  {offer.description}
                </div>
              )}

              {/* 4. Wyłącznie rzeczywiste parametry z katalogu */}
              {paramEntries.length > 0 || offer.rrso || offer.maxAmount || offer.decisionTime ? (
                <div className="grid grid-cols-2 gap-2.5">
                  {offer.rrso && !isStale && (
                    <div className="bg-[#060D1F]/70 p-3 rounded-xl border border-white/[0.08]">
                      <div className="flex items-center justify-between text-[#94A8CC] text-[10px] font-semibold mb-0.5">
                        <span>{tr('RRSO / Stawka', 'Eff. Zins')}</span>
                        <TrendingUp size={12} className="text-[#22D3EE]" />
                      </div>
                      <p className="text-sm sm:text-base font-bold text-white font-mono">{offer.rrso}</p>
                    </div>
                  )}
                  {offer.decisionTime && (
                    <div className="bg-[#060D1F]/70 p-3 rounded-xl border border-white/[0.08]">
                      <div className="flex items-center justify-between text-[#94A8CC] text-[10px] font-semibold mb-0.5">
                        <span>{tr('Czas decyzji', 'Bearbeitung')}</span>
                        <Clock size={12} className="text-[#39FF88]" />
                      </div>
                      <p className="text-sm sm:text-base font-bold text-white font-mono">{offer.decisionTime}</p>
                    </div>
                  )}
                  {offer.maxAmount && !isStale && (
                    <div className="col-span-2 bg-[#060D1F]/70 p-3 rounded-xl border border-white/[0.08]">
                      <span className="text-[10px] text-[#94A8CC] font-semibold block mb-0.5">
                        {tr('Kwota / parametr z katalogu', 'Betrag / Katalogparameter')}
                      </span>
                      <p className="text-base font-bold text-white font-mono">{offer.maxAmount}</p>
                    </div>
                  )}
                  {paramEntries.map(([k, v]) => (
                    <div key={k} className="bg-[#060D1F]/60 p-3 rounded-xl border border-white/[0.06]">
                      <span className="text-[10px] text-[#94A8CC] capitalize block">{k}</span>
                      <span className="text-xs sm:text-sm font-semibold text-white font-mono">
                        {isStale && /premi|bonus|zwrot|cashback/i.test(k)
                          ? tr('Wymaga weryfikacji', 'Prüfung erforderlich')
                          : v}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-400/20 text-xs text-amber-100">
                  {tr(
                    'Katalog źródłowy nie udostępnił szczegółowych parametrów liczbowych (np. RRSO lub kwoty premii). Sprawdź je przed decyzją w dokumentach partnera.',
                    'Der Quellkatalog enthält keine detaillierten Zahlenwerte (z. B. Effektivzins). Bitte prüfen Sie diese direkt beim Partner.'
                  )}
                </div>
              )}

              {/* 5. Cechy z katalogu */}
              {offer.features && offer.features.length > 0 && (
                <ul className="space-y-1.5 text-xs text-[#C7D4EE]">
                  {offer.features.slice(0, 4).map((feat, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2 size={14} className="text-[#39FF88] shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              )}

              {/* 6. Data weryfikacji i informacja o afiliacji PRZED przyciskiem */}
              <div className="space-y-2 pt-3 border-t border-white/[0.08] text-[11px] text-[#A8B8D8]">
                <div className="flex items-center gap-1.5">
                  <RefreshCw size={12} className="text-[#22D3EE] shrink-0" />
                  <span>
                    {syncDisplay
                      ? tr(`Ostatnia synchronizacja: ${syncDisplay}`, `Zuletzt synchronisiert: ${syncDisplay}`)
                      : tr('Status synchronizacji: wymaga odświeżenia', 'Sync-Status: Aktualisierung erforderlich')}
                  </span>
                </div>
                <div className="flex items-start gap-1.5">
                  <Info size={12} className="text-[#22D3EE] shrink-0 mt-0.5" />
                  <p className="leading-relaxed">
                    {tr(AFFILIATE_DISCLOSURE.shortPl, AFFILIATE_DISCLOSURE.shortDe)}
                  </p>
                </div>
              </div>

              {/* 7. CTA do partnera */}
              {href ? (
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectOffer?.(offer);
                  }}
                  className="rf-btn-primary flex items-center justify-center gap-2 w-full py-3.5 px-5 rounded-xl text-sm font-bold cursor-pointer"
                >
                  <span>{tr('Sprawdź warunki u partnera', 'Konditionen beim Partner prüfen')}</span>
                  <ArrowRight size={17} />
                </a>
              ) : null}

              {/* 8. Wyłącznie realne kliknięcia z trackera */}
              <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[#94A8CC] border-t border-white/[0.06]">
                <span className="tabular-nums">
                  {daily && daily.offerClicksToday > 0
                    ? tr(`Kliknięcia tej oferty dziś: ${daily.offerClicksToday}`, `Klicks heute für dieses Angebot: ${daily.offerClicksToday}`)
                    : daily && daily.totalClicksToday > 0
                    ? tr(`Kliknięcia z portalu dziś: ${daily.totalClicksToday}`, `Portal-Klicks heute: ${daily.totalClicksToday}`)
                    : tr('Brak zarejestrowanych kliknięć dziś', 'Heute noch keine Klicks erfasst')}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Lock size={11} className="text-[#39FF88]" />
                  <span>{tr('Połączenie szyfrowane', 'Verschlüsselte Verbindung')}</span>
                </span>
              </div>
            </div>
          );
        })}
      </motion.div>
    </div>
  );
}
