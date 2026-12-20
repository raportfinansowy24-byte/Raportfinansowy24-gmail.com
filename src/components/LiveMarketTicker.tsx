import React from 'react';
import { ExternalLink, Info } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { OFFICIAL_REFERENCE_SOURCES } from '../data/editorialContent';

/**
 * Calm, honest official reference bar.
 * Replaces the former hardcoded "LIVE" pulsing ticker with verified links to official sources.
 */
export const LiveMarketTicker: React.FC = () => {
  const { language, tr } = useLanguage();

  return (
    <div
      role="region"
      aria-label={tr('Oficjalne źródła wskaźników rynkowych', 'Offizielle Marktreferenzen')}
      className="w-full border-b border-slate-700/40 bg-[#081229]/90 px-4 sm:px-6 lg:px-8 py-2"
    >
      <div className="max-w-7xl mx-auto flex flex-col lg:flex-row lg:items-center justify-between gap-2 text-[11px] text-slate-300">
        <div className="flex items-center gap-2 min-w-0">
          <Info size={13} className="text-[#22D3EE] shrink-0" />
          <span className="truncate">
            {tr(
              'Stopy NBP, WIBOR/WIRON i warunki promocji zmieniają się — przed decyzją sprawdź oficjalne źródła:',
              'NBP-Zinsen, WIBOR/WIRON und Aktionsbedingungen ändern sich — prüfen Sie offizielle Quellen:'
            )}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 shrink-0">
          {OFFICIAL_REFERENCE_SOURCES.map((source) => (
            <a
              key={source.id}
              href={source.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-slate-200 hover:text-[#22D3EE] transition-colors whitespace-nowrap"
            >
              <span>{language === 'de' ? source.labelDe : source.labelPl}</span>
              <ExternalLink size={11} className="text-slate-400" />
            </a>
          ))}
        </div>
      </div>
    </div>
  );
};
