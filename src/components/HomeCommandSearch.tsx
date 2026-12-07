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
  Sparkles
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { fetchOffersFromApi, Offer } from '../services/apiClient';
import { cleanNip, validateNip, formatNip } from '../services/companyClient';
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
}

export const HomeCommandSearch: React.FC<HomeCommandSearchProps> = ({ query, onQueryChange }) => {
  const navigate = useNavigate();
  const { language, locale, tr } = useLanguage();

  const [isFocused, setIsFocused] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [matchedIntent, setMatchedIntent] = useState<VoiceSearchIntent | null>(null);
  const [matchedOffers, setMatchedOffers] = useState<Offer[]>([]);
  const [isLoadingOffers, setIsLoadingOffers] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const latestReqIdRef = useRef(0);

  const trimmed = query.trim();
  const digitsOnly = cleanNip(trimmed);
  const isNipPattern = /^[\d\s-]+$/.test(trimmed) && digitsOnly.length >= 6;
  const nipValidation = digitsOnly.length === 10 ? validateNip(digitsOnly) : null;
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

  // Debounced product intent + live offers lookup
  useEffect(() => {
    if (!trimmed || trimmed.length < 2 || isNipPattern) {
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

    const reqId = ++latestReqIdRef.current;
    const timer = setTimeout(async () => {
      setIsLoadingOffers(true);
      try {
        const payload: Record<string, unknown> = { goal: intent.goal };
        if (intent.businessType) payload.businessType = intent.businessType;
        if (intent.savingsType) payload.savingsType = intent.savingsType;

        const apiOffers = await fetchOffersFromApi(payload);
        if (latestReqIdRef.current !== reqId) return;
        const ranked = rankVoiceMatchedOffers<Offer>(Array.isArray(apiOffers) ? apiOffers : [], trimmed);
        setMatchedOffers(ranked.slice(0, 3));
      } catch {
        if (latestReqIdRef.current === reqId) {
          setMatchedOffers([]);
        }
      } finally {
        if (latestReqIdRef.current === reqId) {
          setIsLoadingOffers(false);
        }
      }
    }, 220);

    return () => clearTimeout(timer);
  }, [trimmed, language, isNipPattern]);

  const navigateToNip = useCallback(
    (clean: string) => {
      try {
        sessionStorage.setItem('pending_nip_search', clean);
      } catch {
        // ignore storage errors
      }
      setIsFocused(false);
      navigate(`/firma?nip=${clean}`);
    },
    [navigate]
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

    if (isValid10DigitNip) {
      navigateToNip(digitsOnly);
      return;
    }

    if (isNipPattern && digitsOnly.length === 10 && !isValid10DigitNip) {
      return;
    }

    if (matchedIntent) {
      setIsFocused(false);
      navigate(matchedIntent.route);
    }
  };

  const showDropdown = isFocused && (trimmed.length >= 2 || Boolean(voiceError));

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
        <Search
          size={17}
          className="shrink-0 text-[#ef4444]"
        />

        <input
          ref={inputRef}
          type="text"
          value={query}
          onFocus={() => setIsFocused(true)}
          onChange={(e) => {
            onQueryChange(e.target.value);
            if (voiceError) setVoiceError(null);
            if (!isFocused) setIsFocused(true);
          }}
          placeholder={tr(
            'Wpisz produkt (np. hipoteka, konto z premią) lub NIP firmy...',
            'Produkt eingeben (z. B. Hypothek, Konto) oder NIP...'
          )}
          aria-label={tr(
            'Wyszukaj produkt finansowy lub firmę po NIP',
            'Finanzprodukt oder Unternehmen per NIP suchen'
          )}
          className="flex-1 min-w-0 bg-transparent text-xs sm:text-sm text-white placeholder:text-zinc-500 focus:outline-none py-1.5"
        />

        {trimmed && (
          <button
            type="button"
            onClick={() => {
              onQueryChange('');
              setVoiceError(null);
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
        <div className="absolute left-0 right-0 top-full mt-2 rounded-2xl bg-[#121216] border border-white/[0.12] shadow-2xl overflow-hidden z-40 max-h-[360px] overflow-y-auto">
          {voiceError && (
            <div className="flex items-center gap-2 px-4 py-2.5 bg-amber-500/10 border-b border-amber-500/20 text-xs text-amber-200">
              <AlertCircle size={14} className="text-amber-400 shrink-0" />
              <span>{voiceError}</span>
            </div>
          )}

          {trimmed.length >= 2 && (
            <div className="p-3 space-y-2.5">
              {/* NIP Detection */}
              {isNipPattern ? (
                isValid10DigitNip ? (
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
                ) : digitsOnly.length === 10 && nipValidation && !nipValidation.isValid ? (
                  <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-200">
                    <AlertCircle size={15} className="text-[#DC143C] shrink-0" />
                    <span>{nipValidation.error || tr('Nieprawidłowy 10-cyfrowy NIP.', 'Ungültige 10-stellige NIP.')}</span>
                  </div>
                ) : (
                  <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.07] flex items-center justify-between gap-3">
                    <p className="text-xs text-zinc-300">
                      {tr(
                        `Wpisz pełny 10-cyfrowy numer NIP (${digitsOnly.length}/10), aby sprawdzić firmę.`,
                        `Geben Sie die vollständige 10-stellige NIP ein (${digitsOnly.length}/10).`
                      )}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setIsFocused(false);
                        navigate('/firma');
                      }}
                      className="shrink-0 text-xs font-bold text-[#DC143C] hover:text-white cursor-pointer"
                    >
                      {tr('Moduł B2B →', 'B2B-Modul →')}
                    </button>
                  </div>
                )
              ) : matchedIntent ? (
                <>
                  {/* Category / Route Match */}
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

                  {/* Live Matched Offers */}
                  {isLoadingOffers ? (
                    <div className="flex items-center justify-center gap-2 py-3 text-xs text-zinc-400">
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
                </>
              ) : (
                /* Empty / Fallback state */
                <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.07] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <p className="text-xs text-zinc-300">
                    {tr(
                      'Brak bezpośredniego dopasowania. Wybierz kategorię poniżej lub uruchom Doradcę AI.',
                      'Kein direkter Treffer. Wählen Sie unten eine Kategorie oder starten Sie den KI-Berater.'
                    )}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setIsFocused(false);
                      navigate('/protokol');
                    }}
                    className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-[#DC143C] text-white text-xs font-bold transition-colors cursor-pointer self-start sm:self-auto"
                  >
                    <span>{tr('Doradca AI', 'KI-Berater')}</span>
                    <ArrowRight size={12} />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
