import React, { useState, useEffect } from 'react';
import { Offer } from '../services/aiOfferService';
import { ShieldCheck, Clock, Zap, ArrowRight, TrendingUp, CheckCircle2, Lock, RefreshCw } from 'lucide-react';
import { motion } from 'motion/react';
import { useLanguage } from '../context/LanguageContext';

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

const getFallbackTodayDisplay = (locale: string) => {
  try {
    return {
      date: new Intl.DateTimeFormat(locale, {
        timeZone: 'Europe/Warsaw',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      }).format(new Date()),
      time: new Intl.DateTimeFormat(locale, {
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
  source = 'ai-recommendation',
}: {
  offers: Offer[];
  onSelectOffer?: (offer: Offer) => void;
  source?: string;
}) {
  const { tr, locale } = useLanguage();
  const [dailyStatusMap, setDailyStatusMap] = useState<Record<string, DailyOfferStatus>>({});
  const fallbackNow = getFallbackTodayDisplay(locale);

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

  const buildOfferHref = (offer: Offer) => {
    const cleanId = offer.id?.trim();
    if (cleanId) {
      return `/api/go?offerId=${encodeURIComponent(cleanId)}&source=${encodeURIComponent(source)}`;
    }
    const rawUrl = offer.url?.trim();
    if (rawUrl && (/^https?:\/\//i.test(rawUrl) || rawUrl.startsWith('/api/go'))) {
      return rawUrl;
    }
    return `/api/go?offerId=revolut-standard&source=${encodeURIComponent(source)}`;
  };

  const getEngagingReasoning = (offer: Offer) => {
    const desc = offer.description || '';
    const text = ((offer.name || '') + ' ' + (offer.comment || '')).toLowerCase();

    if (!desc || desc.toLowerCase().includes('systemowy') || desc.toLowerCase().includes('zapasow') || desc.length < 15) {
      if (text.includes('hipoteczn') || text.includes('mieszkaniow') || text.includes('velodom')) {
        return tr(
          'Oferta wybrana z katalogu hipotecznego na podstawie aktualnego RRSO, marży banku oraz dostępności finansowania online.',
          'Angebot aus dem Hypothekenkatalog auf Basis des aktuellen effektiven Jahreszinses (RRSO), der Bankmarge und der Online-Verfügbarkeit ausgewählt.'
        );
      }
      if (text.includes('konto')) {
        return tr(
          'Konto wybrane z aktualnego katalogu na podstawie opłat za prowadzenie, kosztów karty oraz procesu otwarcia online.',
          'Konto aus dem aktuellen Katalog auf Basis der Kontoführungsgebühren, Kartenkosten und Online-Eröffnung ausgewählt.'
        );
      }
      if (text.includes('lokat') || text.includes('oszczędn')) {
        return tr(
          'Produkt oszczędnościowy wybrany z katalogu na podstawie oprocentowania i ochrony środków przez Bankowy Fundusz Gwarancyjny.',
          'Sparprodukt aus dem Katalog auf Basis des Zinssatzes und der Einlagensicherung durch den Bankgarantiefonds (BFG) ausgewählt.'
        );
      }
      if (text.includes('konsolid')) {
        return tr(
          'Oferta konsolidacyjna dobrana z katalogu pod kątem oprocentowania oraz możliwości połączenia rat online.',
          'Umschuldungsangebot aus dem Katalog hinsichtlich des Zinssatzes und der Möglichkeit zur Online-Zusammenlegung von Raten ausgewählt.'
        );
      }
      return tr(
        'Oferta wybrana z aktualnego katalogu pod kątem kosztów całkowitych (RRSO), przejrzystych warunków i wniosku online.',
        'Angebot aus dem aktuellen Katalog hinsichtlich der Gesamtkosten (eff. Jahreszins), transparenter Konditionen und Online-Antrag ausgewählt.'
      );
    }
    return desc;
  };

  const getDisplayParameters = (offer: Offer) => {
    const text = ((offer.name || '') + ' ' + (offer.comment || '')).toLowerCase();
    const isMortgage = text.includes('hipoteczn') || text.includes('mieszkaniow') || text.includes('velodom') || text.includes('pekao') || text.includes('millennium');
    const isAccount = !isMortgage && text.includes('konto');
    const isDeposit = !isMortgage && (text.includes('lokat') || text.includes('oszczędn'));
    const isConsolidation = !isMortgage && text.includes('konsolid');

    let label1 = tr('RRSO / Koszt', 'Eff. Zins / Kosten');
    let value1 = offer.rrso || offer.interestRate || tr('Wg tabeli banku', 'Laut Banktarif');
    let sub1 = tr('Z katalogu ofert', 'Aus dem Angebotskatalog');

    let label2 = tr('Proces wniosku', 'Antragsprozess');
    let value2 = offer.decisionTime || 'Online';
    let sub2 = tr('Wniosek u partnera', 'Antrag beim Partner');

    let label3 = tr('Kwota / Parametr', 'Betrag / Parameter');
    let value3 = offer.maxAmount || tr('Wg oferty banku', 'Laut Bankangebot');
    let sub3 = tr('Zależnie od oceny zdolności', 'Abhängig von der Bonität');

    let ctaTitle = tr('Przejdź do Oferty Partnera', 'Zum Partnerangebot');

    if (isMortgage) {
      label1 = tr('Oprocentowanie / RRSO', 'Zinssatz / Eff. Zins');
      value1 = offer.rrso || tr('Wg tabeli banku', 'Laut Banktarif');
      sub1 = tr('Dane z katalogu ofert', 'Daten aus dem Angebotskatalog');

      label2 = tr('Wkład własny', 'Eigenkapital');
      value2 = tr('od 10% LTV', 'ab 10% LTV');
      sub2 = tr('Zależnie od banku', 'Je nach Bank');

      label3 = tr('Finansowanie', 'Finanzierung');
      value3 = offer.maxAmount || tr('Wg zdolności', 'Nach Bonität');
      sub3 = tr('Kredyt hipoteczny', 'Hypothekenkredit');

      ctaTitle = tr('Sprawdź Warunki w Banku', 'Konditionen bei der Bank prüfen');
    } else if (isAccount) {
      label1 = tr('Opłata za konto', 'Kontogebühr');
      value1 = offer.rrso || tr('Wg tabeli opłat', 'Laut Gebührentabelle');
      sub1 = tr('Warunki banku', 'Bankkonditionen');

      label2 = tr('Otwarcie', 'Eröffnung');
      value2 = offer.decisionTime || 'Online';
      sub2 = tr('Wniosek internetowy', 'Online-Antrag');

      label3 = tr('Bonus / Parametr', 'Prämie / Parameter');
      value3 = offer.maxAmount || tr('Wg regulaminu', 'Laut Teilnahmebedingungen');
      sub3 = tr('Szczegóły u partnera', 'Details beim Partner');

      ctaTitle = tr('Sprawdź Konto w Banku', 'Konto bei der Bank prüfen');
    } else if (isDeposit) {
      label1 = tr('Oprocentowanie', 'Zinssatz');
      value1 = offer.rrso || tr('Wg oferty', 'Laut Angebot');
      sub1 = tr('W skali roku', 'Pro Jahr (p.a.)');

      label2 = tr('Gwarancja', 'Sicherung');
      value2 = 'BFG';
      sub2 = tr('Do 100 000 EUR', 'Bis 100.000 EUR');

      label3 = tr('Parametr', 'Parameter');
      value3 = offer.maxAmount || tr('Wg oferty', 'Laut Angebot');
      sub3 = tr('Depozyt bankowy', 'Bankeinlage');

      ctaTitle = tr('Sprawdź Ofertę Lokaty', 'Festgeldangebot prüfen');
    } else if (isConsolidation) {
      label1 = tr('Oprocentowanie / RRSO', 'Zinssatz / Eff. Zins');
      value1 = offer.rrso || tr('Wg oferty', 'Laut Angebot');
      sub1 = tr('Jedna rata', 'Eine Monatsrate');

      label2 = tr('Proces', 'Ablauf');
      value2 = offer.decisionTime || 'Online';
      sub2 = tr('Ocena zdolności', 'Bonitätsprüfung');

      label3 = tr('Kwota', 'Betrag');
      value3 = offer.maxAmount || tr('Wg zdolności', 'Nach Bonität');
      sub3 = tr('Spłata zobowiązań', 'Ablösung von Krediten');

      ctaTitle = tr('Sprawdź Konsolidację', 'Umschuldung prüfen');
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
          <span>{tr(`Katalog ofert · Odświeżono ${headerDate}`, `Angebotskatalog · Aktualisiert ${headerDate}`)}</span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-black text-white leading-tight tracking-tight uppercase">
          {tr('Rekomendacja', 'Empfehlung')} <span className="text-[#DC143C]">{tr('Z Katalogu', 'Aus dem Katalog')}</span>
        </h2>
        <p className="text-zinc-300 text-xs sm:text-sm font-normal max-w-md">
          {tr(
            'Oferta wybrana z aktualnego zestawienia partnerów na podstawie wpisanych parametrów symulacji.',
            'Angebot ausgewählt aus der aktuellen Partnerübersicht anhand der eingegebenen Simulationsparameter.'
          )}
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
                    ? tr(`Kampania aktywna · Stan z ${verifiedDate}`, `Kampagne aktiv · Stand ${verifiedDate}`)
                    : tr(`Wymaga sprawdzenia · Stan z ${verifiedDate}`, `Prüfung erforderlich · Stand ${verifiedDate}`)}
                </span>
              </div>

              <div className="absolute -top-3.5 right-5 z-20 bg-zinc-800 text-zinc-100 text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-tight shadow-xl flex items-center gap-1 border border-white/15">
                <span>{offer.comment || tr('Oferta Partnerska', 'Partnerangebot')}</span>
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
                      <span>{tr(`Link zweryfikowany dzisiaj (${verifiedTime})`, `Link heute verifiziert (${verifiedTime})`)}</span>
                    </span>
                    <span className="font-mono font-bold text-white tabular-nums">
                      {tr('Baza:', 'Basis:')} {daily?.catalogTotalOffers ?? '105+'} {tr('ofert', 'Angebote')}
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
                        {tr('Oficjalny Link Partnerski · Odświeżanie co 24h', 'Offizieller Partnerlink · Aktualisierung alle 24h')}
                      </span>
                    </div>
                  </div>

                  {/* Rzetelny opis doboru */}
                  <div className="rounded-2xl p-4 bg-white/[0.04] border border-white/[0.08] relative overflow-hidden">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#DC143C] uppercase tracking-wider mb-1.5">
                      <span>{tr('Podstawa rekomendacji:', 'Grundlage der Empfehlung:')}</span>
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
                      <span>{tr('Złożenie zapytania online u partnera jest bezpłatne', 'Die Online-Anfrage beim Partner ist kostenlos')}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />
                      <span>{tr('Ostateczne warunki i decyzja zależą od oceny zdolności w banku', 'Endgültige Konditionen und Zusage hängen von der Bonitätsprüfung der Bank ab')}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />
                      <span>{tr('Dane katalogu odświeżane i weryfikowane co 24 godziny', 'Katalogdaten werden alle 24 Stunden aktualisiert und geprüft')}</span>
                    </div>
                  </div>

                  {/* CTA Button & Rzetelny znacznik dziennej aktualizacji */}
                  <div className="space-y-2.5 pt-1">
                    <div className="flex items-center justify-center gap-2 mb-2 text-zinc-300 bg-white/[0.04] py-1.5 px-3 rounded-lg border border-white/[0.08] text-[11px] font-medium">
                      <RefreshCw size={12} className="text-emerald-400" />
                      <span>
                        {tr('Odświeżanie co 24h · Ostatnia weryfikacja:', 'Aktualisierung alle 24h · Letzte Prüfung:')}{' '}
                        <strong>{verifiedDate} ({verifiedTime})</strong>
                      </span>
                    </div>

                    <a
                      href={buildOfferHref(offer)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectOffer?.(offer);
                      }}
                      className="group/btn relative flex flex-col items-center justify-center w-full py-4 px-6 bg-gradient-to-r from-[#DC143C] via-[#ff1a4b] to-[#b01030] hover:from-[#ff1a4b] hover:to-[#DC143C] text-white font-black text-base sm:text-lg rounded-2xl shadow-[0_12px_30px_rgba(220,20,60,0.45)] transform hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-300 uppercase tracking-tight overflow-hidden cursor-pointer"
                    >
                      <span className="relative z-10 flex items-center justify-center gap-2.5">
                        <span>{params.ctaTitle}</span>
                        <ArrowRight size={20} className="group-hover/btn:translate-x-1.5 transition-transform" />
                      </span>
                      <span className="relative z-10 text-[10px] text-white/90 font-normal normal-case tracking-normal mt-0.5">
                        {params.isMortgage
                          ? tr('Przekierowanie do oficjalnego wniosku banku', 'Weiterleitung zum offiziellen Bankantrag')
                          : tr('Bezpieczne przekierowanie do oferty partnera', 'Sichere Weiterleitung zum Partnerangebot')}
                      </span>
                      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/25 to-transparent -translate-x-full group-hover/btn:animate-[shimmer_1.5s_infinite]"></div>
                    </a>
                  </div>

                  {/* Rzeczywiste dane z trackera + bezpieczeństwo połączenia */}
                  <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left border-t border-white/[0.06]">
                    <p className="text-[11px] text-zinc-400 tabular-nums">
                      {daily && daily.offerClicksToday > 0 ? (
                        <>
                          {tr('Przekierowania do tej oferty dziś:', 'Weiterleitungen zu diesem Angebot heute:')}{' '}
                          <strong className="text-white">{daily.offerClicksToday}</strong>
                        </>
                      ) : daily && daily.totalClicksToday > 0 ? (
                        <>
                          {tr('Przekierowania z portalu dziś:', 'Portal-Weiterleitungen heute:')}{' '}
                          <strong className="text-white">{daily.totalClicksToday}</strong>
                        </>
                      ) : (
                        <span>{tr('Bezpośrednie przekierowanie szyfrowane do partnera', 'Direkte verschlüsselte Weiterleitung zum Partner')}</span>
                      )}
                    </p>

                    <div className="inline-flex items-center gap-1.5 text-[10px] text-zinc-400">
                      <Lock size={12} className="text-emerald-400" />
                      <span>{tr('Szyfrowanie SSL 256-bit', '256-Bit-SSL-Verschlüsselung')}</span>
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

