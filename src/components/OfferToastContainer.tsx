import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, BellOff, ExternalLink, Sparkles, TrendingUp, Trophy, X } from 'lucide-react';
import {
  evaluateCatalogAndPreferenceUpdates,
  OfferToastCategory,
  OfferToastItem,
  emitOfferToast,
  setOfferToastsMuted,
  subscribeOfferToasts,
  subscribePreferencesUpdated,
} from '../lib/offerToastBus';
import { getIsSupabaseAvailable, setSupabaseUnreachable, supabase } from '../lib/supabase';
import { useLanguage } from '../context/LanguageContext';

const MAX_VISIBLE_TOASTS = 3;
const POLL_INTERVAL_MS = 15 * 60 * 1000;

function getCategoryStyles(category: OfferToastCategory) {
  switch (category) {
    case 'new_account':
      return {
        border: 'border-emerald-500/40',
        glow: 'shadow-[0_14px_40px_rgba(16,185,129,0.18)]',
        iconBg: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
        badgeBg: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
        bar: 'bg-emerald-400',
        Icon: Trophy,
      };
    case 'ranking_change':
      return {
        border: 'border-amber-500/40',
        glow: 'shadow-[0_14px_40px_rgba(245,158,11,0.16)]',
        iconBg: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
        badgeBg: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
        bar: 'bg-amber-400',
        Icon: TrendingUp,
      };
    case 'preference_match':
    default:
      return {
        border: 'border-[#DC143C]/45',
        glow: 'shadow-[0_14px_40px_rgba(220,20,60,0.22)]',
        iconBg: 'bg-[#DC143C]/15 text-[#DC143C] border-[#DC143C]/30',
        badgeBg: 'bg-[#DC143C]/15 text-rose-300 border-[#DC143C]/30',
        bar: 'bg-[#DC143C]',
        Icon: Sparkles,
      };
  }
}

function ToastCard({
  toast,
  onDismiss,
  onNavigate,
  onMuteAll,
}: {
  toast: OfferToastItem;
  onDismiss: (id: string) => void;
  onNavigate: (route: string, id: string) => void;
  onMuteAll: () => void;
}) {
  const { tr } = useLanguage();
  const [isPaused, setIsPaused] = useState(false);
  const styles = getCategoryStyles(toast.category);
  const CategoryIcon = styles.Icon;

  useEffect(() => {
    if (isPaused) return;
    const timer = window.setTimeout(() => {
      onDismiss(toast.id);
    }, toast.durationMs);
    return () => window.clearTimeout(timer);
  }, [toast.id, toast.durationMs, isPaused, onDismiss]);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: 40, scale: 0.96 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: 40, scale: 0.94 }}
      transition={{ type: 'spring', stiffness: 360, damping: 28 }}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      role="status"
      aria-live="polite"
      className={`pointer-events-auto relative overflow-hidden rounded-2xl bg-[#121216]/95 backdrop-blur-xl border ${styles.border} ${styles.glow} p-3.5 sm:p-4 text-left`}
    >
      <div className="flex items-start gap-3">
        <div
          className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 ${styles.iconBg}`}
        >
          <CategoryIcon size={17} />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              {toast.badge && (
                <span
                  className={`inline-block text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border mb-1 ${styles.badgeBg}`}
                >
                  {toast.badge}
                </span>
              )}
              <h4 className="text-xs sm:text-sm font-bold text-white leading-snug">
                {toast.title}
              </h4>
            </div>

            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label={tr('Zamknij powiadomienie', 'Benachrichtigung schließen')}
              className="text-zinc-400 hover:text-white p-1 -mr-1 -mt-1 rounded-lg hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            >
              <X size={14} />
            </button>
          </div>

          <p className="text-[11px] sm:text-xs text-zinc-300 leading-relaxed mt-1">
            {toast.message}
          </p>

          <div className="flex flex-wrap items-center gap-2 mt-3">
            {toast.route && (
              <button
                type="button"
                onClick={() => onNavigate(toast.route!, toast.id)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#DC143C] hover:bg-[#b01030] text-white text-[11px] font-bold transition-colors cursor-pointer"
              >
                <span>{toast.routeLabel || tr('Zobacz oferty', 'Angebote ansehen')}</span>
                <ArrowRight size={12} />
              </button>
            )}

            {toast.offerId && (
              <a
                href={`/api/go?offerId=${encodeURIComponent(toast.offerId)}&source=toast`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-zinc-100 text-[11px] font-semibold border border-white/10 transition-colors"
              >
                <span>{tr('Szczegóły oferty', 'Angebotsdetails')}</span>
                <ExternalLink size={11} />
              </a>
            )}

            <button
              type="button"
              onClick={onMuteAll}
              title={tr('Wycisz powiadomienia o ofertach', 'Angebotsbenachrichtigungen stummschalten')}
              className="ml-auto inline-flex items-center gap-1 text-[10px] text-zinc-500 hover:text-zinc-300 transition-colors cursor-pointer"
            >
              <BellOff size={11} />
              <span>{tr('Wycisz', 'Stumm')}</span>
            </button>
          </div>
        </div>
      </div>

      {!isPaused && (
        <motion.div
          initial={{ scaleX: 1 }}
          animate={{ scaleX: 0 }}
          transition={{ duration: toast.durationMs / 1000, ease: 'linear' }}
          style={{ transformOrigin: 'left' }}
          className={`absolute bottom-0 left-0 right-0 h-0.5 opacity-80 ${styles.bar}`}
        />
      )}
    </motion.div>
  );
}

export function OfferToastContainer() {
  const navigate = useNavigate();
  const { tr, language } = useLanguage();
  const [toasts, setToasts] = useState<OfferToastItem[]>([]);
  const seenIdsRef = useRef<Set<string>>(new Set());

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  };

  const handleNavigate = (route: string, id: string) => {
    dismissToast(id);
    navigate(route);
  };

  const handleMuteAll = () => {
    setOfferToastsMuted(true);
    setToasts([]);
  };

  useEffect(() => {
    const unsubscribeToast = subscribeOfferToasts((incoming) => {
      if (seenIdsRef.current.has(incoming.id)) return;
      seenIdsRef.current.add(incoming.id);
      setToasts((prev) => [incoming, ...prev].slice(0, MAX_VISIBLE_TOASTS));
    });

    let prefTimer: number | undefined;
    const unsubscribePrefs = subscribePreferencesUpdated(() => {
      if (prefTimer) window.clearTimeout(prefTimer);
      prefTimer = window.setTimeout(() => {
        void evaluateCatalogAndPreferenceUpdates();
      }, 1500);
    });

    const initialTimer = window.setTimeout(() => {
      void evaluateCatalogAndPreferenceUpdates();
    }, 900);

    const intervalTimer = window.setInterval(() => {
      void evaluateCatalogAndPreferenceUpdates();
    }, POLL_INTERVAL_MS);

    const handleStorage = (event: StorageEvent) => {
      if (
        event.key === 'quizData' ||
        event.key === 'rf24_loan_calc_state' ||
        event.key === 'rf24_mortgage_state' ||
        event.key === 'rf24_savings_state' ||
        event.key === 'rf24_konta_state'
      ) {
        void evaluateCatalogAndPreferenceUpdates();
      }
    };
    window.addEventListener('storage', handleStorage);

    let channel: ReturnType<typeof supabase.channel> | null = null;
    if (getIsSupabaseAvailable()) {
      try {
        channel = supabase
          .channel('public:offer-toasts')
          .on(
            'postgres_changes',
            { event: 'INSERT', schema: 'public', table: 'notifications' },
            (payload) => {
              const row = payload.new as { id?: string; title?: string; message?: string };
              if (row?.title && row?.message) {
                emitOfferToast({
                  id: row.id ? `sb-${row.id}` : undefined,
                  category: 'ranking_change',
                  title: row.title,
                  message: row.message,
                  badge: language === 'de' ? 'Aktualisierung' : 'Aktualizacja',
                  route: '/konta',
                  routeLabel: language === 'de' ? 'Angebote ansehen' : 'Zobacz oferty',
                });
              }
            }
          )
          .subscribe();
      } catch {
        setSupabaseUnreachable();
      }
    }

    return () => {
      unsubscribeToast();
      unsubscribePrefs();
      window.clearTimeout(initialTimer);
      if (prefTimer) window.clearTimeout(prefTimer);
      window.clearInterval(intervalTimer);
      window.removeEventListener('storage', handleStorage);
      if (channel) {
        void supabase.removeChannel(channel);
      }
    };
  }, []);

  if (toasts.length === 0) return null;

  return (
    <div
      aria-label={tr('Powiadomienia o ofertach i rankingach', 'Angebots- und Ranking-Benachrichtigungen')}
      className="fixed top-20 right-3 sm:right-6 z-40 w-[calc(100vw-1.5rem)] max-w-sm flex flex-col gap-2.5 pointer-events-none"
    >
      <AnimatePresence mode="popLayout">
        {toasts.map((toast) => (
          <ToastCard
            key={toast.id}
            toast={toast}
            onDismiss={dismissToast}
            onNavigate={handleNavigate}
            onMuteAll={handleMuteAll}
          />
        ))}
      </AnimatePresence>
    </div>
  );
}
