import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { 
  Calculator, Home, PiggyBank, ShieldAlert, Building2, CreditCard, 
  ArrowRight, Mail, Phone, Gift, Crown, Sparkles, Activity, GitPullRequest 
} from 'lucide-react';
import { referralService, ReferralState } from '../services/referral.service';
import { NotificationSystem } from './NotificationSystem';
import { VoiceSearchControl } from './VoiceSearchControl';
import { SystemHealthCheck } from './SystemHealthCheck';
import { AiSyncHubModal } from './AiSyncHubModal';
import { useLanguage } from '../context/LanguageContext';

export const Header = ({ onOpenReferral }: { onOpenReferral?: () => void }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { language, setLanguage, tr } = useLanguage();
  const [refState, setRefState] = useState<ReferralState>(referralService.getState());

  useEffect(() => {
    const unsub = referralService.subscribe(setRefState);
    return () => unsub();
  }, []);

  const isHomeActive = location.pathname === '/';
  const isKontaActive = location.pathname === '/konta' || location.pathname === '/banki' || location.pathname === '/konta-bankowe';
  const isProtocolActive = location.pathname === '/protokol' || location.pathname === '/lejek' || location.pathname === '/funnel' || location.pathname === '/audyt';
  const isLoanActive = location.pathname === '/loan';
  const isMortgageActive = location.pathname === '/mortgage';
  const isSavingsActive = location.pathname === '/savings';

  const navItems = [
    { label: tr('Kredyty', 'Kredite'), path: '/loan', active: isLoanActive, icon: Calculator },
    { label: tr('Konta Bankowe', 'Bankkonten'), path: '/konta', active: isKontaActive, icon: CreditCard },
    { label: tr('Hipoteka', 'Hypothek'), path: '/mortgage', active: isMortgageActive, icon: Home },
    { label: tr('Oszczędności', 'Sparen'), path: '/savings', active: isSavingsActive, icon: PiggyBank },
    { label: tr('Doradca AI', 'KI-Berater'), path: '/protokol', active: isProtocolActive, icon: ShieldAlert },
  ];

  return (
    <header className="sticky top-0 z-50 w-full transition-colors duration-300 border-b border-white/[0.08] bg-[#09090b]/90 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-2.5 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-1.5 sm:gap-4">
        {/* Brand Logo */}
        <div 
          onClick={() => navigate('/')}
          className="flex items-center gap-1.5 sm:gap-2 cursor-pointer group select-none shrink-0"
        >
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-gradient-to-br from-[#DC143C] to-[#8B0000] flex items-center justify-center font-black text-white text-xs sm:text-sm shadow-md shadow-[#DC143C]/20 group-hover:scale-105 transition-transform">
            24
          </div>
          <div className="flex flex-col">
            <span className="text-xs sm:text-base md:text-lg font-black text-white tracking-wider font-montserrat uppercase leading-none">
              RaportFinansowy<span className="text-[#DC143C]">24</span>
            </span>
            <span className="text-[8px] sm:text-[9px] text-zinc-400 font-medium tracking-widest uppercase">
              Fintech & AI
            </span>
          </div>
        </div>

        {/* Center Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-1 bg-white/[0.04] p-1 rounded-full border border-white/[0.08]">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold tracking-wide transition-all duration-200 cursor-pointer ${
                  item.active
                    ? 'bg-[#DC143C] text-white shadow-sm shadow-[#DC143C]/40'
                    : 'text-zinc-300 hover:text-white hover:bg-white/[0.06]'
                }`}
              >
                <Icon size={14} className={item.active ? 'text-white' : 'text-zinc-400'} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right CTA, Referral, Language, Voice Search & Notification */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          {/* Language Switcher PL / DE */}
          <div
            role="group"
            aria-label={tr('Wybierz język', 'Sprache wählen')}
            className="flex items-center bg-white/[0.04] border border-white/[0.08] rounded-full p-0.5"
          >
            <button
              type="button"
              onClick={() => setLanguage('pl')}
              title="Polski"
              aria-pressed={language === 'pl'}
              className={`px-2 py-1 rounded-full text-[10px] sm:text-[11px] font-black tracking-wide transition-all cursor-pointer ${
                language === 'pl'
                  ? 'bg-[#DC143C] text-white shadow-sm shadow-[#DC143C]/40'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              PL
            </button>
            <button
              type="button"
              onClick={() => setLanguage('de')}
              title="Deutsch"
              aria-pressed={language === 'de'}
              className={`px-2 py-1 rounded-full text-[10px] sm:text-[11px] font-black tracking-wide transition-all cursor-pointer ${
                language === 'de'
                  ? 'bg-[#DC143C] text-white shadow-sm shadow-[#DC143C]/40'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              DE
            </button>
          </div>

          {/* Voice Product Search (Web Speech API) */}
          <div className="flex items-center">
            <VoiceSearchControl />
          </div>

          {/* Notifications in header */}
          <div className="flex items-center">
            <NotificationSystem />
          </div>

          {/* Viral Referral Program Button */}
          <button
            onClick={onOpenReferral}
            className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-bold text-amber-300 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 transition-all cursor-pointer active:scale-95 shadow-sm"
            title={tr('Program Poleceń - Odbierz Raporty Premium', 'Empfehlungsprogramm – Premium-Berichte sichern')}
          >
            <Gift size={13} className="text-amber-400 animate-bounce" />
            <span className="hidden sm:inline">{tr('Poleć', 'Empfehlen')}</span>
            {refState.isVipUnlimited ? (
              <span className="px-1 py-0.2 text-[8px] sm:text-[9px] bg-gradient-to-r from-amber-400 to-amber-600 text-black font-black rounded uppercase flex items-center gap-0.5">
                <Crown size={8} /> VIP
              </span>
            ) : (
              <span className="px-1.5 py-0.2 text-[8px] sm:text-[9px] bg-[#DC143C] text-white font-black rounded-full shadow-sm">
                +{refState.premiumCredits}
              </span>
            )}
          </button>

          {/* Right Action Button */}
          <button
            onClick={() => navigate('/konta')}
            className="flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-bold text-white bg-gradient-to-r from-[#DC143C]/20 to-[#DC143C]/40 hover:from-[#DC143C]/30 hover:to-[#DC143C]/50 border border-[#DC143C]/40 transition-all cursor-pointer active:scale-95 shadow-sm"
          >
            <CreditCard size={13} className="text-[#DC143C]" />
            <span className="hidden sm:inline">{tr('Konta z premią', 'Konten mit Prämie')}</span>
            <span className="sm:hidden">{tr('Premie', 'Prämien')}</span>
            <ArrowRight size={11} className="text-zinc-300 hidden xs:inline" />
          </button>
        </div>
      </div>
    </header>
  );
};

export const Footer = ({ 
  onPrivacyClick, 
  onTermsClick,
  onOpenReferral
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
    <footer className="w-full py-8 px-4 sm:px-6 lg:px-8 bg-[#070709] border-t border-white/[0.08] text-zinc-400 text-xs mt-auto">
      <div className="max-w-7xl mx-auto flex flex-col gap-4">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row items-center gap-3 text-center sm:text-left">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span className="text-zinc-300 font-semibold text-[11px]">{tr('System online', 'System online')}</span>
            </div>
            <button
              onClick={() => setShowSyncModal(true)}
              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-white/5 hover:bg-white/10 text-zinc-300 hover:text-white border border-white/10 font-mono text-[10px] cursor-pointer transition-colors"
              title={tr('Konektor MCP i synchronizacja z Claude / Manus / GitHub', 'MCP-Connector und Synchronisierung mit Claude / Manus / GitHub')}
            >
              <GitPullRequest size={10} className="text-[#DC143C]" />
              <span>Multi-AI Bridge</span>
            </button>
            <span className="hidden sm:inline text-white/20">•</span>
            <p className="text-[11px] text-zinc-400">
              © {new Date().getFullYear()} RaportFinansowy24.pl – {tr('Niezależna analityka finansowa i algorytmy AI.', 'Unabhängige Finanzanalytik & KI-Algorithmen.')}{' '}
              <button 
                onClick={handleVersionClick}
                className="text-zinc-600 hover:text-zinc-400 font-mono text-[10px] cursor-pointer transition-colors focus:outline-none"
                title={tr('Wersja systemu', 'Systemversion')}
              >
                v1.0.1
              </button>
              {showHealthCheck && (
                <button
                  onClick={() => setShowHealthCheck(prev => !prev)}
                  className="ml-2 inline-flex items-center gap-1 text-[10px] text-amber-400/80 hover:text-amber-300 font-mono cursor-pointer"
                  title={tr('Panel diagnostyczny aktywny', 'Diagnosepanel aktiv')}
                >
                  <Activity size={10} className="animate-pulse" />
                  <span>Health</span>
                </button>
              )}
            </p>
          </div>

          {/* Contact info: Email */}
          <div className="flex items-center gap-4 text-[11px] flex-wrap justify-center">
            <a 
              href="mailto:raportfinansowy24@gmail.com" 
              className="flex items-center gap-1.5 text-zinc-300 hover:text-white transition-colors"
              title={tr('Napisz do redakcji', 'An die Redaktion schreiben')}
            >
              <Mail size={13} className="text-[#DC143C]" />
              <span>raportfinansowy24@gmail.com</span>
            </a>
          </div>

          <div className="flex items-center gap-4 text-[11px] flex-wrap justify-center">
            {onOpenReferral && (
              <>
                <button 
                  onClick={onOpenReferral} 
                  className="text-amber-300 hover:text-amber-200 transition-colors cursor-pointer font-bold flex items-center gap-1"
                >
                  <Gift size={12} className="text-amber-400" />
                  <span>{tr('Program Poleceń (Zyskaj Premium)', 'Empfehlungsprogramm (Premium sichern)')}</span>
                </button>
                <span className="text-white/20">|</span>
              </>
            )}
            <button 
              onClick={() => navigate('/o-nas')} 
              className="text-zinc-200 hover:text-white font-medium transition-colors underline cursor-pointer"
            >
              {tr('O nas & Misja', 'Über uns & Mission')}
            </button>
            <span className="text-white/20">|</span>
            <button 
              onClick={onPrivacyClick} 
              className="hover:text-white transition-colors underline cursor-pointer"
            >
              {tr('Polityka Prywatności', 'Datenschutz')}
            </button>
            <span className="text-white/20">|</span>
            <button 
              onClick={onTermsClick} 
              className="hover:text-white transition-colors underline cursor-pointer"
            >
              {tr('Regulamin', 'Nutzungsbedingungen')}
            </button>
          </div>
        </div>

        {/* Imprint Notice */}
        <div className="pt-3 border-t border-white/[0.05] flex flex-col sm:flex-row items-center justify-between text-[11px] text-zinc-400 gap-2 text-center sm:text-left">
          <p>
            <span className="text-zinc-300 font-semibold">{tr('Wydawca i operator:', 'Herausgeber & Betreiber:')}</span> {tr('Zespół RaportFinansowy24 | Niezależny Portal Finansowy', 'Team RaportFinansowy24 | Unabhängiges Finanzportal')}
            <button 
              onClick={() => navigate('/o-nas')} 
              className="text-[#DC143C] hover:underline cursor-pointer ml-1.5 font-medium"
            >
              {tr('(Więcej o portalu)', '(Mehr über das Portal)')}
            </button>
          </p>
          <p className="text-[10px] text-zinc-500">
            {tr('Wydawca portalu RaportFinansowy24.pl | Wszelkie prawa zastrzeżone', 'Herausgeber von RaportFinansowy24.pl | Alle Rechte vorbehalten')}
          </p>
        </div>
      </div>

      <SystemHealthCheck 
        isOpen={showHealthCheck} 
        onClose={() => {
          setShowHealthCheck(false);
          localStorage.removeItem('sys_health_admin');
        }} 
      />

      <AiSyncHubModal
        isOpen={showSyncModal}
        onClose={() => setShowSyncModal(false)}
      />
    </footer>
  );
};

