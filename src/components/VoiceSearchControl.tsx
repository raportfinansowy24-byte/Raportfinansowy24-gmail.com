import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Mic,
  MicOff,
  Search,
  X,
  ArrowRight,
  ExternalLink,
  Sparkles,
  Volume2,
  AlertCircle,
  Loader2
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { fetchOffersFromApi, Offer } from '../services/apiClient';
import {
  getSpeechRecognitionConstructor,
  SpeechRecognitionLike,
  parseVoiceFinancialQuery,
  rankVoiceMatchedOffers,
  getVoiceSampleQueries,
  VoiceSearchIntent
} from '../lib/voiceProductSearch';

export const VoiceSearchControl: React.FC = () => {
  const navigate = useNavigate();
  const { language, locale, tr } = useLanguage();

  const [isOpen, setIsOpen] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [manualQuery, setManualQuery] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [matchedIntent, setMatchedIntent] = useState<VoiceSearchIntent | null>(null);
  const [matchedOffers, setMatchedOffers] = useState<Offer[]>([]);
  const [isLoadingOffers, setIsLoadingOffers] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const latestReqIdRef = useRef(0);

  const speechSupported = getSpeechRecognitionConstructor() !== null;

  const stopRecognition = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onstart = null;
        recognitionRef.current.onend = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onresult = null;
        recognitionRef.current.abort();
      } catch {
        // ignore abort errors
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
    setInterimTranscript('');
  }, []);

  useEffect(() => {
    return () => {
      stopRecognition();
    };
  }, [stopRecognition]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        stopRecognition();
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, stopRecognition]);

  const executeFinancialQuery = useCallback(
    async (rawQuery: string, autoNavigate: boolean) => {
      const cleaned = rawQuery.trim();
      if (!cleaned) return;

      setHasSearched(true);
      setErrorMessage(null);

      const intent = parseVoiceFinancialQuery(cleaned, language);
      setMatchedIntent(intent);

      if (!intent) {
        setMatchedOffers([]);
        setIsLoadingOffers(false);
        return;
      }

      if (autoNavigate) {
        navigate(intent.route);
      }

      const reqId = ++latestReqIdRef.current;
      setIsLoadingOffers(true);

      try {
        const payload: Record<string, unknown> = { goal: intent.goal };
        if (intent.businessType) payload.businessType = intent.businessType;
        if (intent.savingsType) payload.savingsType = intent.savingsType;

        const apiOffers = await fetchOffersFromApi(payload);
        if (latestReqIdRef.current !== reqId) return;

        const ranked = rankVoiceMatchedOffers<Offer>(
          Array.isArray(apiOffers) ? apiOffers : [],
          cleaned
        );
        setMatchedOffers(ranked.slice(0, 4));
      } catch {
        if (latestReqIdRef.current === reqId) {
          setMatchedOffers([]);
        }
      } finally {
        if (latestReqIdRef.current === reqId) {
          setIsLoadingOffers(false);
        }
      }
    },
    [language, navigate]
  );

  const startListening = useCallback(() => {
    const RecognitionCtor = getSpeechRecognitionConstructor();
    if (!RecognitionCtor) {
      setErrorMessage(
        tr(
          'Twoja przeglądarka nie obsługuje Web Speech API. Wpisz zapytanie poniżej lub wybierz przykład.',
          'Ihr Browser unterstützt die Web Speech API nicht. Geben Sie Ihre Anfrage unten ein oder wählen Sie ein Beispiel.'
        )
      );
      setTimeout(() => inputRef.current?.focus(), 50);
      return;
    }

    stopRecognition();
    setErrorMessage(null);
    setInterimTranscript('');

    try {
      const recognition = new RecognitionCtor();
      recognition.lang = locale;
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 3;

      let finalCaptured = '';

      recognition.onstart = () => {
        setIsListening(true);
        setErrorMessage(null);
      };

      recognition.onresult = (event) => {
        let interim = '';
        let finalText = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          const text = result?.[0]?.transcript || '';
          if (result?.isFinal) {
            finalText += `${text} `;
          } else {
            interim += text;
          }
        }

        if (interim) {
          setInterimTranscript(interim.trim());
          setManualQuery(interim.trim());
        }

        if (finalText.trim()) {
          finalCaptured = finalText.trim();
          setTranscript(finalCaptured);
          setManualQuery(finalCaptured);
          setInterimTranscript('');
          void executeFinancialQuery(finalCaptured, true);
        }
      };

      recognition.onerror = (event) => {
        setIsListening(false);
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setErrorMessage(
            tr(
              'Brak dostępu do mikrofonu. Zezwól przeglądarce na użycie mikrofonu lub wpisz frazę ręcznie.',
              'Mikrofonzugriff verweigert. Bitte erlauben Sie den Zugriff oder geben Sie Ihre Suche manuell ein.'
            )
          );
        } else if (event.error === 'no-speech') {
          setErrorMessage(
            tr(
              'Nie wykryto mowy. Kliknij mikrofon ponownie i powiedz np. „pokaż kredyty hipoteczne”.',
              'Keine Sprache erkannt. Tippen Sie erneut auf das Mikrofon und sagen Sie z. B. „Zeige Hypothekenkredite“.'
            )
          );
        } else if (event.error === 'audio-capture') {
          setErrorMessage(
            tr(
              'Nie znaleziono mikrofonu. Sprawdź podłączenie urządzenia audio lub użyj pola tekstowego.',
              'Kein Mikrofon gefunden. Prüfen Sie Ihr Audiogerät oder nutzen Sie das Textfeld.'
            )
          );
        } else if (event.error !== 'aborted') {
          setErrorMessage(
            tr(
              'Wystąpił błąd rozpoznawania mowy. Spróbuj ponownie lub wpisz zapytanie poniżej.',
              'Fehler bei der Spracherkennung. Bitte erneut versuchen oder Anfrage unten eingeben.'
            )
          );
        }
      };

      recognition.onend = () => {
        setIsListening(false);
        recognitionRef.current = null;
        if (finalCaptured) {
          setInterimTranscript('');
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setIsListening(false);
      setErrorMessage(
        tr(
          'Nie udało się uruchomić mikrofonu. Wpisz nazwę produktu finansowego poniżej.',
          'Mikrofon konnte nicht gestartet werden. Geben Sie das Finanzprodukt unten ein.'
        )
      );
    }
  }, [executeFinancialQuery, locale, stopRecognition, tr]);

  const handleToggleButton = () => {
    if (!isOpen) {
      setIsOpen(true);
      if (speechSupported) {
        startListening();
      } else {
        setErrorMessage(
          tr(
            'Przeglądarka nie obsługuje Web Speech API — możesz wyszukać produkt tekstowo poniżej.',
            'Ihr Browser unterstützt keine Web Speech API — suchen Sie unten per Texteingabe.'
          )
        );
        setTimeout(() => inputRef.current?.focus(), 60);
      }
    } else if (isListening) {
      stopRecognition();
    } else {
      setIsOpen(false);
    }
  };

  const handleClose = () => {
    stopRecognition();
    setIsOpen(false);
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = manualQuery.trim();
    if (!cleaned) return;
    stopRecognition();
    setTranscript(cleaned);
    void executeFinancialQuery(cleaned, true);
  };

  const handleSampleClick = (sample: string) => {
    stopRecognition();
    setTranscript(sample);
    setManualQuery(sample);
    void executeFinancialQuery(sample, true);
  };

  const handleNavigateIntent = () => {
    if (!matchedIntent) return;
    stopRecognition();
    navigate(matchedIntent.route);
    setIsOpen(false);
  };

  const samples = getVoiceSampleQueries(language);
  const liveDisplayText = interimTranscript || transcript;

  return (
    <div className="relative z-50">
      <button
        type="button"
        onClick={handleToggleButton}
        aria-label={tr('Wyszukiwanie głosowe produktów finansowych', 'Sprachsuche für Finanzprodukte')}
        aria-expanded={isOpen}
        aria-pressed={isListening}
        title={tr('Szukaj głosowo (np. „pokaż kredyty hipoteczne”)', 'Sprachsuche (z. B. „Zeige Hypothekenkredite“)')}
        className={`relative flex items-center justify-center p-2 rounded-full text-xs font-semibold transition-all cursor-pointer border whitespace-nowrap ${
          isListening
            ? 'bg-[#DC143C] text-white border-[#DC143C] shadow-md shadow-[#DC143C]/40'
            : isOpen
            ? 'bg-white/10 text-white border-white/20'
            : 'text-zinc-300 hover:text-white bg-white/[0.04] hover:bg-white/[0.09] border-white/[0.08]'
        }`}
      >
        <Mic size={17} className={isListening ? 'animate-pulse text-white' : 'text-zinc-300'} />
        {isListening && (
          <span
            aria-hidden="true"
            className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border border-[#09090b] animate-ping"
          />
        )}
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[1px]" onClick={handleClose} />

          <div
            role="dialog"
            aria-label={tr('Wyszukiwarka głosowa produktów finansowych', 'Sprachsuche für Finanzprodukte')}
            className="fixed inset-x-3 top-16 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2.5 sm:w-[440px] max-h-[82vh] bg-[#111115] border border-white/10 rounded-2xl shadow-2xl z-50 flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between bg-white/[0.03]">
              <div className="flex items-center gap-2">
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center border ${
                    isListening
                      ? 'bg-[#DC143C]/20 border-[#DC143C]/50 text-[#DC143C]'
                      : 'bg-white/[0.05] border-white/10 text-zinc-300'
                  }`}
                >
                  {isListening ? <Volume2 size={16} className="animate-pulse" /> : <Mic size={16} />}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white leading-tight">
                    {tr('Głosowa wyszukiwarka ofert', 'Sprachsuche für Finanzprodukte')}
                  </h3>
                  <p className="text-[11px] text-zinc-400">
                    {isListening
                      ? tr('Słucham — mów teraz...', 'Ich höre zu — sprechen Sie jetzt...')
                      : tr(`Język rozpoznawania: ${locale}`, `Spracherkennung: ${locale}`)}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleClose}
                aria-label={tr('Zamknij wyszukiwarkę głosową', 'Sprachsuche schließen')}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Body */}
            <div className="p-4 space-y-3.5 overflow-y-auto">
              {/* Mic Action + Live Transcript */}
              <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.08] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={isListening ? stopRecognition : startListening}
                    disabled={!speechSupported && !isListening}
                    className={`flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                      isListening
                        ? 'bg-zinc-800 hover:bg-zinc-700 text-white border border-white/15'
                        : 'bg-[#DC143C] hover:bg-[#b81032] text-white shadow-sm shadow-[#DC143C]/30'
                    }`}
                  >
                    {isListening ? (
                      <>
                        <MicOff size={14} />
                        <span>{tr('Zatrzymaj mikrofon', 'Mikrofon stoppen')}</span>
                      </>
                    ) : (
                      <>
                        <Mic size={14} />
                        <span>{tr('Mów teraz', 'Jetzt sprechen')}</span>
                      </>
                    )}
                  </button>

                  {isListening && (
                    <div className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#DC143C]/15 border border-[#DC143C]/30 text-[#ff6b81] text-[11px] font-semibold">
                      <span className="w-1.5 h-3 bg-[#DC143C] rounded-full animate-pulse" />
                      <span className="w-1.5 h-4 bg-[#DC143C] rounded-full animate-pulse [animation-delay:150ms]" />
                      <span className="w-1.5 h-2.5 bg-[#DC143C] rounded-full animate-pulse [animation-delay:300ms]" />
                      <span className="ml-1">{tr('Nagrywanie', 'Aufnahme')}</span>
                    </div>
                  )}
                </div>

                {liveDisplayText ? (
                  <div className="px-3 py-2 rounded-lg bg-black/40 border border-white/[0.06] text-xs text-zinc-200">
                    <span className="text-zinc-400 mr-1.5">{tr('Rozpoznano:', 'Erkannt:')}</span>
                    <span className="font-semibold text-white">„{liveDisplayText}”</span>
                  </div>
                ) : (
                  <p className="text-[11px] text-zinc-400">
                    {tr(
                      'Powiedz np. „pokaż kredyty hipoteczne”, „konta z premią” lub „lokaty”.',
                      'Sagen Sie z. B. „Zeige Hypothekenkredite“, „Girokonto mit Prämie“ oder „Sparen“.'
                    )}
                  </p>
                )}
              </div>

              {/* Error banner */}
              {errorMessage && (
                <div className="flex items-start gap-2 p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs">
                  <AlertCircle size={15} className="shrink-0 mt-0.5 text-amber-400" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Manual text fallback */}
              <form onSubmit={handleManualSubmit} className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
                  <input
                    ref={inputRef}
                    type="text"
                    value={manualQuery}
                    onChange={(e) => setManualQuery(e.target.value)}
                    placeholder={tr('Lub wpisz frazę, np. kredyt hipoteczny...', 'Oder Text eingeben, z. B. Hypothekenkredit...')}
                    className="w-full pl-8 pr-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#DC143C]/60"
                  />
                </div>
                <button
                  type="submit"
                  className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-xs font-bold text-white transition-colors cursor-pointer shrink-0"
                >
                  {tr('Szukaj', 'Suchen')}
                </button>
              </form>

              {/* Quick Voice Commands */}
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold text-zinc-400">
                  {tr('Przykładowe polecenia głosowe:', 'Beispiel-Sprachbefehle:')}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {samples.map((sample) => (
                    <button
                      key={sample}
                      type="button"
                      onClick={() => handleSampleClick(sample)}
                      className="px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-[#DC143C]/20 border border-white/[0.08] hover:border-[#DC143C]/40 text-[11px] text-zinc-300 hover:text-white transition-colors cursor-pointer"
                    >
                      „{sample}”
                    </button>
                  ))}
                </div>
              </div>

              {/* Search Results */}
              {hasSearched && (
                <div className="pt-2 border-t border-white/10 space-y-2.5">
                  {matchedIntent ? (
                    <>
                      <div className="p-3 rounded-xl bg-[#DC143C]/10 border border-[#DC143C]/30 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#ff768a]">
                            <Sparkles size={12} />
                            <span>{language === 'de' ? matchedIntent.categoryLabelDe : matchedIntent.categoryLabelPl}</span>
                          </div>
                          <p className="text-[11px] text-zinc-300 mt-0.5 line-clamp-2">
                            {language === 'de' ? matchedIntent.descriptionDe : matchedIntent.descriptionPl}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={handleNavigateIntent}
                          className="shrink-0 flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#DC143C] hover:bg-[#b81032] text-white text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <span>{tr('Otwórz', 'Öffnen')}</span>
                          <ArrowRight size={12} />
                        </button>
                      </div>

                      {isLoadingOffers ? (
                        <div className="flex items-center justify-center gap-2 py-4 text-xs text-zinc-400">
                          <Loader2 size={14} className="animate-spin text-[#DC143C]" />
                          <span>{tr('Dopasowuję aktualne oferty banków...', 'Passende Bankangebote werden geladen...')}</span>
                        </div>
                      ) : matchedOffers.length > 0 ? (
                        <div className="space-y-1.5">
                          <p className="text-[11px] font-semibold text-zinc-400">
                            {tr('Dopasowane produkty finansowe:', 'Passende Finanzprodukte:')}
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
                                href={`/api/go?offerId=${encodeURIComponent(offer.id)}&source=voice`}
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
                      ) : (
                        <p className="text-[11px] text-zinc-400 py-1">
                          {tr(
                            'Przekierowano do dedykowanego kalkulatora powyżej — skorzystaj z sekcji głównej.',
                            'Zum passenden Rechner oben weitergeleitet — nutzen Sie den Hauptbereich.'
                          )}
                        </p>
                      )}
                    </>
                  ) : (
                    <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.08] space-y-2">
                      <p className="text-xs text-zinc-300">
                        {tr(
                          'Nie rozpoznano konkretnej kategorii produktu. Spróbuj słowa kluczowego: hipoteka, kredyt gotówkowy, konto z premią, lokata lub analiza firmy.',
                          'Keine konkrete Produktkategorie erkannt. Versuchen Sie: Hypothek, Ratenkredit, Girokonto, Sparen oder Firmenanalyse.'
                        )}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          stopRecognition();
                          navigate('/protokol');
                          setIsOpen(false);
                        }}
                        className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#ff768a] hover:text-white transition-colors cursor-pointer"
                      >
                        <span>{tr('Uruchom Doradcę AI', 'KI-Berater starten')}</span>
                        <ArrowRight size={12} />
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
