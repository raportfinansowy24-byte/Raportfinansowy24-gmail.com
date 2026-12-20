import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  BookOpen,
  ExternalLink,
  Mail,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
  Scale,
  FileSearch,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import {
  EDITORIAL_AUTHOR,
  AFFILIATE_DISCLOSURE,
  OFFICIAL_REFERENCE_SOURCES,
} from '../data/editorialContent';
import { trackFunnelEvent } from '../lib/analyticsConsent';

export const MethodologyPage: React.FC = () => {
  const { tr } = useLanguage();
  const navigate = useNavigate();

  useEffect(() => {
    trackFunnelEvent('methodology_viewed');
  }, []);

  return (
    <div className="w-full max-w-4xl mx-auto space-y-8 py-4 sm:py-6 text-[#F1F5FF]">
      {/* Header */}
      <section className="rf-panel p-6 sm:p-10 space-y-4">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#22D3EE]">
          <ShieldCheck size={16} />
          <span>{tr('Metodyka i przejrzystość', 'Methodik & Transparenz')}</span>
        </div>

        <h1 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-white leading-tight [text-wrap:balance]">
          {tr(
            'Jak porównujemy oferty i oznaczamy współpracę afiliacyjną',
            'Wie wir Angebote vergleichen und Partnerlinks kennzeichnen'
          )}
        </h1>

        <p className="text-sm sm:text-base text-[#A8B8D8] leading-relaxed max-w-3xl">
          {tr(
            'RaportFinansowy24 to niezależny serwis informacyjny i porównywarka online. Niniejsza strona wyjaśnia, skąd pochodzą dane w zestawieniach, jak sortujemy produkty, jak zarabiamy oraz jak zgłosić błąd lub nieaktualny warunek.',
            'RaportFinansowy24 ist ein unabhängiges Informations- und Vergleichsportal. Diese Seite erklärt Datenquellen, Sortierkriterien, Vergütung sowie unseren Korrekturprozess.'
          )}
        </p>

        <div className="pt-3 border-t border-white/[0.08] flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#A8B8D8]">
          <span>
            {tr('Autor i redakcja:', 'Redaktion:')}{' '}
            <strong className="text-white">{EDITORIAL_AUTHOR.name}</strong>
          </span>
          <span>
            {tr('Ostatni przegląd metodyki:', 'Letzte Prüfung:')}{' '}
            <strong className="font-mono text-white">{EDITORIAL_AUTHOR.lastReviewed}</strong>
          </span>
          <a
            href={`mailto:${EDITORIAL_AUTHOR.email}`}
            className="inline-flex items-center gap-1.5 text-[#22D3EE] hover:text-white transition-colors"
          >
            <Mail size={13} />
            <span>{EDITORIAL_AUTHOR.email}</span>
          </a>
        </div>
      </section>

      {/* Affiliate disclosure */}
      <section className="rf-panel p-6 sm:p-8 space-y-4">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <Scale size={18} className="text-[#22D3EE]" />
          <h2 className="font-display text-lg sm:text-xl font-bold">
            {tr('Model wynagrodzenia i ujawnienie afiliacyjne', 'Vergütungsmodell & Offenlegung')}
          </h2>
        </div>

        <p className="text-sm text-[#A8B8D8] leading-relaxed">
          {tr(AFFILIATE_DISCLOSURE.shortPl, AFFILIATE_DISCLOSURE.shortDe)}
        </p>

        <ul className="space-y-2.5 text-sm text-[#C7D4EE]">
          <li className="flex items-start gap-2.5">
            <CheckCircle2 size={16} className="text-[#39FF88] shrink-0 mt-0.5" />
            <span>
              {tr(
                'Linki oznaczone jako przejście do banku/partnera prowadzą przez ścieżkę /api/go, która rejestruje wyłącznie anonimowy identyfikator kampanii lub parametru UTM bez zapisywania wrażliwych danych finansowych użytkownika.',
                'Links zu Partnerbanken führen über /api/go und übertragen lediglich anonyme Kampagnen- oder UTM-Parameter ohne sensible Finanzdaten.'
              )}
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <CheckCircle2 size={16} className="text-[#39FF88] shrink-0 mt-0.5" />
            <span>
              {tr(
                'Korzystanie z kalkulatorów rat, hipoteki, oszczędności i poradników jest bezpłatne i nie wymaga podawania danych kontaktowych.',
                'Die Nutzung der Raten-, Hypotheken-, Sparrechner und Ratgeber ist kostenlos und erfordert keine Kontaktdaten.'
              )}
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <CheckCircle2 size={16} className="text-[#39FF88] shrink-0 mt-0.5" />
            <span>
              {tr(
                'W zestawieniach nie używamy etykiet „#1”, „najniższa marża” ani nieudokumentowanych obietnic akceptacji wniosku.',
                'In unseren Übersichten verzichten wir auf unbelegte Superlative oder Garantien zur Kreditzusage.'
              )}
            </span>
          </li>
        </ul>
      </section>

      {/* Sorting & Ranking criteria */}
      <section className="rf-panel p-6 sm:p-8 space-y-4">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <FileSearch size={18} className="text-[#22D3EE]" />
          <h2 className="font-display text-lg sm:text-xl font-bold">
            {tr('Kryteria sortowania i weryfikacji ofert', 'Sortier- und Prüfkriterien')}
          </h2>
        </div>

        <p className="text-sm text-[#A8B8D8] leading-relaxed">
          {tr(AFFILIATE_DISCLOSURE.rankingPl, AFFILIATE_DISCLOSURE.rankingDe)}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <div className="p-4 rounded-xl bg-[#060D1F]/70 border border-white/[0.08] space-y-2">
            <h3 className="text-sm font-bold text-white">
              {tr('Kredyty i hipoteki', 'Kredite & Baufinanzierung')}
            </h3>
            <p className="text-xs text-[#A8B8D8] leading-relaxed">
              {tr(
                'Priorytetem porównania jest całkowity koszt kredytu i RRSO dla takich samych parametrów kwoty oraz okresu. Wyraźnie oznaczamy szacunki kalkulatora jako symulacje orientacyjne.',
                'Entscheidend sind Gesamtkosten und Effektivzins (RRSO) bei identischer Summe und Laufzeit. Rechnerergebnisse sind stets als Orientierung gekennzeichnet.'
              )}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#060D1F]/70 border border-white/[0.08] space-y-2">
            <h3 className="text-sm font-bold text-white">
              {tr('Konta bankowe i premie', 'Bankkonten & Prämien')}
            </h3>
            <p className="text-xs text-[#A8B8D8] leading-relaxed">
              {tr(
                'Rozdzielamy bezpośrednią premię gotówkową od maksymalnej łącznej puli zwrotów cashback i promocji łączonych. Zawsze wskazujemy warunki bezpłatności rachunku oraz karty.',
                'Wir trennen direkte Geldprämien von maximalen Cashback- oder Kombivorteilen und weisen die Bedingungen für Gebührenfreiheit aus.'
              )}
            </p>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-400/25 flex items-start gap-3 text-xs text-amber-100">
          <AlertCircle size={16} className="text-amber-300 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            {tr(
              'Polityka aktualności: część parametrów w statycznej bazie ofert pochodzi z katalogu redakcyjnego i wymaga okresowej weryfikacji z aktualną tabelą opłat oraz regulaminem promocji banku. Oferty bez automatycznej synchronizacji z bankiem oznaczamy etykietą „Wymaga weryfikacji”.',
              'Aktualitätshinweis: Teile der statischen Angebotsbasis erfordern eine regelmäßige Gegenprüfung mit dem aktuellen Preisverzeichnis der Bank. Nicht automatisch synchronisierte Angebote werden entsprechend gekennzeichnet.'
            )}
          </p>
        </div>
      </section>

      {/* Official reference sources */}
      <section className="rf-panel p-6 sm:p-8 space-y-4">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <BookOpen size={18} className="text-[#22D3EE]" />
          <h2 className="font-display text-lg sm:text-xl font-bold">
            {tr('Oficjalne źródła referencyjne', 'Offizielle Referenzquellen')}
          </h2>
        </div>

        <p className="text-sm text-[#A8B8D8] leading-relaxed">
          {tr(
            'Zamiast wyświetlać niezweryfikowane na żywo wskaźniki makroekonomiczne, odsyłamy bezpośrednio do oficjalnych instytucji:',
            'Statt nicht live verifizierter Marktdaten verweisen wir direkt auf die offiziellen Stellen:'
          )}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {OFFICIAL_REFERENCE_SOURCES.map((source) => (
            <a
              key={source.id}
              href={source.url}
              target="_blank"
              rel="noopener noreferrer"
              className="p-4 rounded-xl bg-[#060D1F]/60 hover:bg-[#132347] border border-white/[0.08] hover:border-[#22D3EE]/40 flex items-center justify-between gap-3 transition-colors"
            >
              <div>
                <p className="text-sm font-semibold text-white">
                  {tr(source.labelPl, source.labelDe)}
                </p>
                <p className="text-xs text-[#94A8CC] mt-0.5">
                  {tr(source.statusPl, source.statusDe)}
                </p>
              </div>
              <ExternalLink size={15} className="text-[#22D3EE] shrink-0" />
            </a>
          ))}
        </div>
      </section>

      {/* Scope of verification & corrections */}
      <section className="rf-panel p-6 sm:p-8 space-y-4">
        <h2 className="font-display text-lg sm:text-xl font-bold text-white">
          {tr('Zgłaszanie poprawek i zakres danych', 'Korrekturen melden & Datenherkunft')}
        </h2>
        <p className="text-sm text-[#A8B8D8] leading-relaxed">
          {tr(
            'Jeśli zauważyłeś nieaktualną opłatę, wygasłą promocję lub błąd w kalkulatorze, napisz na adres raportfinansowy24@gmail.com z linkiem do podstrony. Poprawki weryfikujemy i aktualizujemy w bazie redakcyjnej.',
            'Wenn Ihnen eine veraltete Gebühr, eine abgelaufene Aktion oder ein Rechenfehler auffällt, schreiben Sie bitte an raportfinansowy24@gmail.com mit dem Link zur Seite.'
          )}
        </p>
        <p className="text-xs text-[#94A8CC] leading-relaxed">
          {tr(
            'Uwaga o zgodności: informacje na portalu mają charakter edukacyjny i porównawczy. Nie stanowią porady finansowej, prawnej ani podatkowej, ani oferty w rozumieniu art. 66 Kodeksu Cywilnego. Ostateczne warunki umowy określa właściwa instytucja finansowa. Treści i procesy afiliacyjne przed kampaniami reklamowymi warto poddać przeglądowi prawnemu.',
            'Hinweis: Alle Informationen dienen ausschließlich zu Informations- und Vergleichszwecken und stellen keine Finanz-, Rechts- oder Steuerberatung dar.'
          )}
        </p>

        <div className="pt-2 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => navigate('/poradniki')}
            className="rf-btn-primary px-5 py-2.5 rounded-xl text-sm inline-flex items-center gap-2 cursor-pointer"
          >
            <span>{tr('Zobacz poradniki finansowe', 'Zu den Finanzratgebern')}</span>
            <ArrowRight size={15} />
          </button>
          <button
            type="button"
            onClick={() => navigate('/loan')}
            className="px-5 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.12] text-sm font-semibold text-white transition-colors cursor-pointer"
          >
            {tr('Otwórz kalkulator kredytu', 'Kreditrechner öffnen')}
          </button>
        </div>
      </section>
    </div>
  );
};
