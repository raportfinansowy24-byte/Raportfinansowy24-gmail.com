import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CreditCard,
  Gift,
  ArrowRight,
  CheckCircle2,
  Coins,
  Info,
  HelpCircle,
  AlertTriangle,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react';
import { fetchOfferCatalog, Offer } from '../services/apiClient';
import { recordCalculationVisit } from '../lib/userSessionState';
import { notifyPreferencesUpdated } from '../lib/offerToastBus';
import { useLanguage } from '../context/LanguageContext';
import { OfferComparisonModal } from './OfferComparisonModal';
import { AFFILIATE_DISCLOSURE } from '../data/editorialContent';
import { trackFunnelEvent } from '../lib/analyticsConsent';

interface BankAccountCard {
  offer: Offer;
  bankName: string;
  tabCategory: 'personal' | 'savings' | 'bonus';
  monthlyFee: string | null;
  cardFee: string | null;
  promoParam: string | null;
  isStale: boolean;
}

function mapCatalogOfferToCard(offer: Offer): BankAccountCard {
  const params = offer.params || {};
  const entries = Object.entries(params);
  const findParam = (pattern: RegExp): string | null => {
    const match = entries.find(([k]) => pattern.test(k.toLowerCase()));
    return match ? match[1] : null;
  };
  const isSavings =
    offer.category === 'konta-oszczednosciowe' ||
    offer.category === 'lokaty-i-inwestycje' ||
    (offer.categories || []).some((c) => c === 'konta-oszczednosciowe');
  const promoParam = findParam(/premi|bonus|zwrot|cashback/);
  const isStale = offer.freshnessStatus === 'stale' || offer.freshnessStatus === 'unknown';
  const bankName = offer.name.split('–')[0]?.split('-')[0]?.trim() || offer.name;

  return {
    offer,
    bankName,
    tabCategory: isSavings ? 'savings' : promoParam ? 'bonus' : 'personal',
    monthlyFee: findParam(/prowadzen|opłat|oplat|abonament/),
    cardFee: findParam(/karta|kartę|karte/),
    promoParam,
    isStale,
  };
}

export const BankAccountsHub: React.FC = () => {
  const navigate = useNavigate();
  const { language, tr, locale } = useLanguage();

  const savedKonta = useMemo(() => {
    try {
      const raw = localStorage.getItem('rf24_konta_state');
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          filter: (parsed.filter as 'all' | 'bonus' | 'savings' | 'personal') || 'all',
          spend: typeof parsed.spend === 'number' ? parsed.spend : 1500,
        };
      }
    } catch {
      // ignore storage errors
    }
    return { filter: 'all' as const, spend: 1500 };
  }, []);

  const [filter, setFilter] = useState<'all' | 'bonus' | 'savings' | 'personal'>(savedKonta.filter);
  const [searchQuery, setSearchQuery] = useState('');
  const [estimatedMonthlySpend, setEstimatedMonthlySpend] = useState<number>(savedKonta.spend);
  const [selectedModalOffer, setSelectedModalOffer] = useState<Offer | null>(null);
  const [catalogOffers, setCatalogOffers] = useState<Offer[]>([]);
  const [independentOffers, setIndependentOffers] = useState<Offer[]>([]);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [isCatalogStale, setIsCatalogStale] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(
        'rf24_konta_state',
        JSON.stringify({
          filter,
          spend: estimatedMonthlySpend,
          updatedAt: Date.now(),
        })
      );
      const filterLabel =
        filter === 'bonus'
          ? tr('Premie', 'Prämien')
          : filter === 'savings'
          ? tr('Oszczędnościowe', 'Sparkonten')
          : filter === 'personal'
          ? tr('Osobiste', 'Girokonten')
          : tr('Wszystkie', 'Alle');
      recordCalculationVisit({
        route: '/konta',
        title: tr('Porównanie Kont Bankowych', 'Bankkonten-Vergleich'),
        badge: tr('Konta', 'Konten'),
        summary: `${tr('Kategoria', 'Kategorie')}: ${filterLabel} • ${tr('Wydatki', 'Ausgaben')}: ${estimatedMonthlySpend.toLocaleString(locale)} zł/${tr('mc', 'Mon.')}`,
        updatedAt: Date.now(),
      });
      notifyPreferencesUpdated();
    } catch {
      // ignore
    }
  }, [filter, estimatedMonthlySpend, language, locale, tr]);

  useEffect(() => {
    let isMounted = true;
    async function loadFromSingleCatalog() {
      setIsLoading(true);
      setLoadError(null);
      try {
        const [personalRes, savingsRes] = await Promise.all([
          fetchOfferCatalog({ category: 'konta-osobiste' }),
          fetchOfferCatalog({ category: 'konta-oszczednosciowe' }),
        ]);
        if (!isMounted) return;

        const merged = new Map<string, Offer>();
        for (const o of [...personalRes.offers, ...savingsRes.offers]) {
          if (!merged.has(o.id)) {
            merged.set(o.id, o);
          }
        }
        setCatalogOffers(Array.from(merged.values()));
        const indepMerged = new Map<string, Offer>();
        for (const o of [...(personalRes.independentOffers || []), ...(savingsRes.independentOffers || [])]) {
          if (!indepMerged.has(o.id)) {
            indepMerged.set(o.id, o);
          }
        }
        setIndependentOffers(Array.from(indepMerged.values()));
        setLastSyncedAt(personalRes.lastSyncedAt || savingsRes.lastSyncedAt);
        setIsCatalogStale(personalRes.isStale || savingsRes.isStale);
        if (personalRes.syncStatus === 'error' && savingsRes.syncStatus === 'error' && merged.size === 0) {
          setLoadError(personalRes.lastError || savingsRes.lastError);
        }
      } catch (err) {
        if (isMounted) {
          setCatalogOffers([]);
          setLoadError(err instanceof Error ? err.message : 'Błąd połączenia');
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }
    void loadFromSingleCatalog();
    return () => {
      isMounted = false;
    };
  }, []);

  const allCards = useMemo(() => catalogOffers.map(mapCatalogOfferToCard), [catalogOffers]);

  const filteredCards = allCards.filter((card) => {
    if (filter !== 'all') {
      if (filter === 'bonus' && !card.promoParam) return false;
      if (filter === 'savings' && card.tabCategory !== 'savings') return false;
      if (filter === 'personal' && card.tabCategory === 'savings') return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const match =
        card.offer.name.toLowerCase().includes(q) ||
        card.bankName.toLowerCase().includes(q) ||
        (card.offer.features || []).some((h) => h.toLowerCase().includes(q));
      if (!match) return false;
    }
    return true;
  });

  const formattedSyncDate = useMemo(() => {
    if (!lastSyncedAt) return null;
    const ms = Date.parse(lastSyncedAt);
    if (!Number.isFinite(ms)) return null;
    try {
      return new Intl.DateTimeFormat(locale, {
        timeZone: 'Europe/Warsaw',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(ms));
    } catch {
      return lastSyncedAt.slice(0, 16).replace('T', ' ');
    }
  }, [lastSyncedAt, locale]);

  // Illustrative annual benefit estimate (clearly labeled as conditional)
  const cashbackCap = Math.min(600, Math.round(estimatedMonthlySpend * 0.02 * 12));
  const illustrativeTotal = cashbackCap + 300;

  const handleShowBonusAccounts = () => {
    setFilter('bonus');
    const el = document.getElementById('bank-offers-list');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="w-full max-w-6xl mx-auto space-y-8 py-2 sm:py-4 text-[#F1F5FF]">
      {/* HERO */}
      <section className="rf-panel p-6 sm:p-10 space-y-5">
        <div className="max-w-3xl space-y-3">
          <p className="text-xs font-bold uppercase tracking-widest text-[#22D3EE]">
            {tr('Konta bankowe · Jedno źródło katalogowe', 'Bankkonten · Einheitlicher Katalog')}
          </p>

          <h1 className="font-display text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-tight [text-wrap:balance]">
            {tr(
              'Porównaj konta osobiste według danych z aktualnego katalogu',
              'Girokonten anhand aktueller Katalogdaten vergleichen'
            )}
          </h1>

          <p className="text-sm sm:text-base text-[#A8B8D8] leading-relaxed">
            {tr(
              'Wyświetlamy wyłącznie aktywne kampanie pobrane z pasażu Tomasz Money wraz z datą ostatniej synchronizacji. Przed przejściem na stronę banku sprawdź warunki, opłaty i przykład promocji.',
              'Wir zeigen ausschließlich aktive Kampagnen aus dem Tomasz-Money-Katalog samt Synchronisierungsdatum. Prüfen Sie vor dem Wechsel alle Gebühren und Bedingungen.'
            )}
          </p>
        </div>

        {/* Illustrative benefit estimator */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[#060D1F]/80 border border-white/[0.08] flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
          <div className="flex-1 space-y-2">
            <label htmlFor="konta-spend" className="text-xs font-semibold text-[#C7D4EE] block">
              {tr(
                'Szacowane miesięczne wydatki kartą lub telefonem (symulacja poglądowa):',
                'Geschätzte monatliche Karten-/Handyausgaben (Orientierungssimulation):'
              )}
            </label>
            <div className="flex items-center gap-3">
              <input
                id="konta-spend"
                type="range"
                min="500"
                max="5000"
                step="250"
                value={estimatedMonthlySpend}
                onChange={(e) => setEstimatedMonthlySpend(Number(e.target.value))}
                className="w-full"
              />
              <span className="text-sm font-mono font-bold text-white shrink-0 min-w-[85px] text-right tabular-nums">
                {estimatedMonthlySpend.toLocaleString(locale)} zł
              </span>
            </div>
          </div>

          <div className="sm:border-l border-white/[0.08] sm:pl-5 flex flex-col justify-center gap-1.5 min-w-[230px]">
            <span className="text-[11px] font-semibold text-[#94A8CC]">
              {tr(
                'Przykładowy model (2%, limit 600 zł) + 300 zł:',
                'Beispielrechnung (2%, max. 600 zł) + 300 zł:'
              )}
            </span>
            <span className="font-display text-xl font-extrabold text-[#39FF88] tabular-nums">
              {tr('do ', 'bis ')}
              {illustrativeTotal.toLocaleString(locale)} zł
            </span>
            <span className="text-[10px] text-[#94A8CC]">
              {tr(
                'Wartość poglądowa — zależy od bieżącego regulaminu banku.',
                'Orientierungswert – abhängig vom aktuellen Bankreglement.'
              )}
            </span>
          </div>
        </div>

        {/* Disclosure & real sync status strip */}
        <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-400/25 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs text-amber-100">
          <div className="flex items-start gap-2.5">
            <AlertTriangle size={15} className="text-amber-300 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              {tr(AFFILIATE_DISCLOSURE.shortPl, AFFILIATE_DISCLOSURE.shortDe)}{' '}
              <button
                type="button"
                onClick={() => navigate('/metodologia')}
                className="text-[#22D3EE] hover:text-white underline cursor-pointer"
              >
                {tr('Metodyka i aktualność', 'Methodik & Aktualität')}
              </button>
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-[#C7D4EE] shrink-0">
            <RefreshCw size={12} className={isCatalogStale ? 'text-amber-300' : 'text-[#39FF88]'} />
            <span>
              {formattedSyncDate
                ? tr(`Synchronizacja: ${formattedSyncDate}`, `Sync: ${formattedSyncDate}`)
                : tr('Brak aktualnej synchronizacji', 'Keine aktuelle Synchronisierung')}
            </span>
          </div>
        </div>
      </section>

      {/* FILTERS & SEARCH */}
      <section
        id="bank-offers-list"
        className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 scroll-mt-20"
      >
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 custom-scrollbar">
          {[
            { id: 'all' as const, label: `${tr('Wszystkie', 'Alle')} (${allCards.length})`, icon: null },
            { id: 'bonus' as const, label: tr('Z parametrem premii', 'Mit Prämienparameter'), icon: Gift },
            { id: 'savings' as const, label: tr('Oszczędnościowe', 'Sparen'), icon: Coins },
            { id: 'personal' as const, label: tr('Osobiste', 'Girokonten'), icon: CreditCard },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 shrink-0 cursor-pointer border ${
                  active
                    ? 'bg-[#22D3EE]/20 text-[#22D3EE] border-[#22D3EE]/40'
                    : 'bg-[#0B1733] hover:bg-[#132347] text-[#C7D4EE] border-white/[0.08]'
                }`}
              >
                {Icon && <Icon size={13} />}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <input
          type="text"
          placeholder={tr('Szukaj banku lub konta...', 'Bank oder Konto suchen...')}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="sm:w-64 px-3.5 py-2 rounded-xl bg-[#0B1733] border border-white/[0.12] text-xs text-white placeholder:text-[#6E84AE] focus:outline-none focus:border-[#22D3EE]"
        />
      </section>

      {/* OFFER CARDS (strictly from single catalog) */}
      {isLoading ? (
        <section className="rf-panel p-10 text-center text-sm text-[#A8B8D8]">
          {tr('Pobieranie aktualnych ofert z katalogu...', 'Aktuelle Katalogangebote werden geladen...')}
        </section>
      ) : filteredCards.length === 0 ? (
        <section className="rf-panel p-8 sm:p-10 text-center space-y-2.5">
          <AlertTriangle size={24} className="text-amber-300 mx-auto" />
          <h2 className="font-display text-lg font-bold text-white">
            {tr('Brak ofert do wyświetlenia dla wybranych kryteriów', 'Keine Angebote für die gewählten Kriterien verfügbar')}
          </h2>
          <p className="text-xs sm:text-sm text-[#A8B8D8] max-w-xl mx-auto">
            {loadError
              ? tr(
                  `Nie udało się odczytać aktualnego katalogu Tomasz Money (${loadError}). Nie podstawiamy ręcznych ani niezweryfikowanych ofert zastępczych.`,
                  `Der aktuelle Tomasz-Money-Katalog konnte nicht geladen werden (${loadError}). Es werden keine statischen Ersatzangebote angezeigt.`
                )
              : tr(
                  'Katalog nie zawiera obecnie kampanii pasujących do filtra. Wyczyść wyszukiwanie lub sprawdź ponownie po kolejnej synchronizacji.',
                  'Der Katalog enthält aktuell keine passenden Kampagnen. Bitte Filter zurücksetzen oder später erneut prüfen.'
                )}
          </p>
        </section>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          {filteredCards.map(({ offer, bankName, monthlyFee, cardFee, promoParam, isStale }) => (
            <div
              key={offer.id}
              className="rf-panel p-5 sm:p-6 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#22D3EE]">
                      {bankName}
                    </span>
                    <h2 className="font-display text-lg font-bold text-white tracking-tight mt-0.5">
                      {offer.name}
                    </h2>
                  </div>
                  <span
                    className={`text-[10px] font-semibold px-2 py-1 rounded-md border shrink-0 ${
                      isStale
                        ? 'bg-amber-500/15 text-amber-200 border-amber-400/25'
                        : 'bg-[#39FF88]/10 text-[#39FF88] border-[#39FF88]/30'
                    }`}
                  >
                    {isStale
                      ? tr('Wymaga weryfikacji', 'Prüfung erforderlich')
                      : tr('Zsynchronizowano', 'Synchronisiert')}
                  </span>
                </div>

                {promoParam && !isStale && (
                  <div className="p-3 rounded-xl bg-[#060D1F]/70 border border-white/[0.07]">
                    <p className="text-[10px] uppercase tracking-wider font-semibold text-[#94A8CC]">
                      {tr('Parametr promocyjny z katalogu', 'Aktionsparameter laut Katalog')}
                    </p>
                    <p className="text-sm font-bold text-[#39FF88] mt-0.5">{promoParam}</p>
                  </div>
                )}

                {(monthlyFee || cardFee) && (
                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="p-2.5 rounded-xl bg-[#060D1F]/50 border border-white/[0.06]">
                      <span className="text-[10px] text-[#94A8CC] block">
                        {tr('Prowadzenie', 'Kontoführung')}
                      </span>
                      <span className="font-bold text-white">
                        {monthlyFee || tr('Wg tabeli banku', 'Laut Banktarif')}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-[#060D1F]/50 border border-white/[0.06]">
                      <span className="text-[10px] text-[#94A8CC] block">
                        {tr('Karta', 'Karte')}
                      </span>
                      <span className="font-bold text-[#C7D4EE]">
                        {cardFee || tr('Wg tabeli banku', 'Laut Banktarif')}
                      </span>
                    </div>
                  </div>
                )}

                {offer.features && offer.features.length > 0 && (
                  <ul className="space-y-1.5">
                    {offer.features.slice(0, 4).map((feat, i) => (
                      <li key={i} className="text-xs text-[#C7D4EE] flex items-start gap-2">
                        <CheckCircle2 size={14} className="text-[#39FF88] shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.06] flex items-start gap-2 text-[11px] text-[#A8B8D8]">
                  <Info size={13} className="text-[#22D3EE] shrink-0 mt-0.5" />
                  <span>
                    {tr(
                      'Link afiliacyjny · Wiążące opłaty i warunki promocji weryfikuj w regulaminie banku przed złożeniem wniosku.',
                      'Partnerlink · Verbindliche Gebühren und Aktionsregeln vor Antragstellung direkt bei der Bank prüfen.'
                    )}
                  </span>
                </div>
              </div>

              <div className="pt-4 border-t border-white/[0.07] flex items-center justify-between gap-3">
                <span className="text-[11px] text-[#94A8CC] truncate">
                  {offer.sourceLabel || 'Tomasz Money'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    trackFunnelEvent('offer_terms_opened', {
                      offerId: offer.id,
                      category: 'accounts_hub',
                    });
                    setSelectedModalOffer(offer);
                  }}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-[#22D3EE]/15 hover:bg-[#22D3EE] text-[#22D3EE] hover:text-[#04130A] border border-[#22D3EE]/35 font-bold text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                >
                  <span>{tr('Zobacz warunki i przejdź', 'Bedingungen & Weiter')}</span>
                  <ArrowRight size={13} />
                </button>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Oferty niezależne właściciela — WYDZIELONE od pasażu Tomasz Money */}
      {independentOffers.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-white/[0.08] pb-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-[#22D3EE]">
                {tr('Niezależne źródło (poza pasażem Tomasz Money)', 'Unabhängige Quelle (außerhalb Tomasz Money)')}
              </p>
              <h2 className="font-display text-xl font-bold text-white mt-0.5">
                {tr('Polecany link bezpośredni właściciela', 'Direkter Empfehlungslink des Inhabers')}
              </h2>
            </div>
            <span className="text-[11px] text-[#94A8CC]">
              {tr('Wydzielone z głównego katalogu', 'Vom Hauptkatalog getrennt')}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            {independentOffers.map((offer) => (
              <div
                key={offer.id}
                className="rf-panel p-5 sm:p-6 flex flex-col justify-between gap-4 border border-[#22D3EE]/30"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#22D3EE]">
                        {tr('Link polecający', 'Empfehlungslink')}
                      </span>
                      <h3 className="font-display text-lg font-bold text-white mt-0.5">
                        {offer.name}
                      </h3>
                    </div>
                    <span className="text-[10px] font-semibold px-2 py-1 rounded-md bg-white/[0.07] text-[#C7D4EE] border border-white/[0.12] shrink-0">
                      {tr('Niezależne źródło', 'Eigene Quelle')}
                    </span>
                  </div>

                  {offer.description && (
                    <p className="text-xs text-[#C7D4EE] leading-relaxed">
                      {offer.description}
                    </p>
                  )}

                  <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.06] flex items-start gap-2 text-[11px] text-[#A8B8D8]">
                    <Info size={13} className="text-[#22D3EE] shrink-0 mt-0.5" />
                    <span>
                      {tr(
                        'Prywatny link polecający właściciela — nie jest elementem katalogu Tomasz Money. Przed rejestracją sprawdź aktualne opłaty i warunki bezpośrednio u dostawcy.',
                        'Privater Empfehlungslink des Inhabers – nicht Teil des Tomasz-Money-Katalogs. Bitte prüfen Sie Gebühren und Bedingungen direkt beim Anbieter.'
                      )}
                    </span>
                  </div>
                </div>

                <div className="pt-4 border-t border-white/[0.07] flex items-center justify-between gap-3">
                  <span className="text-[11px] text-[#94A8CC] truncate">
                    {offer.sourceLabel}
                  </span>
                  <a
                    href={`/api/go?offerId=${encodeURIComponent(offer.id)}&source=accounts_independent`}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() =>
                      trackFunnelEvent('partner_click', {
                        offerId: offer.id,
                        category: 'independent_direct',
                      })
                    }
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-[#22D3EE]/15 hover:bg-[#22D3EE] text-[#22D3EE] hover:text-[#04130A] border border-[#22D3EE]/35 font-bold text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                  >
                    <span>{tr('Przejdź do Revolut', 'Zu Revolut wechseln')}</span>
                    <ArrowRight size={13} />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* CTA strip */}
      <section className="rf-panel p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="space-y-1.5 max-w-xl">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#22D3EE]">
            <ShieldCheck size={15} />
            <span>{tr('Jak czytać premie bankowe', 'Kontoprämien richtig einordnen')}</span>
          </div>
          <h2 className="font-display text-xl font-bold text-white">
            {tr(
              'Premia gotówkowa a pakiet łączony — sprawdź różnicę',
              'Direktprämie vs. Kombi-Paket – der Unterschied'
            )}
          </h2>
          <p className="text-xs sm:text-sm text-[#A8B8D8] leading-relaxed">
            {tr(
              'Poradnik wyjaśnia okres karencji, wymagane transakcje oraz różnicę między pojedynczą premią a pakietem wielu warunków.',
              'Unser Leitfaden erklärt Karenzzeit, Aktivitätsbedingungen und Kombi-Aktionen.'
            )}
          </p>
        </div>

        <div className="flex flex-wrap gap-3 shrink-0">
          <button
            type="button"
            onClick={() => navigate('/poradniki/jak-czytac-premie-za-konto')}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.12] text-white font-semibold text-xs sm:text-sm inline-flex items-center gap-2 cursor-pointer"
          >
            <span>{tr('Czytaj poradnik', 'Ratgeber lesen')}</span>
          </button>
          <button
            type="button"
            onClick={handleShowBonusAccounts}
            className="rf-btn-primary min-h-[44px] px-5 py-2.5 rounded-xl text-xs sm:text-sm inline-flex items-center gap-2 cursor-pointer"
          >
            <span>{tr('Filtruj konta z premią', 'Mit Prämie filtern')}</span>
            <ArrowRight size={15} />
          </button>
        </div>
      </section>

      {/* FAQ */}
      <section className="space-y-4">
        <h2 className="font-display text-lg font-bold text-white">
          {tr('Najczęściej zadawane pytania o promocje bankowe', 'Häufige Fragen zu Bankaktionen')}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="rf-panel p-5 space-y-1.5">
            <div className="font-bold text-white flex items-center gap-1.5 text-sm">
              <HelpCircle size={15} className="text-[#22D3EE]" />
              <span>
                {tr(
                  'Czy premia gotówkowa od banku jest opodatkowana?',
                  'Ist eine Bankprämie steuerpflichtig?'
                )}
              </span>
            </div>
            <p className="text-[#A8B8D8] leading-relaxed">
              {tr(
                'W typowych promocjach sprzedaży premiowej dla osób fizycznych obowiązuje ustawowe zwolnienie z PIT do określonego limitu. Szczegółowe skutki podatkowe zawsze weryfikuj w regulaminie promocji lub u doradcy podatkowego.',
                'Bei typischen Prämienaktionen für Privatpersonen gelten gesetzliche Freibeträge. Prüfen Sie die steuerlichen Hinweise stets im jeweiligen Aktionsreglement.'
              )}
            </p>
          </div>
          <div className="rf-panel p-5 space-y-1.5">
            <div className="font-bold text-white flex items-center gap-1.5 text-sm">
              <HelpCircle size={15} className="text-[#22D3EE]" />
              <span>
                {tr(
                  'Kiedy mogę zamknąć konto po wypłacie nagrody?',
                  'Wann kann das Konto nach Prämienauszahlung gekündigt werden?'
                )}
              </span>
            </div>
            <p className="text-[#A8B8D8] leading-relaxed">
              {tr(
                'Sprawdź w regulaminie promocji, czy bank nie wymaga utrzymania rachunku przez określony czas po wypłacie premii. Po spełnieniu warunków umowę można rozwiązać z zachowaniem okresu wypowiedzenia.',
                'Prüfen Sie im Reglement eine mögliche Haltefrist nach Auszahlung sowie die reguläre Kündigungsfrist.'
              )}
            </p>
          </div>
        </div>
      </section>

      <OfferComparisonModal
        offer={selectedModalOffer}
        source="accounts_hub"
        onClose={() => setSelectedModalOffer(null)}
      />
    </div>
  );
};
