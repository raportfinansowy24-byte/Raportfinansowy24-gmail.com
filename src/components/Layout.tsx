import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Calculator,
  Home,
  PiggyBank,
  CreditCard,
  ShieldAlert,
  Building2,
  BookOpen,
  ShieldCheck,
  Mail,
  Gift,
  Crown,
  Activity,
  GitPullRequest,
  Menu,
  X,
  SlidersHorizontal,
} from 'lucide-react';
import { referralService, ReferralState } from '../services/referral.service';
import { VoiceSearchControl } from './VoiceSearchControl';
import { SystemHealthCheck } from './SystemHealthCheck';
import { AiSyncHubModal } from './AiSyncHubModal';
import { useLanguage } from '../context/LanguageContext';
import { resetAnalyticsConsent } from '../lib/analyticsConsent';
import { EDITORIAL_AUTHOR } from '../data/editorialContent';

interface NavEntry {
  labelPl: string;
  labelDe: string;
  path: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  matchPaths: string[];
}

const PRIMARY_NAV_ITEMS: NavEntry[] = [
  { labelPl: 'Pulpit', labelDe: 'Übersicht', path: '/', icon: LayoutDashboard, matchPaths: ['/'] },
  { labelPl: 'Kredyt', labelDe: 'Kredit', path: '/loan', icon: Calculator, matchPaths: ['/loan'] },
  {
    labelPl: 'Hipoteka',
    labelDe: 'Hypothek',
    path: '/mortgage',
    icon: Home,
    matchPaths: ['/mortgage', '/hipoteka', '/kredyt-hipoteczny'],
  },
  { labelPl: 'Oszczędzanie', labelDe: 'Sparen', path: '/savings', icon: PiggyBank, matchPaths: ['/savings'] },
  {
    labelPl: 'Oferty',
    labelDe: 'Angebote',
    path: '/oferty',
    icon: CreditCard,
    matchPaths: ['/oferty', '/konta', '/banki', '/konta-bankowe'],
  },
  {
    labelPl: 'Asystent AI',
    labelDe: 'KI-Berater',
    path: '/protokol',
    icon: ShieldAlert,
    matchPaths: ['/protokol', '/lejek', '/funnel', '/audyt'],
  },
];

const SECONDARY_NAV_ITEMS: NavEntry[] = [
  {
    labelPl: 'Dla firm (NIP/KRS)',
    labelDe: 'Für Firmen (NIP/KRS)',
    path: '/firma',
    icon: Building2,
    matchPaths: ['/firma', '/spolka', '/krs', '/analiza-firmy'],
  },
  {
    labelPl: 'Metodologia',
    labelDe: 'Methodik',
    path: '/metodologia',
    icon: ShieldCheck,
    matchPaths: ['/metodologia'],
  },
  {
    labelPl: 'Poradniki',
    labelDe: 'Ratgeber',
    path: '/poradniki',
    icon: BookOpen,
    matchPaths: ['/poradniki'],
  },
];

function isNavActive(pathname: string, item: NavEntry): boolean {
  if (item.path === '/') return pathname === '/';
  return item.matchPaths.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

export const Sidebar = ({
  mobileOpen,
  onCloseMobile,
  onOpenReferral,
}: {
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onOpenReferral?: () => void;
}) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { tr } = useLanguage();

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMobile();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen, onCloseMobile]);

  const handleGo = (path: string) => {
    navigate(path);
    onCloseMobile();
  };

  const renderBrand = () => (
    <button
      type="button"
      onClick={() => handleGo('/')}
      className="flex items-center gap-2.5 text-left group cursor-pointer select-none focus:outline-none"
    >
      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#22D3EE] via-[#10B981] to-[#39FF88] flex items-center justify-center font-display font-black text-[#04130A] text-sm shadow-lg shadow-[#22D3EE]/15 group-hover:scale-105 transition-transform shrink-0">
        24
      </div>
      <div className="min-w-0">
        <span className="block font-display text-[15px] font-extrabold tracking-tight text-white leading-none truncate">
          RaportFinansowy<span className="text-[#39FF88]">24</span>
        </span>
        <span className="block text-[10px] text-[#94A8CC] font-medium tracking-wider uppercase mt-1">
          {tr('Porównywarka i analiza', 'Vergleich & Analyse')}
        </span>
      </div>
    </button>
  );

  const renderNavSection = (items: NavEntry[], heading?: string) => (
    <div className="space-y-1">
      {heading && (
        <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#6E84AE]">
          {heading}
        </p>
      )}
      {items.map((item) => {
        const Icon = item.icon;
        const active = isNavActive(location.pathname, item);
        return (
          <button
            key={item.path}
            type="button"
            onClick={() => handleGo(item.path)}
            aria-current={active ? 'page' : undefined}
            className={`w-full min-h-[42px] flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-semibold transition-all cursor-pointer border ${
              active
                ? 'bg-[#22D3EE]/12 text-white border-[#22D3EE]/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
                : 'text-[#A8B8D8] hover:text-white hover:bg-white/[0.04] border-transparent'
            }`}
          >
            <Icon
              size={17}
              className={active ? 'text-[#39FF88] shrink-0' : 'text-[#6E84AE] shrink-0'}
            />
            <span className="truncate">{tr(item.labelPl, item.labelDe)}</span>
          </button>
        );
      })}
    </div>
  );

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#091227] border-r border-white/[0.08] px-3.5 py-4">
      <div className="flex items-center justify-between gap-2 px-1 pb-5 border-b border-white/[0.07]">
        {renderBrand()}
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label={tr('Zamknij menu', 'Menü schließen')}
          className="lg:hidden p-2 rounded-lg text-[#A8B8D8] hover:text-white hover:bg-white/[0.06] cursor-pointer"
        >
          <X size={18} />
        </button>
      </div>

      <nav
        aria-label={tr('Główna nawigacja', 'Hauptnavigation')}
        className="flex-1 overflow-y-auto py-5 space-y-6 custom-scrollbar"
      >
        {renderNavSection(PRIMARY_NAV_ITEMS, tr('Dla Ciebie', 'Privatkunden'))}
        <div className="border-t border-white/[0.07] pt-5">
          {renderNavSection(SECONDARY_NAV_ITEMS, tr('Firmy i wiedza', 'B2B & Wissen'))}
        </div>
      </nav>

      <div className="pt-4 border-t border-white/[0.07] space-y-2">
        {onOpenReferral && (
          <button
            type="button"
            onClick={() => {
              onCloseMobile();
              onOpenReferral();
            }}
            className="w-full min-h-[40px] flex items-center gap-2.5 px-3 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-xs font-semibold text-[#C7D4EE] hover:text-white transition-colors cursor-pointer"
          >
            <Gift size={15} className="text-[#22D3EE] shrink-0" />
            <span className="truncate">{tr('Program poleceń', 'Empfehlungsprogramm')}</span>
          </button>
        )}
        <a
          href={`mailto:${EDITORIAL_AUTHOR.email}`}
          className="flex items-center gap-2 px-3 py-1.5 text-[11px] text-[#94A8CC] hover:text-white transition-colors truncate"
        >
          <Mail size={13} className="text-[#22D3EE] shrink-0" />
          <span className="truncate">{EDITORIAL_AUTHOR.email}</span>
        </a>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed left sidebar */}
      <aside className="hidden lg:block lg:fixed lg:inset-y-0 lg:left-0 lg:w-64 z-40">
        {sidebarContent}
      </aside>

      {/* Mobile slide-out drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label={tr('Menu nawigacji', 'Navigationsmenü')}
        >
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
};

export const Header = ({
  onOpenReferral,
  onOpenMobileMenu,
}: {
  onOpenReferral?: () => void;
  onOpenMobileMenu?: () => void;
}) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { language, setLanguage, tr } = useLanguage();
  const [refState, setRefState] = useState<ReferralState>(referralService.getState());

  useEffect(() => {
    const unsub = referralService.subscribe(setRefState);
    return () => unsub();
  }, []);

  const allItems = [...PRIMARY_NAV_ITEMS, ...SECONDARY_NAV_ITEMS];
  const currentEntry = allItems.find((entry) => isNavActive(location.pathname, entry));
  const pageTitle = currentEntry
    ? tr(currentEntry.labelPl, currentEntry.labelDe)
    : location.pathname.startsWith('/o-nas') || location.pathname.startsWith('/about')
    ? tr('O nas', 'Über uns')
    : 'RaportFinansowy24';

  return (
    <header className="sticky top-0 z-30 w-full h-14 sm:h-16 border-b border-white/[0.08] bg-[#060D1F]/90 backdrop-blur-xl">
      <div className="h-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2">
        {/* Left: mobile drawer trigger + brand on mobile / section title on desktop */}
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label={tr('Otwórz menu', 'Menü öffnen')}
            className="lg:hidden min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] text-white cursor-pointer shrink-0"
          >
            <Menu size={19} />
          </button>

          <button
            type="button"
            onClick={() => navigate('/')}
            className="lg:hidden flex items-center gap-2 cursor-pointer select-none min-w-0"
          >
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#22D3EE] to-[#39FF88] flex items-center justify-center font-display font-black text-[#04130A] text-xs shrink-0">
              24
            </div>
            <span className="font-display text-sm font-extrabold text-white tracking-tight truncate">
              Raport<span className="text-[#39FF88]">24</span>
            </span>
          </button>

          <span className="hidden lg:inline text-sm font-semibold text-[#C7D4EE] truncate">
            {pageTitle}
          </span>
        </div>

        {/* Right: compact real controls only */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div
            role="group"
            aria-label={tr('Wybierz język', 'Sprache wählen')}
            className="flex items-center bg-[#0E1B36] border border-white/[0.08] rounded-lg p-0.5"
          >
            <button
              type="button"
              onClick={() => setLanguage('pl')}
              aria-pressed={language === 'pl'}
              className={`px-2 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                language === 'pl'
                  ? 'bg-[#22D3EE]/20 text-[#22D3EE]'
                  : 'text-[#94A8CC] hover:text-white'
              }`}
            >
              PL
            </button>
            <button
              type="button"
              onClick={() => setLanguage('de')}
              aria-pressed={language === 'de'}
              className={`px-2 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                language === 'de'
                  ? 'bg-[#22D3EE]/20 text-[#22D3EE]'
                  : 'text-[#94A8CC] hover:text-white'
              }`}
            >
              DE
            </button>
          </div>

          <VoiceSearchControl />

          {onOpenReferral && (
            <button
              type="button"
              onClick={onOpenReferral}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#C7D4EE] bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] transition-colors cursor-pointer"
              title={tr('Program poleceń', 'Empfehlungsprogramm')}
            >
              <Gift size={14} className="text-[#22D3EE]" />
              <span>{tr('Poleć', 'Empfehlen')}</span>
              {refState.isVipUnlimited ? (
                <Crown size={11} className="text-amber-300" />
              ) : (
                <span className="font-mono text-[10px] text-[#39FF88]">
                  +{refState.premiumCredits}
                </span>
              )}
            </button>
          )}
        </div>
      </div>
    </header>
  );
};

export const Footer = ({
  onPrivacyClick,
  onTermsClick,
  onOpenReferral,
}: {
  onPrivacyClick: () => void;
  onTermsClick: () => void;
  onOpenReferral?: () => void;
}) => {
  const navigate = useNavigate();
  const { tr } = useLanguage();
  const [showHealthCheck, setShowHealthCheck] = useState(false);
  const [showSyncModal, setShowSyncModal] = useState(false);
  const [versionClicks, setVersionClicks] = useState(0);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('health') === '1' || params.get('admin') === '1' || params.get('diagnostics') === '1') {
        setShowHealthCheck(true);
        localStorage.setItem('sys_health_admin', 'true');
      } else if (localStorage.getItem('sys_health_admin') === 'true') {
        setShowHealthCheck(true);
      }
      if (params.get('mcp') === '1' || params.get('sync') === '1') {
        setShowSyncModal(true);
      }
    }
  }, []);

  const handleVersionClick = () => {
    const next = versionClicks + 1;
    if (next >= 3) {
      const newState = !showHealthCheck;
      setShowHealthCheck(newState);
      if (newState) {
        localStorage.setItem('sys_health_admin', 'true');
      } else {
        localStorage.removeItem('sys_health_admin');
      }
      setVersionClicks(0);
    } else {
      setVersionClicks(next);
    }
  };

  return (
    <footer className="w-full py-8 px-4 sm:px-6 lg:px-8 bg-[#050A18] border-t border-white/[0.08] text-[#94A8CC] text-xs mt-auto">
      <div className="max-w-7xl mx-auto flex flex-col gap-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs text-[#C7D4EE] font-semibold">
              © {new Date().getFullYear()} RaportFinansowy24.pl —{' '}
              <span className="font-normal text-[#94A8CC]">
                {tr(
                  'Informacyjna porównywarka produktów finansowych i rejestrów firm',
                  'Informations- und Vergleichsportal für Finanzprodukte und Firmendaten'
                )}
              </span>
            </p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#94A8CC]">
              <span>
                {tr('Wydawca:', 'Herausgeber:')}{' '}
                <strong className="text-[#C7D4EE]">{EDITORIAL_AUTHOR.name}</strong>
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
                onClick={handleVersionClick}
                className="text-[#6E84AE] hover:text-[#A8B8D8] font-mono text-[10px] cursor-pointer"
                title={tr('Wersja serwisu', 'Version')}
              >
                v1.1.0
              </button>
              {showHealthCheck && (
                <>
                  <button
                    type="button"
                    onClick={() => setShowHealthCheck((prev) => !prev)}
                    className="inline-flex items-center gap-1 text-[10px] text-amber-300 font-mono cursor-pointer"
                  >
                    <Activity size={10} />
                    <span>Diagnostics</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowSyncModal(true)}
                    className="inline-flex items-center gap-1 text-[10px] text-[#22D3EE] font-mono cursor-pointer"
                  >
                    <GitPullRequest size={10} />
                    <span>Sync</span>
                  </button>
                </>
              )}
            </div>
          </div>

          <nav
            aria-label={tr('Linki w stopce', 'Footer-Links')}
            className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px]"
          >
            <button
              type="button"
              onClick={() => navigate('/metodologia')}
              className="text-[#C7D4EE] hover:text-white transition-colors cursor-pointer"
            >
              {tr('Metodologia i afiliacja', 'Methodik & Offenlegung')}
            </button>
            <button
              type="button"
              onClick={() => navigate('/poradniki')}
              className="text-[#C7D4EE] hover:text-white transition-colors cursor-pointer"
            >
              {tr('Poradniki', 'Ratgeber')}
            </button>
            <button
              type="button"
              onClick={() => navigate('/o-nas')}
              className="text-[#C7D4EE] hover:text-white transition-colors cursor-pointer"
            >
              {tr('O nas', 'Über uns')}
            </button>
            {onOpenReferral && (
              <button
                type="button"
                onClick={onOpenReferral}
                className="text-[#C7D4EE] hover:text-white transition-colors cursor-pointer"
              >
                {tr('Polecenia', 'Empfehlen')}
              </button>
            )}
            <button
              type="button"
              onClick={onPrivacyClick}
              className="hover:text-white transition-colors cursor-pointer"
            >
              {tr('Polityka prywatności', 'Datenschutz')}
            </button>
            <button
              type="button"
              onClick={onTermsClick}
              className="hover:text-white transition-colors cursor-pointer"
            >
              {tr('Regulamin', 'AGB')}
            </button>
            <button
              type="button"
              onClick={resetAnalyticsConsent}
              className="inline-flex items-center gap-1 hover:text-white transition-colors cursor-pointer"
            >
              <SlidersHorizontal size={11} />
              <span>{tr('Ustawienia zgód', 'Datenschutz-Einstellungen')}</span>
            </button>
          </nav>
        </div>

        <p className="pt-4 border-t border-white/[0.06] text-[11px] text-[#6E84AE] leading-relaxed">
          {tr(
            'Informacje prezentowane w serwisie mają charakter edukacyjny i porównawczy, nie stanowią oferty w rozumieniu art. 66 Kodeksu Cywilnego ani porady finansowej. Serwis może otrzymywać wynagrodzenie afiliacyjne od partnerów — szczegóły w sekcji Metodologia.',
            'Alle Angaben dienen ausschließlich der unverbindlichen Information und stellen kein verbindliches Angebot dar. Das Portal kann Partnerprovisionen erhalten – Details unter Methodik.'
          )}
        </p>
      </div>

      <SystemHealthCheck
        isOpen={showHealthCheck}
        onClose={() => {
          setShowHealthCheck(false);
          localStorage.removeItem('sys_health_admin');
        }}
      />

      <AiSyncHubModal isOpen={showSyncModal} onClose={() => setShowSyncModal(false)} />
    </footer>
  );
};
