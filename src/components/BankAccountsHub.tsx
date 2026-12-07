import React, { useState, useEffect, useMemo } from 'react';
import { 
  CreditCard, 
  Gift, 
  Sparkles, 
  Zap, 
  ArrowRight, 
  CheckCircle2, 
  Coins, 
  ExternalLink,
  Info,
  HelpCircle
} from 'lucide-react';
import { fetchOffersFromApi } from '../services/apiClient';
import { recordCalculationVisit } from '../lib/userSessionState';
import { notifyPreferencesUpdated } from '../lib/offerToastBus';
import { useLanguage, Language } from '../context/LanguageContext';

interface BankAccountOffer {
  id: string;
  name: string;
  bankName: string;
  category: 'personal' | 'savings' | 'bonus' | 'student';
  monthlyFee: string;
  cardFee: string;
  cashBonus?: string;
  interestRate?: string;
  highlights: string[];
  requirements: string;
  url: string;
  isPopular?: boolean;
  isBestBonus?: boolean;
}

const getCuratedBankOffers = (lang: Language): BankAccountOffer[] => {
  const isDe = lang === 'de';
  return [
    {
      id: 'revolut-standard',
      name: isDe ? 'Revolut – Modernes Mehrwährungskonto' : 'Revolut – Nowoczesne Konto Wielowalutowe',
      bankName: 'Revolut',
      category: 'bonus',
      monthlyFee: '0 zł',
      cardFee: '0 zł',
      cashBonus: isDe ? 'Bis zu 150 zł Empfehlungsprämie' : 'Do 150 zł premii polecającej',
      interestRate: isDe ? 'bis 5,2% auf dem Sparkonto' : 'do 5.2% na koncie oszczędnościowym',
      highlights: isDe
        ? [
            'Wechsel von über 30 Währungen ohne Spread an Werktagen',
            'Kostenlose Geldabhebungen an Geldautomaten weltweit',
            'Sofortüberweisungen per Telefonnummer und Kostenteilung',
            'Über 70 Millionen Nutzer weltweit'
          ]
        : [
            'Wymiana ponad 30 walut bez spreadu w dni robocze',
            'Darmowe wypłaty z bankomatów na całym świecie',
            'Błyskawiczne przelewy na numer telefonu i split rachunków',
            'Ponad 70 milionów użytkowników'
          ],
      requirements: isDe ? 'Online-Identitätsprüfung in 5 Minuten' : 'Weryfikacja tożsamości online w 5 minut',
      url: '/api/go?offerId=revolut-standard&source=accounts',
      isPopular: true,
      isBestBonus: true
    },
    {
      id: 'mbank-ekonto',
      name: isDe ? 'eKonto do usług – mBank' : 'eKonto do usług – mBank',
      bankName: 'mBank',
      category: 'bonus',
      monthlyFee: '0 zł',
      cardFee: isDe ? '0 zł (ab 350 zł Kartenzahlungen)' : '0 zł (przy min. 350 zł płatności)',
      cashBonus: isDe ? 'Bis zu 550 zł Geldprämie' : 'Nawet 550 zł premii gotówkowej',
      interestRate: isDe ? 'bis 7,0% für Sparziele' : 'do 7.0% na cele oszczędnościowe',
      highlights: isDe
        ? [
            '0 zł Kontoführungsgebühr',
            '0 zł für BLIK-Abhebungen an allen Automaten in Polen',
            'Eine der bestbewerteten Banking-Apps in Polen',
            'Schnelles Bezahlen mit Apple Pay, Google Pay, Garmin Pay'
          ]
        : [
            '0 zł za prowadzenie rachunku',
            '0 zł za wypłaty BLIK ze wszystkich bankomatów w Polsce',
            'Jedna z najwyżej ocenianych aplikacji bankowych w PL',
            'Szybkie płatności Apple Pay, Google Pay, Garmin Pay'
          ],
      requirements: isDe
        ? 'Kontoeröffnung per Selfie oder e-Dowód + mind. 5 Kartenzahlungen'
        : 'Otwarcie konta przez selfie lub e-Dowód + min. 5 płatności kartą',
      url: '/api/go?offerId=mbank-ekonto&source=accounts',
      isPopular: true
    },
    {
      id: 'pekao-przekorzystne',
      name: 'Konto Przekorzystne – Bank Pekao S.A.',
      bankName: 'Bank Pekao S.A.',
      category: 'bonus',
      monthlyFee: isDe ? '0 zł bedingungslos' : '0 zł bezwarunkowo',
      cardFee: isDe ? '0 zł (bei 1 Zahlung & 500 zł Eingang)' : '0 zł (przy 1 płatności i wpływie 500 zł)',
      cashBonus: isDe ? 'Bis 300 zł Prämie + bis 2.400 zł in Aktionen' : 'Do 300 zł premii + do 2400 zł w promocjach',
      interestRate: isDe ? '7,0% auf dem Sparkonto' : '7.0% na Koncie Oszczędnościowym',
      highlights: isDe
        ? [
            '0 zł für Kontoführung und goldene Mehrwährungskarte',
            'Abhebungen an allen Geldautomaten in Polen und im Ausland',
            'Hohe 7,0% p.a. auf dem Sparkonto',
            'Komfortable PeoPay-App mit biometrischer Freigabe'
          ]
        : [
            '0 zł za prowadzenie konta i złotą kartę wielowalutową',
            'Wypłaty ze wszystkich bankomatów w Polsce i za granicą',
            'Wysokie 7.0% w skali roku na Koncie Oszczędnościowym',
            'Wygodna aplikacja PeoPay z autoryzacją biometryczną'
          ],
      requirements: isDe
        ? 'Online-Kontoeröffnung per Selfie oder e-Dowód und Kartenaktivität'
        : 'Otwarcie konta online przez selfie lub e-Dowód i aktywność kartą',
      url: '/api/go?offerId=pekao-przekorzystne&source=accounts',
      isBestBonus: true
    },
    {
      id: 'pko-konto-za-zero',
      name: 'PKO Konto za Zero – PKO Bank Polski',
      bankName: 'PKO Bank Polski',
      category: 'personal',
      monthlyFee: isDe ? '0 zł bedingungslos' : '0 zł bezwarunkowo',
      cardFee: isDe ? '0 zł (bei 5 Karten-/BLIK-Zahlungen)' : '0 zł (przy 5 płatnościach kartą/BLIK)',
      cashBonus: isDe ? 'Bis zu 900 zł in Boni & Cashback' : 'Nawet do 900 zł w bonusach i zwrotach',
      interestRate: isDe ? '4,0% auf Konto Oszczędnościowe Plus' : '4.0% na Koncie Oszczędnościowym Plus',
      highlights: isDe
        ? [
            '0 zł Kontoführung ohne zusätzliche Bedingungen',
            'Zugang zum größten Filial- und Automatennetz in Polen',
            'Mehrfach ausgezeichnete IKO-App für Geschwindigkeit & Komfort',
            'Rabatte und Vorteile im PKO-Treueprogramm'
          ]
        : [
            '0 zł za prowadzenie rachunku bez dodatkowych warunków',
            'Dostęp do największej sieci oddziałów i bankomatów w Polsce',
            'Aplikacja IKO wielokrotnie nagradzana za szybkość i wygodę',
            'Zniżki i rabaty w programie lojalnościowym PKO'
          ],
      requirements: isDe ? 'Online-Antrag und bargeldlose Transaktionen' : 'Złożenie wniosku online i transakcje bezgotówkowe',
      url: '/api/go?offerId=pko-konto-za-zero&source=accounts',
      isPopular: true
    },
    {
      id: 'velobank-konto',
      name: isDe ? 'VeloKonto – Banking mit Cashback' : 'VeloKonto – Bankowość z Cashbackiem',
      bankName: 'VeloBank',
      category: 'savings',
      monthlyFee: isDe ? '0 zł bedingungslos' : '0 zł bezwarunkowo',
      cardFee: isDe ? '0 zł (bei 5 Zahlungen)' : '0 zł (przy 5 płatnościach)',
      cashBonus: isDe ? 'Bis 650 zł Rückerstattung (5% Cashback)' : 'Do 650 zł zwrotu (cashback 5%)',
      interestRate: isDe ? '7,5% auf flexiblem Sparkonto' : '7.5% na Elastycznym Koncie Oszczędnościowym',
      highlights: isDe
        ? [
            'Einer der höchsten Sparzinssätze am Markt',
            'Bis zu 5% Cashback auf Alltagseinkäufe mit Karte oder Smartphone',
            'Keine versteckten Gebühren für Standardtransaktionen',
            'Monatliche Zinsgutschrift direkt aufs Konto'
          ]
        : [
            'Zdecydowanie najwyższe oprocentowanie oszczędności na rynku',
            'Aż 5% zwrotu za codzienne zakupy kartą lub telefonem',
            'Brak ukrytych opłat za podstawowe operacje',
            'Wypłata odsetek co miesiąc na Twoje konto'
          ],
      requirements: isDe ? 'Marketingeinwilligungen und monatliche Kartenzahlungen' : 'Wyrażenie zgód marketingowych i comiesięczne zakupy kartą',
      url: '/api/go?offerId=velobank-konto&source=accounts',
      isBestBonus: true
    },
    {
      id: 'millennium-360',
      name: isDe ? 'Millennium 360° – Universalkonto' : 'Millennium 360° – Uniwersalne Konto',
      bankName: 'Bank Millennium',
      category: 'personal',
      monthlyFee: isDe ? '0 zł bedingungslos' : '0 zł bezwarunkowo',
      cardFee: isDe ? '0 zł (ab 5 Zahlungen)' : '0 zł (przy min. 5 płatnościach)',
      cashBonus: isDe ? 'Bis zu 1.000 zł Prämie in Aktionen' : 'Nawet do 1000 zł premii w promocjach',
      interestRate: isDe ? '6,0% bis 100.000 zł' : '6.0% do 100 000 zł',
      highlights: isDe
        ? [
            '0 zł an allen Automaten in Polen und weltweit (nach 5 Zahlungen)',
            'Währungspaket ohne Umrechnungsgebühr bis 1.000 zł/Monat',
            'Cashback-Programm in Partner-Shops über Goodie',
            'Bequeme Abo-Verwaltung direkt in der App'
          ]
        : [
            '0 zł za wszystkie bankomaty w Polsce i na świecie (po 5 płatnościach)',
            'Pakiet walutowy bez prowizji za przewalutowanie do 1000 zł/mc',
            'Program zwrotów za zakupy w sklepach partnerskich Goodie',
            'Wygodne zarządzanie subskrypcjami w aplikacji'
          ],
      requirements: isDe ? 'Aktivierung der Mobile-App und Kontoeingang' : 'Aktywacja aplikacji mobilnej i zasilenie konta',
      url: '/api/go?offerId=millennium-360&source=accounts'
    },
    {
      id: 'alior-konto',
      name: isDe ? 'Alior Konto mit Prämien – Alior Bank' : 'Alior Konto z Nagrodami – Alior Bank',
      bankName: 'Alior Bank',
      category: 'bonus',
      monthlyFee: isDe ? '0 zł (ab 1.500 zł Geldeingang)' : '0 zł (przy wpływie min. 1500 zł)',
      cardFee: isDe ? '0 zł (ab 300 zł Zahlungen)' : '0 zł (przy płatnościach min. 300 zł)',
      cashBonus: isDe ? 'Bis 1.300 zł Gesamtvorteile & Prämien' : 'Do 1300 zł łącznych korzyści i premii',
      interestRate: isDe ? '5,5% auf dem Sparkonto' : '5.5% na koncie oszczędnościowym',
      highlights: isDe
        ? [
            '11 kostenlose Zusatzvorteile flexibel in der App wählbar',
            'Keine Umrechnungsgebühren bei Auslandszahlungen',
            'Kostenlose Ein- und Auszahlungen in Alior-Bank-Filialen',
            'Bezahlen per Smartphone, Smartwatch und BLIK-Code'
          ]
        : [
            '11 bezpłatnych korzyści do elastycznego wyboru w aplikacji',
            'Brak prowizji za przewalutowanie przy płatnościach zagranicznych',
            'Darmowe wpłaty i wypłaty w oddziałach Alior Banku',
            'Płatności telefonem, zegarkiem i kodami BLIK'
          ],
      requirements: isDe ? 'Online-Kontoeröffnung und regelmäßiger monatlicher Geldeingang' : 'Otwarcie konta online i regularne comiesięczne zasilenie',
      url: '/api/go?offerId=alior-konto&source=accounts'
    }
  ];
};

export const BankAccountsHub: React.FC = () => {
  const { language, tr, locale } = useLanguage();
  const curatedOffers = useMemo(() => getCuratedBankOffers(language), [language]);

  const savedKonta = useMemo(() => {
    try {
      const raw = localStorage.getItem('rf24_konta_state');
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          filter: (parsed.filter as 'all' | 'bonus' | 'savings' | 'personal') || 'all',
          spend: typeof parsed.spend === 'number' ? parsed.spend : 1500
        };
      }
    } catch {}
    return { filter: 'all' as const, spend: 1500 };
  }, []);

  const [filter, setFilter] = useState<'all' | 'bonus' | 'savings' | 'personal'>(savedKonta.filter);
  const [searchQuery, setSearchQuery] = useState('');
  const [estimatedMonthlySpend, setEstimatedMonthlySpend] = useState<number>(savedKonta.spend);

  useEffect(() => {
    try {
      localStorage.setItem('rf24_konta_state', JSON.stringify({
        filter,
        spend: estimatedMonthlySpend,
        updatedAt: Date.now()
      }));
      const filterLabel = filter === 'bonus'
        ? tr('Premie', 'Prämien')
        : filter === 'savings'
        ? tr('Oszczędnościowe', 'Sparkonten')
        : filter === 'personal'
        ? tr('Osobiste', 'Girokonten')
        : tr('Wszystkie', 'Alle');
      recordCalculationVisit({
        route: '/konta',
        title: tr('Hub Kont Bankowych', 'Bankkonten-Hub'),
        badge: tr('Konta', 'Konten'),
        summary: `${tr('Kategoria', 'Kategorie')}: ${filterLabel} • ${tr('Wydatki', 'Ausgaben')}: ${estimatedMonthlySpend.toLocaleString(locale)} zł/${tr('mc', 'Mon.')}`,
        updatedAt: Date.now()
      });
      notifyPreferencesUpdated();
    } catch {}
  }, [filter, estimatedMonthlySpend, language, locale]);

  // Obliczenie szacowanego rocznego zysku na premiach i cashbacku
  const calculateYearlyBenefit = (monthlySpend: number) => {
    const welcomeBonus = 500;
    const cashback = Math.min(600, Math.round(monthlySpend * 0.02 * 12));
    const savedFees = 120;
    return welcomeBonus + cashback + savedFees;
  };

  const handleShowBonusAccounts = () => {
    setFilter('bonus');
    const el = document.getElementById('bank-offers-list');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const getAccountOfferHref = (offerId?: string, directUrl?: string) => {
    const cleanId = offerId?.trim();
    if (cleanId) {
      return `/api/go?offerId=${encodeURIComponent(cleanId)}&source=accounts`;
    }
    const rawUrl = directUrl?.trim();
    if (rawUrl && (/^https?:\/\//i.test(rawUrl) || rawUrl.startsWith('/api/go'))) {
      return rawUrl;
    }
    return '/api/go?offerId=revolut-standard&source=accounts';
  };

  const [liveAccountOffers, setLiveAccountOffers] = useState<BankAccountOffer[]>([]);

  useEffect(() => {
    let isMounted = true;
    async function loadLiveAccounts() {
      try {
        const fetched = await fetchOffersFromApi({ goal: 'account' });
        if (isMounted && Array.isArray(fetched) && fetched.length > 0) {
          const mapped: BankAccountOffer[] = fetched
            .filter(o => !curatedOffers.some(c => c.id === o.id))
            .map(o => ({
              id: o.id,
              name: o.name,
              bankName: o.name.split('–')[0]?.split('-')[0]?.trim() || 'Bank',
              category: o.category?.toLowerCase().includes('oszczędn') ? 'savings' : 'personal',
              monthlyFee: o.params?.['prowadzenie'] || o.params?.['opłata'] || '0 zł',
              cardFee: o.params?.['karta'] || '0 zł',
              cashBonus: o.comment || tr('Sprawdzona oferta', 'Geprüftes Angebot'),
              interestRate: o.params?.['oprocentowanie'] || undefined,
              highlights: o.features && o.features.length > 0 ? o.features : [
                tr('Szybkie otwarcie konta przez internet', 'Schnelle Online-Kontoeröffnung'),
                tr('0 zł za prowadzenie rachunku', '0 zł Kontoführungsgebühr'),
                tr('Nowoczesna aplikacja mobilna', 'Moderne Mobile-Banking-App')
              ],
              requirements: tr('Złożenie wniosku online z dowodem osobistym', 'Online-Antrag mit Personalausweis'),
              url: `/api/go?offerId=${encodeURIComponent(o.id)}&source=accounts`
            }));
          setLiveAccountOffers(mapped);
        }
      } catch (e) {
        console.error('Błąd pobierania ofert dla kont bankowych:', e);
      }
    }
    loadLiveAccounts();
    return () => { isMounted = false; };
  }, [curatedOffers]);

  const allAccountOffers = useMemo(() => {
    return [...curatedOffers, ...liveAccountOffers];
  }, [curatedOffers, liveAccountOffers]);

  const filteredOffers = allAccountOffers.filter(offer => {
    if (filter !== 'all' && offer.category !== filter && !(filter === 'bonus' && offer.cashBonus)) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const match = offer.name.toLowerCase().includes(q) || 
                    offer.bankName.toLowerCase().includes(q) ||
                    offer.highlights.some(h => h.toLowerCase().includes(q));
      if (!match) return false;
    }
    return true;
  });

  return (
    <div className="w-full max-w-6xl mx-auto space-y-8 py-2 sm:py-4 px-2 sm:px-4 text-white">
      
      {/* ========================================================
          HERO BANNER — KONTA BANKOWE DLA OSÓB PRYWATNYCH
          ======================================================== */}
      <section className="relative overflow-hidden rounded-3xl p-6 sm:p-10 bg-[#121217] border border-white/10 shadow-2xl">
        <div className="relative z-10 max-w-3xl space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-bold uppercase tracking-wider">
            <Gift size={14} className="animate-bounce" />
            <span>{tr('Aktualne promocje bankowe i premie powitalne', 'Aktuelle Bankaktionen & Willkommensprämien')}</span>
          </div>

          <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black tracking-tight text-white leading-tight">
            {tr('Konta Bankowe i Oszczędności', 'Bankkonten & Ersparnisse')}
          </h1>
          <p className="text-base sm:text-xl font-bold text-zinc-300">
            {tr('Wybierz bezpłatne konto osobiste i odbierz premie na start.', 'Wählen Sie ein kostenloses Girokonto und sichern Sie sich Startprämien.')}
          </p>

          <p className="text-sm sm:text-base text-zinc-400 leading-relaxed font-normal">
            {tr(
              'Porównaj aktualne promocje bankowe w Polsce. Wybierz rachunek z darmowym prowadzeniem, kartą 0 zł i sprawdź warunki premii powitalnych.',
              'Vergleichen Sie aktuelle Bankaktionen in Polen. Wählen Sie ein Konto mit kostenloser Führung, 0-zł-Karte und prüfen Sie die Prämienbedingungen.'
            )}
          </p>

          {/* Szybki kalkulator korzyści dla użytkownika */}
          <div className="pt-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-4 bg-black/50 border border-white/10 p-4 rounded-2xl">
            <div className="flex-1">
              <label className="text-[11px] font-bold uppercase text-zinc-400 block mb-1">
                {tr('Ile miesięcznie wydajesz kartą lub telefonem?', 'Wie viel geben Sie monatlich mit Karte oder Handy aus?')}
              </label>
              <div className="flex items-center gap-3">
                <input 
                  type="range" 
                  min="500" 
                  max="5000" 
                  step="250"
                  value={estimatedMonthlySpend}
                  onChange={(e) => setEstimatedMonthlySpend(Number(e.target.value))}
                  className="w-full accent-[#DC143C] cursor-pointer"
                />
                <span className="text-sm font-black text-white shrink-0 min-w-[85px] text-right">
                  {estimatedMonthlySpend.toLocaleString(locale)} zł
                </span>
              </div>
            </div>

            <div className="sm:border-l border-white/10 sm:pl-4 flex flex-col justify-center gap-1.5 min-w-[200px]">
              <div>
                <span className="text-[10px] uppercase font-bold text-emerald-400 block">
                  {tr('Twój szacowany zysk rocznie:', 'Ihr geschätzter Jahresvorteil:')}
                </span>
                <span className="text-lg sm:text-xl font-black text-emerald-400">
                  +{calculateYearlyBenefit(estimatedMonthlySpend).toLocaleString(locale)} zł
                </span>
                <span className="text-[10px] text-zinc-400 block leading-tight">
                  {tr('(premia startowa + cashback + 0 zł opłat)', '(Startprämie + Cashback + 0 zł Gebühren)')}
                </span>
              </div>
              <button
                onClick={handleShowBonusAccounts}
                className="mt-1 px-3.5 py-2 rounded-xl bg-[#DC143C] hover:bg-[#b01030] text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-[#DC143C]/30 transition-all cursor-pointer active:scale-95"
              >
                <span>{tr('Wybierz konto z premią', 'Konto mit Prämie wählen')}</span>
                <ArrowRight size={13} />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================
          FILTRY I WYSZUKIWARKA
          ======================================================== */}
      <section id="bank-offers-list" className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 scroll-mt-20">
        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 custom-scrollbar">
          <button
            onClick={() => setFilter('all')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
              filter === 'all' 
                ? 'bg-[#DC143C] text-white shadow-md shadow-[#DC143C]/20' 
                : 'bg-white/5 hover:bg-white/10 text-zinc-300 border border-white/10'
            }`}
          >
            {tr('Wszystkie oferty', 'Alle Angebote')} ({allAccountOffers.length})
          </button>

          <button
            onClick={() => setFilter('bonus')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${
              filter === 'bonus' 
                ? 'bg-amber-500 text-black shadow-md shadow-amber-500/20' 
                : 'bg-white/5 hover:bg-white/10 text-amber-300 border border-amber-500/20'
            }`}
          >
            <Gift size={13} />
            <span>{tr('Z premią gotówkową', 'Mit Geldprämie')}</span>
          </button>

          <button
            onClick={() => setFilter('savings')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${
              filter === 'savings' 
                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20' 
                : 'bg-white/5 hover:bg-white/10 text-emerald-300 border border-emerald-500/20'
            }`}
          >
            <Coins size={13} />
            <span>{tr('Wysoki procent (Oszczędności)', 'Hohe Zinsen (Sparen)')}</span>
          </button>

          <button
            onClick={() => setFilter('personal')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${
              filter === 'personal' 
                ? 'bg-white text-black shadow-md' 
                : 'bg-white/5 hover:bg-white/10 text-zinc-300 border border-white/10'
            }`}
          >
            <CreditCard size={13} />
            <span>{tr('Konta 0 zł bez warunków', '0-zł-Konten ohne Bedingungen')}</span>
          </button>
        </div>

        {/* Search input */}
        <div className="relative sm:w-64">
          <input
            type="text"
            placeholder={tr('Szukaj banku lub konta...', 'Bank oder Konto suchen...')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full px-3.5 py-2 rounded-xl bg-white/5 border border-white/10 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#DC143C]"
          />
        </div>
      </section>

      {/* ========================================================
          LISTA OFERT KONT BANKOWYCH (PROMO CARDS)
          ======================================================== */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        {filteredOffers.map((offer) => (
          <div 
            key={offer.id}
            className={`relative rounded-3xl p-5 sm:p-6 bg-gradient-to-b from-[#18181d] to-[#111116] border transition-all duration-300 flex flex-col justify-between hover:border-white/20 hover:shadow-xl ${
              offer.isBestBonus ? 'border-amber-500/40 ring-1 ring-amber-500/20' : 'border-white/10'
            }`}
          >
            {/* Top Badges */}
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/10 text-white border border-white/15">
                  {offer.bankName}
                </span>

                {offer.isBestBonus && (
                  <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-400 text-black flex items-center gap-1 shadow-sm">
                    <Sparkles size={11} /> {tr('Top Premia', 'Top-Prämie')}
                  </span>
                )}

                {offer.isPopular && (
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                    Bestseller
                  </span>
                )}
              </div>

              {offer.cashBonus && (
                <div className="text-right">
                  <span className="text-[10px] text-zinc-400 uppercase font-semibold block">{tr('Bonus gotówkowy', 'Geldprämie')}</span>
                  <span className="text-xs sm:text-sm font-black text-amber-400">{offer.cashBonus}</span>
                </div>
              )}
            </div>

            {/* Title & Core Pricing */}
            <div className="space-y-3">
              <h3 className="text-base sm:text-lg font-black text-white tracking-tight">
                {offer.name}
              </h3>

              {/* Price Metric Grid */}
              <div className="grid grid-cols-3 gap-2 p-3 rounded-2xl bg-black/40 border border-white/5 text-center">
                <div>
                  <span className="text-[9px] uppercase font-bold text-zinc-400 block">{tr('Prowadzenie', 'Kontoführung')}</span>
                  <span className="text-xs sm:text-sm font-black text-emerald-400">{offer.monthlyFee}</span>
                </div>
                <div>
                  <span className="text-[9px] uppercase font-bold text-zinc-400 block">{tr('Karta', 'Karte')}</span>
                  <span className="text-xs sm:text-sm font-black text-zinc-200">{offer.cardFee}</span>
                </div>
                <div>
                  <span className="text-[9px] uppercase font-bold text-zinc-400 block">{tr('Oszczędności', 'Zinsen')}</span>
                  <span className="text-xs sm:text-sm font-black text-amber-300">{offer.interestRate || 'Standard'}</span>
                </div>
              </div>

              {/* Bullet Features */}
              <ul className="space-y-1.5 pt-1">
                {offer.highlights.map((feat, i) => (
                  <li key={i} className="text-xs text-zinc-300 flex items-start gap-2">
                    <CheckCircle2 size={14} className="text-emerald-400 shrink-0 mt-0.5" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>

              {/* Requirements Note */}
              <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/5 flex items-start gap-2 text-[11px] text-zinc-400">
                <Info size={13} className="text-zinc-500 shrink-0 mt-0.5" />
                <span><strong>{tr('Warunek premii:', 'Prämienbedingung:')}</strong> {offer.requirements}</span>
              </div>
            </div>

            {/* Bottom CTA Action */}
            <div className="pt-5 mt-4 border-t border-white/5 flex items-center justify-between gap-3">
              <span className="text-[10px] text-zinc-500 font-medium">
                {tr('Bezpieczny wniosek online (szyfrowanie SSL)', 'Sicherer Online-Antrag (SSL-Verschlüsselung)')}
              </span>

              <a
                href={getAccountOfferHref(offer.id, offer.url)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="px-4 py-2.5 rounded-xl bg-[#DC143C] hover:bg-[#b01030] text-white font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-md shadow-[#DC143C]/20 shrink-0 active:scale-95"
              >
                <span>{tr('Otwórz z premią', 'Mit Prämie eröffnen')}</span>
                <ExternalLink size={13} />
              </a>
            </div>
          </div>
        ))}
      </section>

      {/* ========================================================
          DORADCA OSOBISTY AI DLA KONT BANKOWYCH
          ======================================================== */}
      <section className="rounded-3xl p-6 sm:p-8 bg-gradient-to-br from-[#1a1215] to-[#121217] border border-[#DC143C]/30 shadow-xl flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2 max-w-xl">
          <div className="inline-flex items-center gap-1.5 text-xs font-black uppercase text-amber-300">
            <Sparkles size={14} />
            <span>{tr('Nie wiesz, które konto wybrać?', 'Unsicher, welches Konto am besten passt?')}</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
            {tr('Automatyczny dobór konta z najwyższą premią', 'Automatische Auswahl des Kontos mit höchster Prämie')}
          </h2>
          <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
            {tr(
              'Zestawiliśmy banki o najwyższej premii gotówkowej na start (do 650 zł), bezpłatnym prowadzeniu rachunku i 0 zł za wypłaty z bankomatów.',
              'Wir haben Banken mit den höchsten Startprämien (bis 650 zł), kostenloser Kontoführung und 0 zł Abhebegebühren zusammengestellt.'
            )}
          </p>
        </div>

        <button
          onClick={handleShowBonusAccounts}
          className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#DC143C] to-[#8B0000] hover:opacity-95 text-white font-black text-sm flex items-center gap-2 transition-all cursor-pointer shadow-lg shadow-[#DC143C]/30 active:scale-95 shrink-0 w-full md:w-auto justify-center"
        >
          <Zap size={16} />
          <span>{tr('Pokaż najlepsze konta z bonusem', 'Beste Konten mit Bonus zeigen')}</span>
          <ArrowRight size={16} />
        </button>
      </section>

      {/* ========================================================
          SEKCJA EDUKACYJNA (FAQ DLA OSÓB PRYWATNYCH)
          ======================================================== */}
      <section className="space-y-4 pt-4">
        <h2 className="text-lg font-black text-white tracking-tight text-center sm:text-left">
          {tr('Najczęściej zadawane pytania o promocje bankowe', 'Häufige Fragen zu Bankaktionen')}
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="p-4 rounded-2xl bg-white/5 border border-white/5 space-y-1">
            <div className="font-bold text-white flex items-center gap-1.5">
              <HelpCircle size={14} className="text-[#DC143C]" />
              <span>{tr('Czy premia gotówkowa od banku jest opodatkowana?', 'Ist die Geldprämie der Bank steuerpflichtig?')}</span>
            </div>
            <p className="text-zinc-400 leading-relaxed">
              {tr(
                'Nie. Zgodnie z polskim prawem premie z promocji bankowych dla osób fizycznych (sprzedaż premiowa) są zwolnione z podatku dochodowego PIT do kwoty 2000 zł. Otrzymujesz 100% gotówki na swoje konto.',
                'Nein. Nach polnischem Steuerrecht sind Bankprämien für Privatpersonen (Prämienverkauf) bis 2.000 zł von der Einkommensteuer (PIT) befreit. Sie erhalten 100 % netto auf Ihr Konto.'
              )}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-white/5 border border-white/5 space-y-1">
            <div className="font-bold text-white flex items-center gap-1.5">
              <HelpCircle size={14} className="text-[#DC143C]" />
              <span>{tr('Kiedy mogę zamknąć konto bez utraty premii?', 'Wann kann ich das Konto ohne Prämienverlust kündigen?')}</span>
            </div>
            <p className="text-zinc-400 leading-relaxed">
              {tr(
                'Po wypłacie nagrody możesz bez żadnych konsekwencji zachować konto lub je zamknąć. Polskie banki nie nakładają kar za rezygnację z umowy o prowadzenie rachunku.',
                'Nach Auszahlung der Prämie können Sie das Konto frei behalten oder ohne Gebühren kündigen. Polnische Banken erheben keine Vertragsstrafen für die Kontoschließung.'
              )}
            </p>
          </div>
        </div>
      </section>

      {/* Informacja prawna / Nota o charakterze informacyjnym */}
      <section className="pt-4 pb-2 border-t border-white/5">
        <p className="text-[11px] text-zinc-500 leading-relaxed text-center sm:text-left">
          {tr(
            '* Prezentowane warunki ofert, kwoty premii i oprocentowania mają charakter informacyjny i orientacyjny. Rzeczywiste warunki promocji regulują regulaminy poszczególnych banków i instytucji finansowych. Wszelkie zestawienia nie stanowią oferty w rozumieniu art. 66 Kodeksu Cywilnego.',
            '* Die dargestellten Angebotskonditionen, Prämienbeträge und Zinssätze dienen ausschließlich der unverbindlichen Information. Maßgeblich sind die Teilnahmebedingungen der jeweiligen Bank. Keine Übersicht stellt ein verbindliches Angebot dar.'
          )}
        </p>
      </section>

    </div>
  );
};
