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
} from 'lucide-react';
import { fetchOffersFromApi, Offer } from '../services/apiClient';
import { recordCalculationVisit } from '../lib/userSessionState';
import { notifyPreferencesUpdated } from '../lib/offerToastBus';
import { useLanguage, Language } from '../context/LanguageContext';
import { OfferComparisonModal } from './OfferComparisonModal';
import { AFFILIATE_DISCLOSURE } from '../data/editorialContent';
import { trackFunnelEvent } from '../lib/analyticsConsent';

interface BankAccountOffer {
  id: string;
  name: string;
  bankName: string;
  category: 'personal' | 'savings' | 'bonus' | 'student';
  monthlyFee: string;
  cardFee: string;
  cashBonus?: string;
  bonusTypeLabel?: string;
  interestRate?: string;
  highlights: string[];
  requirements: string;
  url: string;
  sourceLabel?: string;
  verificationStatus?: 'verified' | 'needs_refresh';
}

const getCuratedBankOffers = (lang: Language): BankAccountOffer[] => {
  const isDe = lang === 'de';
  return [
    {
      id: 'revolut-standard',
      name: isDe ? 'Revolut – Mehrwährungskonto' : 'Revolut – Konto Wielowalutowe',
      bankName: 'Revolut',
      category: 'bonus',
      monthlyFee: '0 zł',
      cardFee: '0 zł',
      cashBonus: isDe ? 'Bis zu 150 zł Empfehlungsprämie' : 'Do 150 zł premii polecającej',
      bonusTypeLabel: isDe ? 'Aktionsprämie (Bedingungen)' : 'Premia warunkowa (regulamin)',
      interestRate: isDe ? 'bis 5,2% (Aktionsangabe)' : 'do 5,2% (wartość katalogowa)',
      highlights: isDe
        ? [
            'Wechsel von über 30 Währungen an Werktagen laut Tarif',
            'Abhebungen bis zum Tariflimit gebührenfrei',
            'Sofortüberweisungen per Telefonnummer und Kostenteilung',
          ]
        : [
            'Wymiana ponad 30 walut w dni robocze zgodnie z planem',
            'Wypłaty z bankomatów do limitu darmowego planu',
            'Przelewy na numer telefonu i dzielenie rachunków',
          ],
      requirements: isDe
        ? 'Online-Identitätsprüfung und Erfüllung der Aktionsbedingungen'
        : 'Weryfikacja tożsamości online i spełnienie warunków regulaminu promocji',
      url: '/api/go?offerId=revolut-standard&source=accounts',
      sourceLabel: isDe ? 'Redaktionskatalog' : 'Katalog redakcyjny',
      verificationStatus: 'needs_refresh',
    },
    {
      id: 'mbank-ekonto',
      name: 'eKonto do usług – mBank',
      bankName: 'mBank',
      category: 'bonus',
      monthlyFee: '0 zł',
      cardFee: isDe ? '0 zł (ab 350 zł Kartenzahlungen)' : '0 zł (przy min. 350 zł płatności)',
      cashBonus: isDe ? 'Bis zu 550 zł Geldprämie' : 'Do 550 zł premii gotówkowej',
      bonusTypeLabel: isDe ? 'Direktprämie in Teilbeträgen' : 'Premia wypłacana w transzach',
      interestRate: isDe ? 'Aktionszins für Sparziele' : 'Oprocentowanie promocyjne na cele',
      highlights: isDe
        ? [
            '0 zł Kontoführungsgebühr',
            '0 zł für BLIK-Abhebungen laut Gebührenverzeichnis',
            'Mobile App mit Apple Pay, Google Pay und Garmin Pay',
          ]
        : [
            '0 zł za prowadzenie rachunku',
            '0 zł za wypłaty BLIK zgodnie z tabelą opłat i limitów',
            'Aplikacja mobilna z Apple Pay, Google Pay i Garmin Pay',
          ],
      requirements: isDe
        ? 'Online-Eröffnung und mind. 5 Kartenzahlungen pro Monat'
        : 'Otwarcie konta online + aktywność kartą zgodnie z regulaminem',
      url: '/api/go?offerId=mbank-ekonto&source=accounts',
      sourceLabel: isDe ? 'Redaktionskatalog' : 'Katalog redakcyjny',
      verificationStatus: 'needs_refresh',
    },
    {
      id: 'pekao-przekorzystne',
      name: 'Konto Przekorzystne – Bank Pekao S.A.',
      bankName: 'Bank Pekao S.A.',
      category: 'bonus',
      monthlyFee: isDe ? '0 zł (ohne Bedingungen)' : '0 zł bezwarunkowo',
      cardFee: isDe
        ? '0 zł (bei 1 Zahlung & 500 zł Eingang)'
        : '0 zł (przy 1 płatności i wpływie 500 zł)',
      cashBonus: isDe
        ? 'Bis 300 zł Startbonus + bis 2.400 zł in Kombivorteilen'
        : 'Do 300 zł premii startowej + do 2400 zł w promocjach łączonych',
      bonusTypeLabel: isDe ? 'Kombi-Paket (Bedingungen)' : 'Pakiet łączony (wiele warunków)',
      interestRate: isDe ? 'Aktionszins laut Banktabelle' : 'Wartość promocyjna wg tabeli banku',
      highlights: isDe
        ? [
            '0 zł Kontoführung laut Tarif',
            'Mehrwährungskarte mit App-Freigabe',
            'Mobiles Banking in der PeoPay-App',
          ]
        : [
            '0 zł za prowadzenie konta zgodnie z tabelą opłat',
            'Karta wielowalutowa i zarządzanie w aplikacji PeoPay',
            'Dostęp do konta oszczędnościowego w promocjach banku',
          ],
      requirements: isDe
        ? 'Online-Eröffnung per Selfie oder e-Dowód und Kartenaktivität'
        : 'Otwarcie konta online i spełnienie warunków aktywności w promocji',
      url: '/api/go?offerId=pekao-przekorzystne&source=accounts',
      sourceLabel: isDe ? 'Redaktionskatalog' : 'Katalog redakcyjny',
      verificationStatus: 'needs_refresh',
    },
    {
      id: 'pko-konto-za-zero',
      name: 'PKO Konto za Zero – PKO Bank Polski',
      bankName: 'PKO Bank Polski',
      category: 'personal',
      monthlyFee: isDe ? '0 zł (ohne Bedingungen)' : '0 zł bezwarunkowo',
      cardFee: isDe
        ? '0 zł (bei 5 Karten-/BLIK-Zahlungen)'
        : '0 zł (przy 5 płatnościach kartą/BLIK)',
      cashBonus: isDe
        ? 'Bis zu 900 zł in Boni & Cashback (kombiniert)'
        : 'Do 900 zł w bonusach i zwrotach (pakiet łączony)',
      bonusTypeLabel: isDe ? 'Cashback + Zusatzbedingungen' : 'Premie łączone + cashback',
      interestRate: isDe ? 'Sparkonto nach Tarif' : 'Konto Oszczędnościowe Plus wg tabeli',
      highlights: isDe
        ? [
            '0 zł Kontoführung ohne Mindesteingang',
            'Breites Filial- und Geldautomatennetz in Polen',
            'IKO-App für Überweisungen, BLIK und Karteneinstellungen',
          ]
        : [
            '0 zł za prowadzenie rachunku bez dodatkowych warunków',
            'Szeroka sieć oddziałów i bankomatów w Polsce',
            'Aplikacja IKO do płatności BLIK i zarządzania kartą',
          ],
      requirements: isDe
        ? 'Online-Antrag und bargeldlose Transaktionen laut Aktionsregeln'
        : 'Wniosek online i transakcje bezgotówkowe wg regulaminu',
      url: '/api/go?offerId=pko-konto-za-zero&source=accounts',
      sourceLabel: isDe ? 'Redaktionskatalog' : 'Katalog redakcyjny',
      verificationStatus: 'needs_refresh',
    },
    {
      id: 'velobank-konto',
      name: isDe ? 'VeloKonto – Konto mit Cashback' : 'VeloKonto – Konto z Cashbackiem',
      bankName: 'VeloBank',
      category: 'savings',
      monthlyFee: isDe ? '0 zł (ohne Bedingungen)' : '0 zł bezwarunkowo',
      cardFee: isDe ? '0 zł (bei 5 Zahlungen)' : '0 zł (przy 5 płatnościach)',
      cashBonus: isDe
        ? 'Bis 650 zł Rückerstattung (5% Cashback)'
        : 'Do 650 zł zwrotu (cashback 5%)',
      bonusTypeLabel: isDe ? 'Einzelmechanismus Cashback' : 'Jeden mechanizm: zwrot cashback',
      interestRate: isDe ? 'Aktionszins auf Sparkonto' : 'Oprocentowanie promocyjne wg tabeli',
      highlights: isDe
        ? [
            'Kombination aus Girokonto und flexiblem Sparkonto',
            'Cashback-Programm für berechtigte Kartenzahlungen (bis Limit)',
            'Monatliche Zinsgutschrift gemäß Kontovertrag',
          ]
        : [
            'Połączenie rachunku osobistego z elastycznym kontem oszczędnościowym',
            'Program zwrotu cashback za zakupy kartą do limitu promocji',
            'Miesięczna kapitalizacja odsetek zgodnie z umową',
          ],
      requirements: isDe
        ? 'Marketingeinwilligungen und monatliche Kartenzahlungen'
        : 'Zgody marketingowe i comiesięczne płatności kartą',
      url: '/api/go?offerId=velobank-konto&source=accounts',
      sourceLabel: isDe ? 'Redaktionskatalog' : 'Katalog redakcyjny',
      verificationStatus: 'needs_refresh',
    },
    {
      id: 'millennium-360',
      name: 'Millennium 360° – Bank Millennium',
      bankName: 'Bank Millennium',
      category: 'personal',
      monthlyFee: isDe ? '0 zł (ohne Bedingungen)' : '0 zł bezwarunkowo',
      cardFee: isDe ? '0 zł (ab 5 Zahlungen)' : '0 zł (przy min. 5 płatnościach)',
      cashBonus: isDe
        ? 'Bis zu 1.000 zł in Aktionsprämien'
        : 'Do 1000 zł w promocjach (łączone warunki)',
      bonusTypeLabel: isDe ? 'Kombi-Aktion' : 'Promocja łączona',
      interestRate: isDe ? 'Aktionszins bis Limit' : 'Oprocentowanie wg aktualnej edycji',
      highlights: isDe
        ? [
            'Geldautomaten weltweit nach 5 Zahlungen im Monat',
            'Währungspaket bis Monatslimit ohne Aufschlag',
            'Abo-Verwaltung und Goodie-Cashback in der App',
          ]
        : [
            'Wypłaty z bankomatów po spełnieniu warunku 5 płatności',
            'Pakiet walutowy do miesięcznego limitu bez prowizji',
            'Zarządzanie subskrypcjami i zwrotami w aplikacji',
          ],
      requirements: isDe
        ? 'Aktivierung der Mobile-App und regelmäßiger Kontoeingang'
        : 'Aktywacja aplikacji mobilnej i spełnienie warunków zasilenia',
      url: '/api/go?offerId=millennium-360&source=accounts',
      sourceLabel: isDe ? 'Redaktionskatalog' : 'Katalog redakcyjny',
      verificationStatus: 'needs_refresh',
    },
    {
      id: 'alior-konto',
      name: 'Alior Konto – Alior Bank',
      bankName: 'Alior Bank',
      category: 'bonus',
      monthlyFee: isDe
        ? '0 zł (ab 1.500 zł Geldeingang)'
        : '0 zł (przy wpływie min. 1500 zł)',
      cardFee: isDe
        ? '0 zł (ab 300 zł Zahlungen)'
        : '0 zł (przy płatnościach min. 300 zł)',
      cashBonus: isDe
        ? 'Bis 1.300 zł Gesamtvorteile (mehrteilige Aktion)'
        : 'Do 1300 zł łącznych korzyści (akcja wieloetapowa)',
      bonusTypeLabel: isDe ? 'Mehrteiliges Aktionspaket' : 'Pakiet wieloetapowy',
      interestRate: isDe ? 'Sparkonto laut Tarif' : 'Konto oszczędnościowe wg tabeli',
      highlights: isDe
        ? [
            'Zusatzvorteile flexibel in der App auswählbar',
            'Bargeldlose Zahlungen per Karte, Telefon und BLIK',
            'Ein- und Auszahlungen in Alior-Filialen',
          ]
        : [
            'Elastyczny wybór korzyści dodatkowych w aplikacji',
            'Płatności kartą, telefonem, zegarkiem i kodami BLIK',
            'Wpłaty i wypłaty w oddziałach banku',
          ],
      requirements: isDe
        ? 'Online-Kontoeröffnung und regelmäßiger monatlicher Geldeingang'
        : 'Otwarcie konta online i regularny wpływ na rachunek',
      url: '/api/go?offerId=alior-konto&source=accounts',
      sourceLabel: isDe ? 'Redaktionskatalog' : 'Katalog redakcyjny',
      verificationStatus: 'needs_refresh',
    },
  ];
};

function toModalOffer(account: BankAccountOffer): Offer {
  return {
    id: account.id,
    name: account.name,
    category: account.bankName,
    url: account.url,
    features: account.highlights,
    params: {
      Prowadzenie: account.monthlyFee,
      Karta: account.cardFee,
      ...(account.cashBonus ? { Premia: account.cashBonus } : {}),
      ...(account.interestRate ? { Oszczędności: account.interestRate } : {}),
    },
    comment: account.requirements,
    sourceLabel: account.sourceLabel || 'Katalog redakcyjny',
    verificationStatus: account.verificationStatus || 'needs_refresh',
    bonusBreakdown: account.bonusTypeLabel
      ? `${account.bonusTypeLabel}: ${account.cashBonus || ''}`
      : account.cashBonus,
    keyFees: `Prowadzenie: ${account.monthlyFee} • Karta: ${account.cardFee}`,
    totalCostNote: account.requirements,
    isAffiliate: true,
  };
}

export const BankAccountsHub: React.FC = () => {
  const navigate = useNavigate();
  const { language, tr, locale } = useLanguage();
  const curatedOffers = useMemo(() => getCuratedBankOffers(language), [language]);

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
  const [liveAccountOffers, setLiveAccountOffers] = useState<BankAccountOffer[]>([]);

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

  // Illustrative annual benefit estimate (clearly labeled as conditional)
  const calculateIllustrativeBenefit = (monthlySpend: number) => {
    const cashbackCap = Math.min(600, Math.round(monthlySpend * 0.02 * 12));
    return {
      cashbackCap,
      noteTotal: cashbackCap + 300,
    };
  };

  const illustrative = calculateIllustrativeBenefit(estimatedMonthlySpend);

  const handleShowBonusAccounts = () => {
    setFilter('bonus');
    const el = document.getElementById('bank-offers-list');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    let isMounted = true;
    async function loadLiveAccounts() {
      try {
        const fetched = await fetchOffersFromApi({ goal: 'account' });
        if (isMounted && Array.isArray(fetched) && fetched.length > 0) {
          const mapped: BankAccountOffer[] = fetched
            .filter((o) => !curatedOffers.some((c) => c.id === o.id))
            .map((o) => ({
              id: o.id,
              name: o.name,
              bankName: o.name.split('–')[0]?.split('-')[0]?.trim() || 'Bank',
              category: o.category?.toLowerCase().includes('oszczędn') ? 'savings' : 'personal',
              monthlyFee: o.params?.['prowadzenie'] || o.params?.['opłata'] || 'Sprawdź w tabeli',
              cardFee: o.params?.['karta'] || 'Sprawdź w tabeli',
              cashBonus: o.comment || undefined,
              bonusTypeLabel: o.bonusBreakdown,
              interestRate: o.params?.['oprocentowanie'] || undefined,
              highlights:
                o.features && o.features.length > 0
                  ? o.features
                  : [tr('Szczegóły i opłaty w dokumentach banku', 'Details in den Bankunterlagen')],
              requirements: tr(
                'Warunki aktywności określa regulamin promocji danego banku',
                'Bedingungen laut Aktionsreglement der jeweiligen Bank'
              ),
              url: `/api/go?offerId=${encodeURIComponent(o.id)}&source=accounts`,
              sourceLabel: o.sourceLabel || 'Katalog API',
              verificationStatus: o.verificationStatus || 'needs_refresh',
            }));
          setLiveAccountOffers(mapped);
        }
      } catch {
        // silent fallback to curated catalog
      }
    }
    loadLiveAccounts();
    return () => {
      isMounted = false;
    };
  }, [curatedOffers, tr]);

  const allAccountOffers = useMemo(
    () => [...curatedOffers, ...liveAccountOffers],
    [curatedOffers, liveAccountOffers]
  );

  const filteredOffers = allAccountOffers.filter((offer) => {
    if (filter !== 'all' && offer.category !== filter && !(filter === 'bonus' && offer.cashBonus)) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const match =
        offer.name.toLowerCase().includes(q) ||
        offer.bankName.toLowerCase().includes(q) ||
        offer.highlights.some((h) => h.toLowerCase().includes(q));
      if (!match) return false;
    }
    return true;
  });

  return (
    <div className="w-full max-w-6xl mx-auto space-y-8 py-2 sm:py-4 text-[#F1F5FF]">
      {/* HERO */}
      <section className="rf-panel p-6 sm:p-10 space-y-5">
        <div className="max-w-3xl space-y-3">
          <p className="text-xs font-bold uppercase tracking-widest text-[#22D3EE]">
            {tr('Konta bankowe i premie', 'Bankkonten & Prämien')}
          </p>

          <h1 className="font-display text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-tight [text-wrap:balance]">
            {tr(
              'Porównaj konta osobiste według realnych opłat i warunków premii',
              'Girokonten nach realen Gebühren und Prämienbedingungen vergleichen'
            )}
          </h1>

          <p className="text-sm sm:text-base text-[#A8B8D8] leading-relaxed">
            {tr(
              'W zestawieniu rozróżniamy pojedynczą premię gotówkową lub zwrot cashback (np. do 650 zł) od maksymalnych pakietów łączonych (np. do 900–1300 zł), które wymagają spełnienia wielu warunków. Przed przejściem do banku sprawdź szczegóły każdej oferty.',
              'Wir unterscheiden klar zwischen einzelnen Cashback-Beträgen (z. B. bis 650 zł) und kombinierten Aktionspaketen mit mehreren Bedingungen (z. B. bis 900–1.300 zł).'
            )}
          </p>
        </div>

        {/* Illustrative benefit estimator */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[#060D1F]/80 border border-white/[0.08] flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
          <div className="flex-1 space-y-2">
            <label htmlFor="konta-spend" className="text-xs font-semibold text-[#C7D4EE] block">
              {tr(
                'Szacowane miesięczne wydatki kartą lub telefonem (do symulacji cashback):',
                'Geschätzte monatliche Karten-/Handyausgaben (Cashback-Simulation):'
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
                'Przykładowy roczny zwrot (2%, limit 600 zł) + 300 zł premii:',
                'Beispielhafte Rückerstattung (2%, max. 600 zł) + 300 zł Bonus:'
              )}
            </span>
            <span className="font-display text-xl font-extrabold text-[#39FF88] tabular-nums">
              {tr('do ', 'bis ')}
              {illustrative.noteTotal.toLocaleString(locale)} zł
            </span>
            <span className="text-[10px] text-[#94A8CC]">
              {tr(
                'Szacunek orientacyjny — nie jest gwarantowaną wypłatą.',
                'Orientierungswert – keine garantierte Auszahlung.'
              )}
            </span>
          </div>
        </div>

        {/* Disclosure strip */}
        <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-400/25 flex items-start gap-2.5 text-xs text-amber-100">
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
      </section>

      {/* FILTERS & SEARCH */}
      <section
        id="bank-offers-list"
        className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 scroll-mt-20"
      >
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 custom-scrollbar">
          {[
            { id: 'all' as const, label: `${tr('Wszystkie', 'Alle')} (${allAccountOffers.length})`, icon: null },
            { id: 'bonus' as const, label: tr('Z premią', 'Mit Prämie'), icon: Gift },
            { id: 'savings' as const, label: tr('Oszczędnościowe', 'Sparen'), icon: Coins },
            { id: 'personal' as const, label: tr('Osobiste 0 zł', 'Giro 0 zł'), icon: CreditCard },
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

      {/* OFFER CARDS (2-step: details modal before partner link) */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
        {filteredOffers.map((offer) => (
          <div
            key={offer.id}
            className="rf-panel p-5 sm:p-6 flex flex-col justify-between gap-4"
          >
            <div className="space-y-3.5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#22D3EE]">
                    {offer.bankName}
                  </span>
                  <h2 className="font-display text-lg font-bold text-white tracking-tight mt-0.5">
                    {offer.name}
                  </h2>
                </div>
                <span className="text-[10px] font-semibold px-2 py-1 rounded-md bg-amber-500/15 text-amber-200 border border-amber-400/25 shrink-0">
                  {tr('Wymaga weryfikacji', 'Prüfung erforderlich')}
                </span>
              </div>

              {offer.cashBonus && (
                <div className="p-3 rounded-xl bg-[#060D1F]/70 border border-white/[0.07]">
                  <p className="text-[10px] uppercase tracking-wider font-semibold text-[#94A8CC]">
                    {offer.bonusTypeLabel || tr('Premia / promocja', 'Prämie / Aktion')}
                  </p>
                  <p className="text-sm font-bold text-[#39FF88] mt-0.5">{offer.cashBonus}</p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="p-2.5 rounded-xl bg-[#060D1F]/50 border border-white/[0.06]">
                  <span className="text-[10px] text-[#94A8CC] block">
                    {tr('Prowadzenie', 'Kontoführung')}
                  </span>
                  <span className="font-bold text-white">{offer.monthlyFee}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-[#060D1F]/50 border border-white/[0.06]">
                  <span className="text-[10px] text-[#94A8CC] block">
                    {tr('Karta', 'Karte')}
                  </span>
                  <span className="font-bold text-[#C7D4EE]">{offer.cardFee}</span>
                </div>
              </div>

              <ul className="space-y-1.5">
                {offer.highlights.map((feat, i) => (
                  <li key={i} className="text-xs text-[#C7D4EE] flex items-start gap-2">
                    <CheckCircle2 size={14} className="text-[#39FF88] shrink-0 mt-0.5" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>

              <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.06] flex items-start gap-2 text-[11px] text-[#A8B8D8]">
                <Info size={13} className="text-[#22D3EE] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-[#C7D4EE]">
                    {tr('Warunek:', 'Bedingung:')}
                  </strong>{' '}
                  {offer.requirements}
                </span>
              </div>
            </div>

            <div className="pt-4 border-t border-white/[0.07] flex items-center justify-between gap-3">
              <span className="text-[11px] text-[#94A8CC]">
                {offer.sourceLabel || tr('Katalog redakcyjny', 'Redaktionskatalog')}
              </span>
              <button
                type="button"
                onClick={() => {
                  trackFunnelEvent('offer_terms_opened', {
                    offerId: offer.id,
                    category: 'accounts_hub',
                  });
                  setSelectedModalOffer(toModalOffer(offer));
                }}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-[#22D3EE]/15 hover:bg-[#22D3EE] text-[#22D3EE] hover:text-[#04130A] border border-[#22D3EE]/35 font-bold text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
              >
                <span>{tr('Zobacz warunki i pełne koszty', 'Bedingungen & Kosten')}</span>
                <ArrowRight size={13} />
              </button>
            </div>
          </div>
        ))}
      </section>

      {/* CTA strip */}
      <section className="rf-panel p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="space-y-1.5 max-w-xl">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#22D3EE]">
            <ShieldCheck size={15} />
            <span>{tr('Jak czytać premie bankowe', 'Kontoprämien richtig einordnen')}</span>
          </div>
          <h2 className="font-display text-xl font-bold text-white">
            {tr(
              'Premia 650 zł czy 900 zł? Sprawdź różnicę przed otwarciem konta',
              '650 zł oder 900 zł? Den Unterschied vorab kennen'
            )}
          </h2>
          <p className="text-xs sm:text-sm text-[#A8B8D8] leading-relaxed">
            {tr(
              'Przygotowaliśmy krótki poradnik wyjaśniający okres karencji, wymagane transakcje oraz różnicę między premią gotówkową a pakietem łączonym.',
              'Unser kurzer Leitfaden erklärt Karenzzeit, Aktivitätsbedingungen und Kombi-Aktionen.'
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
