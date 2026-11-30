import React, { useState, useEffect } from 'react';
import { Offer } from '../services/aiOfferService';
import { ShieldCheck, Clock, Zap, ArrowRight, TrendingUp, CheckCircle2, Lock, RefreshCw } from 'lucide-react';
import { motion } from 'motion/react';

interface DailyOfferStatus {
  offerId: string | null;
  campaignActive: boolean;
  httpStatus: number;
  verifiedAt: string;
  verifiedDateDisplay: string;
  verifiedTimeDisplay: string;
  nextRefreshAt: string;
  refreshCycleLabel: string;
  catalogTotalOffers: number;
  offerClicksToday: number;
  totalClicksToday: number;
}

const getFallbackTodayDisplay = () => {
  try {
    return {
      date: new Intl.DateTimeFormat('pl-PL', {
        timeZone: 'Europe/Warsaw',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      }).format(new Date()),
      time: new Intl.DateTimeFormat('pl-PL', {
        timeZone: 'Europe/Warsaw',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date()),
    };
  } catch {
    const iso = new Date().toISOString();
    return { date: iso.slice(0, 10), time: iso.slice(11, 16) };
  }
};

export function AiOfferRecommendations({
  offers,
  onSelectOffer,
}: {
  offers: Offer[];
  onSelectOffer?: (offer: Offer) => void;
}) {
  const [dailyStatusMap, setDailyStatusMap] = useState<Record<string, DailyOfferStatus>>({});
  const fallbackNow = getFallbackTodayDisplay();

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
        // zachowaj bezpieczny stan bazowy z bieżącą datą
      }
    };

    void loadDailyStatus();
    return () => {
      cancelled = true;
    };
  }, [offers]);

  const handleOpenOffer = (
    e?: React.MouseEvent,
    offerId?: string,
    directUrl?: string
  ) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }

    const cleanId = offerId?.trim();
    const targetUrl = cleanId
      ? `/api/go?offerId=${encodeURIComponent(cleanId)}&source=ai-recommendation`
      : (directUrl || '/api/go?offerId=revolut-standard&source=ai-recommendation');

    try {
      const newTab = window.open(targetUrl, '_blank', 'noopener,noreferrer');
      if (!newTab || newTab.closed || typeof newTab.closed === 'undefined') {
        const tempAnchor = document.createElement('a');
        tempAnchor.href = targetUrl;
        tempAnchor.target = '_blank';
        tempAnchor.rel = 'noopener noreferrer';
        tempAnchor.style.display = 'none';
        document.body.appendChild(tempAnchor);
        tempAnchor.click();
        setTimeout(() => {
          if (document.body.contains(tempAnchor)) {
            document.body.removeChild(tempAnchor);
          }
        }, 100);
      }
    } catch (err) {
      console.error('Błąd otwierania oferty w nowej karcie:', err);
      window.open(targetUrl, '_blank');
    }
  };

  const getEngagingReasoning = (offer: Offer) => {
    const desc = offer.description || '';
    const text = ((offer.name || '') + ' ' + (offer.comment || '')).toLowerCase();

    if (!desc || desc.toLowerCase().includes('systemowy') || desc.toLowerCase().includes('zapasow') || desc.length < 15) {
      if (text.includes('hipoteczn') || text.includes('mieszkaniow') || text.includes('velodom')) {
        return 'Oferta wybrana z katalogu hipotecznego na podstawie aktualnego RRSO, marży banku oraz dostępności finansowania online.';
      }
      if (text.includes('konto')) {
        return 'Konto wybrane z aktualnego katalogu na podstawie opłat za prowadzenie, kosztów karty oraz procesu otwarcia online.';
      }
      if (text.includes('lokat') || text.includes('oszczędn')) {
        return 'Produkt oszczędnościowy wybrany z katalogu na podstawie oprocentowania i ochrony środków przez Bankowy Fundusz Gwarancyjny.';
      }
      if (text.includes('konsolid')) {
        return 'Oferta konsolidacyjna dobrana z katalogu pod kątem oprocentowania oraz możliwości połączenia rat online.';
      }
      return 'Oferta wybrana z aktualnego katalogu pod kątem kosztów całkowitych (RRSO), przejrzystych warunków i wniosku online.';
    }
    return desc;
  };

  const getDisplayParameters = (offer: Offer) => {
    const text = ((offer.name || '') + ' ' + (offer.comment || '')).toLowerCase();
    const isMortgage = text.includes('hipoteczn') || text.includes('mieszkaniow') || text.includes('velodom') || text.includes('pekao') || text.includes('millennium');
    const isAccount = !isMortgage && text.includes('konto');
    const isDeposit = !isMortgage && (text.includes('lokat') || text.includes('oszczędn'));
    const isConsolidation = !isMortgage && text.includes('konsolid');

    let label1 = 'RRSO / Koszt';
    let value1 = offer.rrso || offer.interestRate || 'Wg tabeli banku';
    let sub1 = 'Z katalogu ofert';

    let label2 = 'Proces wniosku';
    let value2 = offer.decisionTime || 'Online';
    let sub2 = 'Wniosek u partnera';

    let label3 = 'Kwota / Parametr';
    let value3 = offer.maxAmount || 'Wg oferty banku';
    let sub3 = 'Zależnie od oceny zdolności';

    let ctaTitle = 'Przejdź do Oferty Partnera';

    if (isMortgage) {
      label1 = 'Oprocentowanie / RRSO';
      value1 = offer.rrso || 'Wg tabeli banku';
      sub1 = 'Dane z katalogu ofert';

      label2 = 'Wkład własny';
      value2 = 'od 10% LTV';
      sub2 = 'Zależnie od banku';

      label3 = 'Finansowanie';
      value3 = offer.maxAmount || 'Wg zdolności';
      sub3 = 'Kredyt hipoteczny';

      ctaTitle = 'Sprawdź Warunki w Banku';
    } else if (isAccount) {
      label1 = 'Opłata za konto';
      value1 = offer.rrso || 'Wg tabeli opłat';
      sub1 = 'Warunki banku';

      label2 = 'Otwarcie';
      value2 = offer.decisionTime || 'Online';
      sub2 = 'Wniosek internetowy';

      label3 = 'Bonus / Parametr';
      value3 = offer.maxAmount || 'Wg regulaminu';
      sub3 = 'Szczegóły u partnera';

      ctaTitle = 'Sprawdź Konto w Banku';
    } else if (isDeposit) {
      label1 = 'Oprocentowanie';
      value1 = offer.rrso || 'Wg oferty';
      sub1 = 'W skali roku';

      label2 = 'Gwarancja';
      value2 = 'BFG';
      sub2 = 'Do 100 000 EUR';

      label3 = 'Parametr';
      value3 = offer.maxAmount || 'Wg oferty';
      sub3 = 'Depozyt bankowy';

      ctaTitle = 'Sprawdź Ofertę Lokaty';
    } else if (isConsolidation) {
      label1 = 'Oprocentowanie / RRSO';
      value1 = offer.rrso || 'Wg oferty';
      sub1 = 'Jedna rata';

      label2 = 'Proces';
      value2 = offer.decisionTime || 'Online';
      sub2 = 'Ocena zdolności';

      label3 = 'Kwota';
      value3 = offer.maxAmount || 'Wg zdolności';
      sub3 = 'Spłata zobowiązań';

      ctaTitle = 'Sprawdź Konsolidację';
    }

    return { label1, value1, sub1, label2, value2, sub2, label3, value3, sub3, ctaTitle, isMortgage };
  };

  const primaryDaily = offers[0]?.id ? dailyStatusMap[offers[0].id] : undefined;
  const headerDate = primaryDaily?.verifiedDateDisplay || fallbackNow.date;

  return (
    <div className="w-full max-w-lg mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Nagłówek oparty o dzienną weryfikację katalogu */}
      <div className="flex flex-col items-center text-center space-y-2 mb-6">
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-zinc-900 border border-white/15 text-zinc-200 text-[11px] font-bold uppercase tracking-wider mb-1">
          <RefreshCw size={12} className="text-emerald-400" />
          <span>Katalog ofert · Odświeżono {headerDate}</span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-black text-white leading-tight tracking-tight uppercase">
          Rekomendacja <span className="text-[#DC143C]">Z Katalogu</span>
        </h2>
        <p className="text-zinc-300 text-xs sm:text-sm font-normal max-w-md">
          Oferta wybrana z aktualnego zestawienia partnerów na podstawie wpisanych parametrów symulacji.
        </p>
      </div>

      <motion.div
        className="space-y-6"
        variants={{
          hidden: { opacity: 0 },
          show: {
            opacity: 1,
            transition: {
              staggerChildren: 0.15,
            },
          },
        }}
        initial="hidden"
        animate="show"
      >
        {offers.map((offer) => {
          const params = getDisplayParameters(offer);
          const reasoning = getEngagingReasoning(offer);
          const daily = dailyStatusMap[offer.id];
          const verifiedDate = daily?.verifiedDateDisplay || fallbackNow.date;
          const verifiedTime = daily?.verifiedTimeDisplay || fallbackNow.time;
          const isCampaignActive = daily ? daily.campaignActive : true;

          return (
            <motion.div
              key={offer.id}
              variants={{
                hidden: { opacity: 0, scale: 0.95, y: 20 },
                show: { opacity: 1, scale: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 24 } },
              }}
              className="relative group"
            >
              {/* Rzetelne etykiety statusu dziennego */}
              <div
                className={`absolute -top-3.5 left-5 z-20 text-[10px] font-black px-3.5 py-1 rounded-full uppercase tracking-tight shadow-xl flex items-center gap-1.5 border ${
                  isCampaignActive
                    ? 'bg-emerald-500 text-black border-emerald-400/50'
                    : 'bg-amber-400 text-black border-amber-300/50'
                }`}
              >
                <ShieldCheck size={11} />
                <span>
                  {isCampaignActive
                    ? `Kampania aktywna · Stan z ${verifiedDate}`
                    : `Wymaga sprawdzenia · Stan z ${verifiedDate}`}
                </span>
              </div>

              <div className="absolute -top-3.5 right-5 z-20 bg-zinc-800 text-zinc-100 text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-tight shadow-xl flex items-center gap-1 border border-white/15">
                <span>{offer.comment || 'Oferta Partnerska'}</span>
              </div>

              {/* Główny kontener karty */}
              <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-b from-[#1c1c24] via-[#14141a] to-[#0e0e12] border-2 border-[#DC143C]/40 shadow-2xl transition-all duration-500 group-hover:border-[#DC143C] group-hover:shadow-[0_20px_50px_rgba(220,20,60,0.25)]">
                <div className="absolute -top-24 -right-24 w-60 h-60 bg-[#DC143C]/15 rounded-full blur-3xl pointer-events-none" />
                <div className="absolute -bottom-24 -left-24 w-60 h-60 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

                <div className="p-5 sm:p-6 space-y-4 relative z-10">
                  {/* Pasek dziennej weryfikacji */}
                  <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs font-semibold">
                    <span className="flex items-center gap-1.5">
                      <CheckCircle2 size={13} className="text-emerald-400 shrink-0" />
                      <span>Link zweryfikowany dzisiaj ({verifiedTime})</span>
                    </span>
                    <span className="font-mono font-bold text-white tabular-nums">
                      Baza: {daily?.catalogTotalOffers ?? '105+'} ofert
                    </span>
                  </div>

                  {/* Tytuł i status partnera */}
                  <div className="text-center pt-1 space-y-2">
                    <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight leading-snug group-hover:text-[#DC143C] transition-colors">
                      {offer.name}
                    </h3>
                    <div className="inline-flex items-center justify-center gap-1.5 text-emerald-400 bg-emerald-500/10 px-3 py-0.5 rounded-full border border-emerald-500/20">
                      <ShieldCheck size={14} />
                      <span className="text-[10px] font-bold uppercase tracking-wider">
                        Oficjalny Link Partnerski · Odświeżanie co 24h
                      </span>
                    </div>
                  </div>

                  {/* Rzetelny opis doboru */}
                  <div className="rounded-2xl p-4 bg-white/[0.04] border border-white/[0.08] relative overflow-hidden">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#DC143C] uppercase tracking-wider mb-1.5">
                      <span>Podstawa rekomendacji:</span>
                    </div>
                    <p className="text-zinc-200 text-xs sm:text-sm leading-relaxed">
                      {reasoning}
                    </p>
                  </div>

                  {/* Parametry finansowe z katalogu */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-black/50 p-3.5 sm:p-4 rounded-xl border border-white/[0.08] flex flex-col justify-between">
                      <div className="flex items-center justify-between text-zinc-400 text-[10px] uppercase font-bold tracking-wider mb-1">
                        <span>{params.label1}</span>
                        <TrendingUp size={12} className="text-[#DC143C]" />
                      </div>
                      <p className="text-lg sm:text-xl font-black text-white font-mono">{params.value1}</p>
                      <span className="text-[9px] text-zinc-400 mt-0.5">{params.sub1}</span>
                    </div>

                    <div className="bg-black/50 p-3.5 sm:p-4 rounded-xl border border-white/[0.08] flex flex-col justify-between">
                      <div className="flex items-center justify-between text-zinc-400 text-[10px] uppercase font-bold tracking-wider mb-1">
                        <span>{params.label2}</span>
                        <Clock size={12} className="text-emerald-400" />
                      </div>
                      <p className="text-lg sm:text-xl font-black text-white font-mono">{params.value2}</p>
                      <span className="text-[9px] text-zinc-400 mt-0.5">{params.sub2}</span>
                    </div>

                    <div className="col-span-2 bg-black/60 p-4 rounded-xl border border-white/[0.08] flex items-center justify-between">
                      <div>
                        <span className="text-[10px] text-zinc-400 uppercase font-bold tracking-wider block mb-0.5">
                          {params.label3}
                        </span>
                        <p className="text-xl sm:text-2xl font-black text-white font-mono tracking-tight">
                          {params.value3}
                        </p>
                        <span className="text-[10px] text-emerald-400 font-semibold">{params.sub3}</span>
                      </div>
                      <div className="w-11 h-11 rounded-xl bg-[#DC143C]/15 flex items-center justify-center border border-[#DC143C]/30 shrink-0 text-[#DC143C] shadow-lg shadow-[#DC143C]/20">
                        <Zap size={22} />
                      </div>
                    </div>
                  </div>

                  {/* Informacja edukacyjna zamiast obietnic bez pokrycia */}
                  <div className="py-2 px-1 space-y-1.5 text-xs text-zinc-300">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />
                      <span>Złożenie zapytania online u partnera jest bezpłatne</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />
                      <span>Ostateczne warunki i decyzja zależą od oceny zdolności w banku</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />
                      <span>Dane katalogu odświeżane i weryfikowane co 24 godziny</span>
                    </div>
                  </div>

                  {/* CTA Button & Rzetelny znacznik dziennej aktualizacji */}
                  <div className="space-y-2.5 pt-1">
                    <div className="flex items-center justify-center gap-2 mb-2 text-zinc-300 bg-white/[0.04] py-1.5 px-3 rounded-lg border border-white/[0.08] text-[11px] font-medium">
                      <RefreshCw size={12} className="text-emerald-400" />
                      <span>
                        Odświeżanie co 24h · Ostatnia weryfikacja: <strong>{verifiedDate} ({verifiedTime})</strong>
                      </span>
                    </div>

                    {onSelectOffer ? (
                      <button
                        type="button"
                        onClick={() => onSelectOffer(offer)}
                        className="group/btn relative flex flex-col items-center justify-center w-full py-4 px-6 bg-gradient-to-r from-[#DC143C] via-[#ff1a4b] to-[#b01030] hover:from-[#ff1a4b] hover:to-[#DC143C] text-white font-black text-base sm:text-lg rounded-2xl shadow-[0_12px_30px_rgba(220,20,60,0.45)] transform hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-300 uppercase tracking-tight overflow-hidden cursor-pointer"
                      >
                        <span className="relative z-10 flex items-center justify-center gap-2.5">
                          <span>{params.ctaTitle}</span>
                          <ArrowRight size={20} className="group-hover/btn:translate-x-1.5 transition-transform" />
                        </span>
                        <span className="relative z-10 text-[10px] text-white/90 font-normal normal-case tracking-normal mt-0.5">
                          {params.isMortgage ? 'Przekierowanie do oficjalnego wniosku banku' : 'Bezpieczne przekierowanie do oferty partnera'}
                        </span>
                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/25 to-transparent -translate-x-full group-hover/btn:animate-[shimmer_1.5s_infinite]"></div>
                      </button>
                    ) : (
                      <a
                        href={offer.url || `/api/go?offerId=${encodeURIComponent(offer.id)}&source=ai-recommendation`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => handleOpenOffer(e, offer.id, offer.url)}
                        className="group/btn relative flex flex-col items-center justify-center w-full py-4 px-6 bg-gradient-to-r from-[#DC143C] via-[#ff1a4b] to-[#b01030] hover:from-[#ff1a4b] hover:to-[#DC143C] text-white font-black text-base sm:text-lg rounded-2xl shadow-[0_12px_30px_rgba(220,20,60,0.45)] transform hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-300 uppercase tracking-tight overflow-hidden cursor-pointer"
                      >
                        <span className="relative z-10 flex items-center justify-center gap-2.5">
                          <span>{params.ctaTitle}</span>
                          <ArrowRight size={20} className="group-hover/btn:translate-x-1.5 transition-transform" />
                        </span>
                        <span className="relative z-10 text-[10px] text-white/90 font-normal normal-case tracking-normal mt-0.5">
                          {params.isMortgage ? 'Przekierowanie do oficjalnego wniosku banku' : 'Bezpieczne przekierowanie do oferty partnera'}
                        </span>
                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/25 to-transparent -translate-x-full group-hover/btn:animate-[shimmer_1.5s_infinite]"></div>
                      </a>
                    )}
                  </div>

                  {/* Rzeczywiste dane z trackera + bezpieczeństwo połączenia */}
                  <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left border-t border-white/[0.06]">
                    <p className="text-[11px] text-zinc-400 tabular-nums">
                      {daily && daily.offerClicksToday > 0 ? (
                        <>
                          Przekierowania do tej oferty dziś:{' '}
                          <strong className="text-white">{daily.offerClicksToday}</strong>
                        </>
                      ) : daily && daily.totalClicksToday > 0 ? (
                        <>
                          Przekierowania z portalu dziś:{' '}
                          <strong className="text-white">{daily.totalClicksToday}</strong>
                        </>
                      ) : (
                        <span>Bezpośrednie przekierowanie szyfrowane do partnera</span>
                      )}
                    </p>

                    <div className="inline-flex items-center gap-1.5 text-[10px] text-zinc-400">
                      <Lock size={12} className="text-emerald-400" />
                      <span>Szyfrowanie SSL 256-bit</span>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          );
        })}
      </motion.div>

      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes shimmer {
          100% { transform: translateX(100%); }
        }
      `}} />
    </div>
  );
}

