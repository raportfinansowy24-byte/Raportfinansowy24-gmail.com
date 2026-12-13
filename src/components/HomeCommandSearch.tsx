import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Mic,
  MicOff,
  X,
  ArrowRight,
  Building2,
  ExternalLink,
  Loader2,
  AlertCircle,
  Sparkles,
  TrendingUp,
  TrendingDown,
  FileSpreadsheet
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { fetchOffersFromApi, Offer } from '../services/apiClient';
import {
  cleanNip,
  validateNip,
  formatNip,
  fetchCompanySuggestions,
  CompanySearchSuggestion
} from '../services/companyClient';
import {
  getSpeechRecognitionConstructor,
  SpeechRecognitionLike,
  parseVoiceFinancialQuery,
  rankVoiceMatchedOffers,
  VoiceSearchIntent
} from '../lib/voiceProductSearch';

interface HomeCommandSearchProps {
  query: string;
  onQueryChange: (value: string) => void;
  onCompanyMatchesChange?: (hasMatches: boolean) => void;
}

function formatCompactPln(value: number, language: 'pl' | 'de'): string {
  const abs = Math.abs(value);
  if (abs >= 1_000_000_000) {
    return `${(value / 1_000_000_000).toFixed(2).replace('.', language === 'pl' ? ',' : '.')} ${language === 'de' ? 'Mrd. PLN' : 'mld zł'}`;
  }
  if (abs >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1).replace('.', language === 'pl' ? ',' : '.')} ${language === 'de' ? 'Mio. PLN' : 'mln zł'}`;
  }
  return `${Math.round(value).toLocaleString(language === 'de' ? 'de-DE' : 'pl-PL')} ${language === 'de' ? 'PLN' : 'zł'}`;
}

export const HomeCommandSearch: React.FC<HomeCommandSearchProps> = ({
  query,
  onQueryChange,
  onCompanyMatchesChange
}) => {
  const navigate = useNavigate();
  const { language, locale, tr } = useLanguage();

  const [isFocused, setIsFocused] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [matchedIntent, setMatchedIntent] = useState<VoiceSearchIntent | null>(null);
  const [matchedOffers, setMatchedOffers] = useState<Offer[]>([]);
  const [isLoadingOffers, setIsLoadingOffers] = useState(false);

  const [companySuggestions, setCompanySuggestions] = useState<CompanySearchSuggestion[]>([]);
  const [isLoadingCompanies, setIsLoadingCompanies] = useState(false);
  const [activeCompanyIndex, setActiveCompanyIndex] = useState<number>(-1);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const latestOfferReqIdRef = useRef(0);
  const latestCompanyReqIdRef = useRef(0);

  const trimmed = query.trim();
  const digitsOnly = cleanNip(trimmed).replace(/\D/g, '');
  const isNumericOnlyPattern = /^[\d\s-]+$/.test(trimmed) && digitsOnly.length >= 2;
  const isExplicitKrsPattern = /^krs[\s:_-]*\d+/i.test(trimmed);
  const isNumericOrKrsInput = isNumericOnlyPattern || isExplicitKrsPattern;
  const isZeroPrefixed10Digits = digitsOnly.length === 10 && /^0{3,}/.test(digitsOnly);
  const nipValidation = digitsOnly.length === 10 && !isZeroPrefixed10Digits ? validateNip(digitsOnly) : null;
  const isValid10DigitNip = Boolean(nipValidation?.isValid);

  const stopRecognition = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onstart = null;
        recognitionRef.current.onend = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onresult = null;
        recognitionRef.current.abort();
      } catch {
        // ignore abort error
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
  }, []);

  useEffect(() => {
    return () => {
      stopRecognition();
    };
  }, [stopRecognition]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsFocused(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsFocused(false);
        setActiveCompanyIndex(-1);
        inputRef.current?.blur();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Debounced KRS financial analyses lookup (works on partial NIP, KRS, or company name)
  useEffect(() => {
    if (!trimmed || (trimmed.length < 2 && digitsOnly.length < 2)) {
      setCompanySuggestions([]);
      setIsLoadingCompanies(false);
      setActiveCompanyIndex(-1);
      onCompanyMatchesChange?.(false);
      return;
    }

    const reqId = ++latestCompanyReqIdRef.current;
    const controller = new AbortController();

    const timer = setTimeout(async () => {
      setIsLoadingCompanies(true);
      try {
        const results = await fetchCompanySuggestions(trimmed, controller.signal, 5);
        if (latestCompanyReqIdRef.current !== reqId) return;
        setCompanySuggestions(results);
        setActiveCompanyIndex(results.length > 0 && isNumericOrKrsInput ? 0 : -1);
        onCompanyMatchesChange?.(results.length > 0 || isNumericOrKrsInput);
      } catch (err: any) {
        if (err?.name !== 'AbortError' && latestCompanyReqIdRef.current === reqId) {
          setCompanySuggestions([]);
          setActiveCompanyIndex(-1);
          onCompanyMatchesChange?.(isNumericOrKrsInput);
        }
      } finally {
        if (latestCompanyReqIdRef.current === reqId) {
          setIsLoadingCompanies(false);
        }
      }
    }, 170);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [trimmed, digitsOnly.length, isNumericOrKrsInput, onCompanyMatchesChange]);

  // Debounced product intent + live offers lookup (skipped for pure numeric NIP/KRS inputs)
  useEffect(() => {
    if (!trimmed || trimmed.length < 2 || isNumericOrKrsInput) {
      setMatchedIntent(null);
      setMatchedOffers([]);
      setIsLoadingOffers(false);
      return;
    }

    const intent = parseVoiceFinancialQuery(trimmed, language);
    setMatchedIntent(intent);

    if (!intent) {
      setMatchedOffers([]);
      setIsLoadingOffers(false);
      return;
    }

    const reqId = ++latestOfferReqIdRef.current;
    const timer = setTimeout(async () => {
      setIsLoadingOffers(true);
      try {
        const payload: Record<string, unknown> = { goal: intent.goal };
        if (intent.businessType) payload.businessType = intent.businessType;
        if (intent.savingsType) payload.savingsType = intent.savingsType;

        const apiOffers = await fetchOffersFromApi(payload);
        if (latestOfferReqIdRef.current !== reqId) return;
        const ranked = rankVoiceMatchedOffers<Offer>(Array.isArray(apiOffers) ? apiOffers : [], trimmed);
        setMatchedOffers(ranked.slice(0, 3));
      } catch {
        if (latestOfferReqIdRef.current === reqId) {
          setMatchedOffers([]);
        }
      } finally {
        if (latestOfferReqIdRef.current === reqId) {
          setIsLoadingOffers(false);
        }
      }
    }, 220);

    return () => clearTimeout(timer);
  }, [trimmed, language, isNumericOrKrsInput]);

  const navigateToNip = useCallback(
    (clean: string) => {
      try {
        sessionStorage.setItem('pending_nip_search', clean);
        sessionStorage.removeItem('pending_krs_search');
      } catch {
        // ignore storage errors
      }
      setIsFocused(false);
      navigate(`/firma?nip=${clean}`);
    },
    [navigate]
  );

  const navigateToCompanySuggestion = useCallback(
    (suggestion: CompanySearchSuggestion) => {
      const clean = cleanNip(suggestion.nip);
      if (clean.length === 10 && validateNip(clean).isValid) {
        navigateToNip(clean);
        return;
      }

      const targetKrs = suggestion.krs || suggestion.name;
      try {
        sessionStorage.removeItem('pending_nip_search');
        sessionStorage.setItem('pending_krs_search', targetKrs);
      } catch {
        // ignore storage errors
      }
      setIsFocused(false);
      navigate(`/firma?krs=${encodeURIComponent(targetKrs)}`);
    },
    [navigate, navigateToNip]
  );

  const handleVoiceToggle = () => {
    if (isListening) {
      stopRecognition();
      return;
    }

    const RecognitionCtor = getSpeechRecognitionConstructor();
    if (!RecognitionCtor) {
      setVoiceError(
        tr(
          'Twoja przeglądarka nie obsługuje wyszukiwania głosowego. Wpisz zapytanie tekstowo.',
          'Ihr Browser unterstützt keine Sprachsuche. Bitte geben Sie Ihre Anfrage ein.'
        )
      );
      setIsFocused(true);
      inputRef.current?.focus();
      return;
    }

    stopRecognition();
    setVoiceError(null);
    setIsFocused(true);

    try {
      const recognition = new RecognitionCtor();
      recognition.lang = locale;
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 3;

      recognition.onstart = () => {
        setIsListening(true);
        setVoiceError(null);
      };

      recognition.onresult = (event) => {
        let liveText = '';
        let finalText = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          const text = result?.[0]?.transcript || '';
          if (result?.isFinal) {
            finalText += `${text} `;
          } else {
            liveText += text;
          }
        }
        const nextText = (finalText || liveText).trim();
        if (nextText) {
          onQueryChange(nextText);
        }
      };

      recognition.onerror = (event) => {
        setIsListening(false);
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setVoiceError(
            tr(
              'Brak zgody na mikrofon — wpisz frazę ręcznie w polu wyszukiwania.',
              'Mikrofonzugriff verweigert — geben Sie Ihre Suche manuell ein.'
            )
          );
        } else if (event.error === 'no-speech') {
          setVoiceError(
            tr(
              'Nie wykryto mowy. Kliknij mikrofon ponownie lub wpisz zapytanie.',
              'Keine Sprache erkannt. Tippen Sie erneut auf das Mikrofon oder geben Sie Text ein.'
            )
          );
        } else if (event.error !== 'aborted') {
          setVoiceError(
            tr(
              'Błąd rozpoznawania mowy. Skorzystaj z wyszukiwania tekstowego.',
              'Fehler bei der Spracherkennung. Nutzen Sie die Textsuche.'
            )
          );
        }
      };

      recognition.onend = () => {
        setIsListening(false);
        recognitionRef.current = null;
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setIsListening(false);
      setVoiceError(
        tr(
          'Nie można uruchomić mikrofonu. Wpisz frazę ręcznie.',
          'Mikrofon konnte nicht gestartet werden. Geben Sie den Suchbegriff ein.'
        )
      );
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsFocused(true);

    if (!trimmed) {
      inputRef.current?.focus();
      return;
    }

    if (activeCompanyIndex >= 0 && companySuggestions[activeCompanyIndex]) {
      navigateToCompanySuggestion(companySuggestions[activeCompanyIndex]);
      return;
    }

    if (isValid10DigitNip) {
      navigateToNip(digitsOnly);
      return;
    }

    if (companySuggestions.length > 0 && (isNumericOrKrsInput || !matchedIntent)) {
      navigateToCompanySuggestion(companySuggestions[0]);
      return;
    }

    if (isNumericOnlyPattern && digitsOnly.length === 10 && !isZeroPrefixed10Digits && !isValid10DigitNip) {
      return;
    }

    if (matchedIntent) {
      setIsFocused(false);
      navigate(matchedIntent.route);
    }
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showDropdown || companySuggestions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveCompanyIndex((prev) => (prev + 1 < companySuggestions.length ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveCompanyIndex((prev) => (prev > 0 ? prev - 1 : companySuggestions.length - 1));
    }
  };

  const showDropdown = isFocused && (trimmed.length >= 2 || digitsOnly.length >= 2 || Boolean(voiceError));
  const showKrsSection =
    isLoadingCompanies || companySuggestions.length > 0 || isNumericOrKrsInput;
  const showFallback =
    !isLoadingCompanies &&
    !isLoadingOffers &&
    companySuggestions.length === 0 &&
    !matchedIntent &&
    !isNumericOrKrsInput;

  const getSourceLabel = (source: CompanySearchSuggestion['source']) => {
    if (source === 'krs_live') return tr('KRS Live', 'KRS Live');
    if (source === 'mf_live') return tr('Biała Lista MF', 'MF-Whitelist');
    return tr('Baza KRS / RDF', 'KRS / RDF');
  };

  return (
    <div ref={containerRef} className="relative w-full z-30">
      <form
        onSubmit={handleSubmit}
        className={`flex items-center gap-1.5 sm:gap-2 p-1.5 pl-3.5 sm:pl-4 rounded-2xl bg-[linear-gradient(160deg,#121217_0%,#0a0a0e_65%,#08080b_100%)] border transition-all duration-200 ${
          isFocused || isListening
            ? 'border-[#DC143C] ring-1 ring-[#DC143C]/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_0_26px_-6px_rgba(220,20,60,0.5)]'
            : 'border-[#DC143C]/35 hover:border-[#DC143C]/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_6px_22px_-8px_rgba(220,20,60,0.28)]'
        }`}
      >
        <Search size={17} className="shrink-0 text-[#ef4444]" />

        <input
          ref={inputRef}
          type="text"
          value={query}
          onFocus={() => setIsFocused(true)}
          onKeyDown={handleInputKeyDown}
          onChange={(e) => {
            onQueryChange(e.target.value);
            if (voiceError) setVoiceError(null);
            if (!isFocused) setIsFocused(true);
          }}
          placeholder={tr(
            'Wpisz nazwę firmy, NIP, KRS lub produkt (np. CD Projekt, hipoteka)...',
            'Firmenname, NIP, KRS oder Produkt eingeben (z. B. CD Projekt, Hypothek)...'
          )}
          aria-label={tr(
            'Wyszukaj analizę firmy z bazy KRS po NIP/nazwie lub produkt finansowy',
            'KRS-Unternehmensanalyse per NIP/Name oder Finanzprodukt suchen'
          )}
          className="flex-1 min-w-0 bg-transparent text-xs sm:text-sm text-white placeholder:text-zinc-500 focus:outline-none py-1.5"
        />

        {trimmed && (
          <button
            type="button"
            onClick={() => {
              onQueryChange('');
              setVoiceError(null);
              setCompanySuggestions([]);
              setActiveCompanyIndex(-1);
              onCompanyMatchesChange?.(false);
              inputRef.current?.focus();
            }}
            aria-label={tr('Wyczyść wyszukiwanie', 'Suche löschen')}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer shrink-0"
          >
            <X size={15} />
          </button>
        )}

        <button
          type="button"
          onClick={handleVoiceToggle}
          aria-label={tr('Szukaj głosem', 'Sprachsuche')}
          aria-pressed={isListening}
          title={tr('Wyszukiwanie głosowe', 'Sprachsuche')}
          className={`p-2 rounded-xl transition-all cursor-pointer shrink-0 border ${
            isListening
              ? 'bg-[#DC143C] text-white border-[#ff4d6d]/60 animate-pulse shadow-[0_0_14px_rgba(220,20,60,0.6)]'
              : 'bg-[#DC143C]/10 hover:bg-[#DC143C]/20 text-[#ef4444] hover:text-white border-[#DC143C]/30'
          }`}
        >
          {isListening ? <MicOff size={16} /> : <Mic size={16} />}
        </button>

        <button
          type="submit"
          className="min-h-[38px] sm:min-h-[40px] px-3.5 sm:px-5 rounded-xl bg-[linear-gradient(160deg,#ef1f4a_0%,#c21035_55%,#850922_100%)] hover:brightness-110 text-white text-xs sm:text-sm font-bold transition-all cursor-pointer shrink-0 whitespace-nowrap border border-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.32),0_6px_16px_-4px_rgba(220,20,60,0.55)] active:scale-[0.98]"
        >
          {tr('Szukaj', 'Suchen')}
        </button>
      </form>

      {/* Dropdown results */}
      {showDropdown && (
        <div className="absolute left-0 right-0 top-full mt-2 rounded-2xl bg-[#121216] border border-white/[0.12] shadow-2xl overflow-hidden z-40 max-h-[420px] overflow-y-auto">
          {voiceError && (
            <div className="flex items-center gap-2 px-4 py-2.5 bg-amber-500/10 border-b border-amber-500/20 text-xs text-amber-200">
              <AlertCircle size={14} className="text-amber-400 shrink-0" />
              <span>{voiceError}</span>
            </div>
          )}

          {(trimmed.length >= 2 || digitsOnly.length >= 2) && (
            <div className="p-3 space-y-3">
              {/* KRS Company Financial Analyses Autocomplete & Filtering */}
              {showKrsSection && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between px-1">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                      <FileSpreadsheet size={13} className="text-[#ef4444]" />
                      <span>{tr('Analizy finansowe KRS', 'KRS-Finanzanalysen')}</span>
                      {companySuggestions.length > 0 && (
                        <span className="font-mono text-[#ff7a8f]">({companySuggestions.length})</span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setIsFocused(false);
                        navigate('/firma');
                      }}
                      className="text-[11px] font-bold text-[#ef4444] hover:text-white transition-colors cursor-pointer"
                    >
                      {tr('Moduł B2B →', 'B2B-Modul →')}
                    </button>
                  </div>

                  {isLoadingCompanies && companySuggestions.length === 0 && (
                    <div className="flex items-center gap-2 p-3 rounded-xl bg-white/[0.03] border border-white/[0.07] text-xs text-zinc-300">
                      <Loader2 size={14} className="animate-spin text-[#DC143C] shrink-0" />
                      <span>
                        {tr(
                          'Filtruję analizy finansowe w bazie KRS i rejestrach MF...',
                          'KRS-Finanzanalysen und MF-Register werden gefiltert...'
                        )}
                      </span>
                    </div>
                  )}

                  {companySuggestions.length > 0 && (
                    <div className="space-y-1.5">
                      {companySuggestions.map((item, idx) => {
                        const isActive = idx === activeCompanyIndex;
                        const isGrowthPositive = item.yoyRevenueGrowth >= 0;
                        const cleanItemNip = cleanNip(item.nip);

                        return (
                          <button
                            key={`${item.krs}-${item.nip}-${item.name}`}
                            type="button"
                            onMouseEnter={() => setActiveCompanyIndex(idx)}
                            onClick={() => navigateToCompanySuggestion(item)}
                            className={`w-full p-2.5 sm:p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-left transition-all cursor-pointer ${
                              isActive
                                ? 'bg-[#DC143C]/15 border-[#DC143C]/60 shadow-[0_0_16px_-6px_rgba(220,20,60,0.45)]'
                                : 'bg-white/[0.03] hover:bg-[#DC143C]/10 border-white/[0.08] hover:border-[#DC143C]/40'
                            }`}
                          >
                            <div className="flex items-start gap-2.5 min-w-0">
                              <div className="w-9 h-9 rounded-lg bg-[#DC143C]/15 border border-[#DC143C]/35 flex items-center justify-center text-[#ef4444] shrink-0 mt-0.5">
                                <Building2 size={17} />
                              </div>

                              <div className="min-w-0 space-y-1">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-xs sm:text-sm font-bold text-white truncate max-w-full">
                                    {item.name}
                                  </span>
                                  <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-white/[0.06] border border-white/10 text-zinc-300 shrink-0">
                                    {getSourceLabel(item.source)}
                                  </span>
                                </div>

                                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-zinc-400 font-mono">
                                  {cleanItemNip.length === 10 && (
                                    <span>
                                      NIP: <strong className="text-zinc-200">{formatNip(cleanItemNip)}</strong>
                                    </span>
                                  )}
                                  {item.krs && (
                                    <span>
                                      KRS: <strong className="text-zinc-200">{item.krs}</strong>
                                    </span>
                                  )}
                                  {item.city && <span className="font-sans text-zinc-400">{item.city}</span>}
                                  {item.latestReportPeriod && (
                                    <span className="font-sans text-zinc-500">
                                      {tr('RDF', 'RDF')} {item.latestReportPeriod}
                                    </span>
                                  )}
                                </div>

                                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px]">
                                  <span className="text-zinc-300">
                                    {tr('Przychody:', 'Umsatz:')}{' '}
                                    <strong className="text-white font-mono">
                                      {formatCompactPln(item.revenue, language)}
                                    </strong>
                                  </span>
                                  <span
                                    className={`inline-flex items-center gap-0.5 font-mono font-bold ${
                                      isGrowthPositive ? 'text-emerald-400' : 'text-rose-400'
                                    }`}
                                  >
                                    {isGrowthPositive ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
                                    <span>
                                      {isGrowthPositive ? '+' : ''}
                                      {item.yoyRevenueGrowth}% r/r
                                    </span>
                                  </span>
                                  <span className="text-zinc-400">
                                    {tr('Zysk netto:', 'Nettogewinn:')}{' '}
                                    <strong className="text-zinc-200 font-mono">
                                      {formatCompactPln(item.netProfit, language)}
                                    </strong>
                                  </span>
                                  <span className="text-zinc-400 font-mono">
                                    {tr('Marża', 'Marge')} {item.netMarginPercent}%
                                  </span>
                                </div>
                              </div>
                            </div>

                            <span className="shrink-0 self-start sm:self-center inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#DC143C] text-white text-xs font-bold whitespace-nowrap shadow-sm">
                              <span>{tr('Analiza KRS', 'KRS-Analyse')}</span>
                              <ArrowRight size={13} />
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Direct 10-digit NIP lookup / validation feedback */}
                  {isNumericOrKrsInput && (
                    <>
                      {isValid10DigitNip && companySuggestions.length === 0 && !isLoadingCompanies && (
                        <button
                          type="button"
                          onClick={() => navigateToNip(digitsOnly)}
                          className="w-full p-3 rounded-xl bg-[#DC143C]/12 hover:bg-[#DC143C]/20 border border-[#DC143C]/35 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-9 h-9 rounded-lg bg-[#DC143C]/20 border border-[#DC143C]/40 flex items-center justify-center text-[#DC143C] shrink-0">
                              <Building2 size={18} />
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs sm:text-sm font-bold text-white truncate">
                                {tr('Analiza firmy po NIP:', 'Firmenanalyse für NIP:')}{' '}
                                <span className="font-mono text-[#ff7a8f]">{formatNip(digitsOnly)}</span>
                              </p>
                              <p className="text-[11px] text-zinc-400 truncate">
                                {tr(
                                  'Sprawdź kondycję finansową, ryzyko KRS i dopasowane oferty B2B',
                                  'Prüfen Sie Bonität, Handelsregisterdaten und B2B-Finanzierungen'
                                )}
                              </p>
                            </div>
                          </div>
                          <span className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#DC143C] text-white text-xs font-bold">
                            <span>{tr('Sprawdź', 'Prüfen')}</span>
                            <ArrowRight size={13} />
                          </span>
                        </button>
                      )}

                      {digitsOnly.length === 10 &&
                        !isZeroPrefixed10Digits &&
                        nipValidation &&
                        !nipValidation.isValid &&
                        companySuggestions.length === 0 &&
                        !isLoadingCompanies && (
                          <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-200">
                            <AlertCircle size={15} className="text-[#DC143C] shrink-0" />
                            <span>
                              {nipValidation.error ||
                                tr('Nieprawidłowy 10-cyfrowy NIP.', 'Ungültige 10-stellige NIP.')}
                            </span>
                          </div>
                        )}

                      {digitsOnly.length < 10 && !isLoadingCompanies && (
                        <div className="px-3 py-2 rounded-xl bg-white/[0.02] border border-white/[0.06] flex items-center justify-between gap-2 text-[11px] text-zinc-400">
                          <span>
                            {companySuggestions.length > 0
                              ? tr(
                                  `Dopasowano z bazy KRS. Wpisz pełny 10-cyfrowy NIP (${digitsOnly.length}/10) lub KRS dowolnej innej spółki.`,
                                  `Aus KRS gefiltert. Vollständige 10-stellige NIP (${digitsOnly.length}/10) oder KRS für weitere Firmen eingeben.`
                                )
                              : tr(
                                  `Wpisz pełny 10-cyfrowy NIP (${digitsOnly.length}/10), 10-cyfrowy KRS lub nazwę spółki.`,
                                  `Vollständige 10-stellige NIP (${digitsOnly.length}/10), KRS oder Firmennamen eingeben.`
                                )}
                          </span>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}

              {/* Financial Product Intent + Matched Bank Offers */}
              {!isNumericOrKrsInput && matchedIntent && (
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsFocused(false);
                      navigate(matchedIntent.route);
                    }}
                    className="w-full p-3 rounded-xl bg-[#DC143C]/12 hover:bg-[#DC143C]/20 border border-[#DC143C]/35 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#ff7a8f]">
                        <Sparkles size={12} />
                        <span>
                          {language === 'de' ? matchedIntent.categoryLabelDe : matchedIntent.categoryLabelPl}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-300 mt-0.5 truncate">
                        {language === 'de' ? matchedIntent.descriptionDe : matchedIntent.descriptionPl}
                      </p>
                    </div>
                    <span className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#DC143C] text-white text-xs font-bold whitespace-nowrap">
                      <span>{tr('Otwórz', 'Öffnen')}</span>
                      <ArrowRight size={13} />
                    </span>
                  </button>

                  {isLoadingOffers ? (
                    <div className="flex items-center justify-center gap-2 py-2.5 text-xs text-zinc-400">
                      <Loader2 size={14} className="animate-spin text-[#DC143C]" />
                      <span>{tr('Szukam pasujących ofert banków...', 'Passende Bankangebote werden gesucht...')}</span>
                    </div>
                  ) : (
                    matchedOffers.length > 0 && (
                      <div className="space-y-1.5">
                        <p className="text-[11px] font-semibold text-zinc-400 px-1">
                          {tr('Dopasowane oferty:', 'Passende Angebote:')}
                        </p>
                        {matchedOffers.map((offer) => (
                          <div
                            key={offer.id}
                            className="p-2.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.07] flex items-center justify-between gap-2 transition-colors"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-white truncate">{offer.name}</p>
                              <p className="text-[11px] text-zinc-400 truncate">
                                {offer.comment || offer.features?.[0] || offer.category}
                              </p>
                            </div>
                            <a
                              href={`/api/go?offerId=${encodeURIComponent(offer.id)}&source=home-search`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-[#DC143C] text-white text-[11px] font-semibold transition-colors whitespace-nowrap"
                            >
                              <span>{tr('Sprawdź', 'Prüfen')}</span>
                              <ExternalLink size={11} />
                            </a>
                          </div>
                        ))}
                      </div>
                    )
                  )}
                </div>
              )}

              {/* Empty / Fallback state */}
              {showFallback && (
                <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.07] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <p className="text-xs text-zinc-300">
                    {tr(
                      'Brak dopasowania w bazie KRS lub produktach. Wpisz 10-cyfrowy NIP/KRS albo uruchom Doradcę AI.',
                      'Kein Treffer in KRS oder Produkten. Geben Sie eine 10-stellige NIP/KRS ein oder starten Sie den KI-Berater.'
                    )}
                  </p>
                  <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
                    <button
                      type="button"
                      onClick={() => {
                        setIsFocused(false);
                        navigate('/firma');
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-[#DC143C] text-white text-xs font-bold transition-colors cursor-pointer"
                    >
                      <span>{tr('Baza KRS', 'KRS-Suche')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsFocused(false);
                        navigate('/protokol');
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-[#DC143C] text-white text-xs font-bold transition-colors cursor-pointer"
                    >
                      <span>{tr('Doradca AI', 'KI-Berater')}</span>
                      <ArrowRight size={12} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
