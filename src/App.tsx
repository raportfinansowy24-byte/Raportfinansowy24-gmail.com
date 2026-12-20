import React, { useState, useEffect, Suspense, lazy } from 'react';
import { BrowserRouter, useLocation } from 'react-router-dom';
import { Sidebar, Header, Footer } from './components/Layout';
import { PrivacyPolicy } from './components/PrivacyPolicy';
import { Terms } from './components/Terms';
import { Chatbot } from './components/Chatbot';
import { ReferralModal } from './components/ReferralModal';
import { ReferralBanner } from './components/ReferralBanner';
import { LiveMarketTicker } from './components/LiveMarketTicker';
import { OfferToastContainer } from './components/OfferToastContainer';
import { ConsentBanner } from './components/ConsentBanner';
import { ThemeProvider } from './context/ThemeContext';
import { ViewModeProvider } from './context/ViewModeContext';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import { motion, AnimatePresence } from 'motion/react';
import { syncClientSeoHead } from './seo/routeMeta';

const Home = lazy(() => import('./components/Home').then((m) => ({ default: m.Home })));
const CompanyAnalysis = lazy(() =>
  import('./components/CompanyAnalysis').then((m) => ({ default: m.CompanyAnalysis }))
);
const FinancialProtocolFunnel = lazy(() =>
  import('./components/FinancialProtocolFunnel').then((m) => ({
    default: m.FinancialProtocolFunnel,
  }))
);
const LoanCalculator = lazy(() =>
  import('./components/LoanCalculator').then((m) => ({ default: m.LoanCalculator }))
);
const MortgageSimulator = lazy(() =>
  import('./components/MortgageSimulator').then((m) => ({ default: m.MortgageSimulator }))
);
const SavingsGoal = lazy(() =>
  import('./components/SavingsGoal').then((m) => ({ default: m.SavingsGoal }))
);
const BankAccountsHub = lazy(() =>
  import('./components/BankAccountsHub').then((m) => ({ default: m.BankAccountsHub }))
);
const AboutUs = lazy(() => import('./components/AboutUs').then((m) => ({ default: m.AboutUs })));
const MethodologyPage = lazy(() =>
  import('./components/MethodologyPage').then((m) => ({ default: m.MethodologyPage }))
);
const GuidesHub = lazy(() =>
  import('./components/GuidesHub').then((m) => ({ default: m.GuidesHub }))
);

function AppContent() {
  const location = useLocation();
  const { language, tr } = useLanguage();

  useEffect(() => {
    syncClientSeoHead(location.pathname, language);
  }, [location.pathname, language]);

  const pathname = location.pathname;
  const isHomeActive = pathname === '/';
  const isCompanyActive =
    pathname === '/firma' ||
    pathname === '/spolka' ||
    pathname === '/krs' ||
    pathname === '/analiza-firmy';
  const isProtocolActive =
    pathname === '/protokol' ||
    pathname === '/funnel' ||
    pathname === '/lejek' ||
    pathname === '/audyt';
  const isLoanActive = pathname === '/loan';
  const isKontaActive =
    pathname === '/konta' ||
    pathname === '/oferty' ||
    pathname === '/banki' ||
    pathname === '/konta-bankowe';
  const isMortgageActive =
    pathname === '/mortgage' ||
    pathname === '/hipoteka' ||
    pathname === '/kredyt-hipoteczny';
  const isSavingsActive = pathname === '/savings';
  const isAboutActive =
    pathname === '/o-nas' || pathname === '/about' || pathname === '/about-us';
  const isMethodologyActive = pathname === '/metodologia';
  const isGuidesActive = pathname === '/poradniki' || pathname.startsWith('/poradniki/');

  return (
    <div className="relative z-10 w-full flex-1 flex flex-col mx-auto max-w-7xl px-3 sm:px-6 lg:px-8 py-4 sm:py-6 pb-16 sm:pb-10">
      <Suspense
        fallback={
          <div className="flex items-center justify-center h-64 text-[#A8B8D8] text-sm">
            {tr('Ładowanie modułu finansowego...', 'Finanzmodul wird geladen...')}
          </div>
        }
      >
        <div className="flex-1 w-full relative flex flex-col">
          <AnimatePresence mode="wait">
            {isHomeActive && (
              <motion.div
                key="home"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
                className="w-full flex flex-col"
              >
                <Home />
              </motion.div>
            )}
            {isCompanyActive && (
              <motion.div
                key="company"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
                className="w-full flex flex-col"
              >
                <CompanyAnalysis />
              </motion.div>
            )}
            {isProtocolActive && (
              <motion.div
                key="protokol"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
                className="w-full flex flex-col"
              >
                <FinancialProtocolFunnel />
              </motion.div>
            )}
            {isLoanActive && (
              <motion.div
                key="loan"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
                className="w-full flex flex-col"
              >
                <LoanCalculator />
              </motion.div>
            )}
            {isMortgageActive && (
              <motion.div
                key="mortgage"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
                className="w-full flex flex-col"
              >
                <MortgageSimulator />
              </motion.div>
            )}
            {isSavingsActive && (
              <motion.div
                key="savings"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
                className="w-full flex flex-col"
              >
                <SavingsGoal />
              </motion.div>
            )}
            {isKontaActive && (
              <motion.div
                key="konta"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
                className="w-full flex flex-col"
              >
                <BankAccountsHub />
              </motion.div>
            )}
            {isAboutActive && (
              <motion.div
                key="about"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
                className="w-full flex flex-col"
              >
                <AboutUs />
              </motion.div>
            )}
            {isMethodologyActive && (
              <motion.div
                key="metodologia"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
                className="w-full flex flex-col"
              >
                <MethodologyPage />
              </motion.div>
            )}
            {isGuidesActive && (
              <motion.div
                key={pathname}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
                className="w-full flex flex-col"
              >
                <GuidesHub />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </Suspense>
    </div>
  );
}

function AppLayout() {
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const [showReferral, setShowReferral] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleOpenReferral = () => setShowReferral(true);
    window.addEventListener('open_referral_modal', handleOpenReferral);
    return () => window.removeEventListener('open_referral_modal', handleOpenReferral);
  }, []);

  return (
    <div className="min-h-screen w-full bg-[#060D1F] text-[#F1F5FF] overflow-x-hidden">
      {/* Subtle navy atmosphere without crimson orbs */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_75%_45%_at_70%_0%,rgba(34,211,238,0.08),transparent_70%),radial-gradient(ellipse_55%_40%_at_15%_90%,rgba(57,255,136,0.045),transparent_70%)]"
      />

      <Sidebar
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onOpenReferral={() => setShowReferral(true)}
      />

      <div className="relative flex flex-col min-h-screen lg:pl-64">
        <ReferralBanner onOpenModal={() => setShowReferral(true)} />
        <Header
          onOpenReferral={() => setShowReferral(true)}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />
        <LiveMarketTicker />
        <main className="flex-1 flex flex-col">
          <AppContent />
        </main>
        <Footer
          onPrivacyClick={() => setShowPrivacy(true)}
          onTermsClick={() => setShowTerms(true)}
          onOpenReferral={() => setShowReferral(true)}
        />
      </div>

      {showPrivacy && <PrivacyPolicy onClose={() => setShowPrivacy(false)} />}
      {showTerms && <Terms onClose={() => setShowTerms(false)} />}
      <ReferralModal isOpen={showReferral} onClose={() => setShowReferral(false)} />
      <OfferToastContainer />
      <Chatbot />
      <ConsentBanner />
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <ThemeProvider>
        <ViewModeProvider>
          <BrowserRouter>
            <AppLayout />
          </BrowserRouter>
        </ViewModeProvider>
      </ThemeProvider>
    </LanguageProvider>
  );
}
