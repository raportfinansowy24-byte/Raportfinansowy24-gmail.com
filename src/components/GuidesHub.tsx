import React, { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  BookOpen,
  ArrowLeft,
  ArrowRight,
  Clock,
  ExternalLink,
  Mail,
  HelpCircle,
  ShieldCheck,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { EDITORIAL_GUIDES, EDITORIAL_AUTHOR } from '../data/editorialContent';
import { trackFunnelEvent } from '../lib/analyticsConsent';

export const GuidesHub: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { language, tr } = useLanguage();

  const match = location.pathname.match(/^\/poradniki\/([^/?#]+)\/?$/);
  const slug = match ? decodeURIComponent(match[1]) : undefined;

  const activeGuide = slug
    ? EDITORIAL_GUIDES.find((guide) => guide.slug === slug) || null
    : null;

  useEffect(() => {
    trackFunnelEvent('guide_viewed', { slug: activeGuide ? activeGuide.slug : 'index' });
  }, [activeGuide]);

  // Single guide article view
  if (slug && activeGuide) {
    const sections = language === 'de' ? activeGuide.sectionsDe : activeGuide.sectionsPl;
    const faqs = language === 'de' ? activeGuide.faqsDe : activeGuide.faqsPl;

    return (
      <article className="w-full max-w-3xl mx-auto space-y-6 py-4 sm:py-6 text-[#F1F5FF]">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate('/poradniki')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A8B8D8] hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft size={14} />
            <span>{tr('Wszystkie poradniki', 'Alle Ratgeber')}</span>
          </button>
          <span className="text-xs font-mono text-[#94A8CC]">
            {tr('Przegląd:', 'Geprüft:')} {activeGuide.reviewedAt}
          </span>
        </div>

        <header className="rf-panel p-6 sm:p-10 space-y-4">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#22D3EE] font-semibold">
            <span className="uppercase tracking-wider">
              {tr(activeGuide.categoryPl, activeGuide.categoryDe)}
            </span>
            <span className="text-white/20">•</span>
            <span className="inline-flex items-center gap-1 text-[#A8B8D8] font-normal">
              <Clock size={12} />
              {tr(activeGuide.readTimePl, activeGuide.readTimeDe)}
            </span>
          </div>

          <h1 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-white leading-tight [text-wrap:balance]">
            {tr(activeGuide.titlePl, activeGuide.titleDe)}
          </h1>

          <p className="text-sm sm:text-base text-[#A8B8D8] leading-relaxed">
            {tr(activeGuide.summaryPl, activeGuide.summaryDe)}
          </p>

          <div className="pt-3 border-t border-white/[0.08] flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-[#94A8CC]">
            <span>
              {tr('Autor:', 'Autor:')}{' '}
              <strong className="text-white">{EDITORIAL_AUTHOR.name}</strong>
            </span>
            <a
              href={`mailto:${EDITORIAL_AUTHOR.email}`}
              className="inline-flex items-center gap-1 text-[#22D3EE] hover:text-white transition-colors"
            >
              <Mail size={12} />
              <span>{EDITORIAL_AUTHOR.email}</span>
            </a>
            <button
              type="button"
              onClick={() => navigate('/metodologia')}
              className="inline-flex items-center gap-1 text-[#A8B8D8] hover:text-white underline cursor-pointer"
            >
              <ShieldCheck size={12} />
              <span>{tr('Metodyka', 'Methodik')}</span>
            </button>
          </div>
        </header>

        <div className="rf-panel p-6 sm:p-10 space-y-7">
          {sections.map((section) => (
            <section key={section.heading} className="space-y-2.5">
              <h2 className="font-display text-lg sm:text-xl font-bold text-white">
                {section.heading}
              </h2>
              {section.paragraphs.map((paragraph, idx) => (
                <p
                  key={idx}
                  className="text-sm sm:text-[15px] text-[#C7D4EE] leading-relaxed"
                >
                  {paragraph}
                </p>
              ))}
            </section>
          ))}

          {faqs.length > 0 && (
            <section className="pt-6 border-t border-white/[0.08] space-y-3">
              <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
                <HelpCircle size={17} className="text-[#22D3EE]" />
                <span>{tr('Najczęstsze pytania', 'Häufige Fragen')}</span>
              </h2>
              <div className="space-y-3">
                {faqs.map((faq) => (
                  <div
                    key={faq.question}
                    className="p-4 rounded-xl bg-[#060D1F]/60 border border-white/[0.07] space-y-1.5"
                  >
                    <h3 className="text-sm font-bold text-white">{faq.question}</h3>
                    <p className="text-xs sm:text-sm text-[#A8B8D8] leading-relaxed">
                      {faq.answer}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Sources */}
          <section className="pt-6 border-t border-white/[0.08] space-y-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#94A8CC]">
              {tr('Źródła i podstawy', 'Quellen & Grundlagen')}
            </h2>
            <ul className="space-y-1.5">
              {activeGuide.sources.map((src) => (
                <li key={src.url}>
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs text-[#22D3EE] hover:text-white transition-colors"
                  >
                    <ExternalLink size={12} />
                    <span>{src.label}</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>

          {/* Contextual CTA */}
          <div className="pt-6 border-t border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-xs text-[#94A8CC] max-w-md leading-relaxed">
              {tr(
                'Materiał ma charakter edukacyjny i nie zastępuje indywidualnej oceny banku ani doradcy. Zauważyłeś błąd? Napisz na raportfinansowy24@gmail.com.',
                'Dieser Beitrag dient der Information und ersetzt keine individuelle Bank- oder Rechtsberatung.'
              )}
            </p>
            <button
              type="button"
              onClick={() => navigate(activeGuide.ctaRoute)}
              className="rf-btn-primary px-5 py-3 rounded-xl text-sm inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer"
            >
              <span>{tr(activeGuide.ctaLabelPl, activeGuide.ctaLabelDe)}</span>
              <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </article>
    );
  }

  // Guides index (also fallback if unknown slug)
  return (
    <div className="w-full max-w-5xl mx-auto space-y-8 py-4 sm:py-6 text-[#F1F5FF]">
      <section className="rf-panel p-6 sm:p-10 space-y-4">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#22D3EE]">
          <BookOpen size={16} />
          <span>{tr('Baza wiedzy', 'Wissensbereich')}</span>
        </div>
        <h1 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-white leading-tight [text-wrap:balance]">
          {tr(
            'Poradniki finansowe bez żargonu i marketingowych obietnic',
            'Finanzratgeber ohne Fachjargon und Werbeversprechen'
          )}
        </h1>
        <p className="text-sm sm:text-base text-[#A8B8D8] max-w-2xl leading-relaxed">
          {tr(
            'Krótkie materiały przygotowane przez Zespół RaportFinansowy24, które pomagają bezpiecznie porównywać RRSO, regulaminy premii bankowych, kredyty hipoteczne oraz dane spółek w KRS.',
            'Kompakte Leitfäden von Team RaportFinansowy24 zu Effektivzins (RRSO), Kontoprämien, Baufinanzierungen und KRS-Unternehmensprüfungen.'
          )}
        </p>
        {slug && !activeGuide && (
          <p className="text-xs text-amber-300">
            {tr(
              'Nie znaleziono wybranego poradnika. Poniżej znajdziesz wszystkie dostępne artykuły.',
              'Der gesuchte Ratgeber wurde nicht gefunden. Unten finden Sie alle verfügbaren Beiträge.'
            )}
          </p>
        )}
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {EDITORIAL_GUIDES.map((guide) => (
          <button
            key={guide.slug}
            type="button"
            onClick={() => navigate(`/poradniki/${guide.slug}`)}
            className="rf-panel rf-panel-interactive p-6 text-left flex flex-col justify-between gap-4 cursor-pointer"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-bold uppercase tracking-wider text-[#22D3EE]">
                  {tr(guide.categoryPl, guide.categoryDe)}
                </span>
                <span className="text-[#94A8CC] inline-flex items-center gap-1">
                  <Clock size={12} />
                  {tr(guide.readTimePl, guide.readTimeDe)}
                </span>
              </div>
              <h2 className="font-display text-lg font-bold text-white leading-snug">
                {tr(guide.titlePl, guide.titleDe)}
              </h2>
              <p className="text-sm text-[#A8B8D8] leading-relaxed">
                {tr(guide.summaryPl, guide.summaryDe)}
              </p>
            </div>

            <div className="pt-3 border-t border-white/[0.07] flex items-center justify-between text-xs font-semibold">
              <span className="text-[#94A8CC] font-mono">{guide.reviewedAt}</span>
              <span className="inline-flex items-center gap-1 text-[#39FF88]">
                <span>{tr('Czytaj poradnik', 'Ratgeber lesen')}</span>
                <ArrowRight size={13} />
              </span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};
