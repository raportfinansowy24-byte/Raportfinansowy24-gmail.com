import React, { useState, useEffect, useRef } from 'react';
import { MessageSquare, X, Send, Loader2, Bot, Trash2, Globe, ExternalLink } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface Message {
  id: string;
  role: 'user' | 'model';
  content: string;
  sources?: Array<{ title?: string; uri?: string }>;
}

export function Chatbot() {
  const { language, tr } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  // Load history from localStorage
  useEffect(() => {
    const savedMessages = localStorage.getItem('cashmaker_chat_history');
    if (savedMessages) {
      try {
        setMessages(JSON.parse(savedMessages));
      } catch (e) {
        console.error('Failed to parse chat history', e);
      }
    }
  }, []);

  // Save history to localStorage
  useEffect(() => {
    if (messages.length > 0) {
      localStorage.setItem('cashmaker_chat_history', JSON.stringify(messages));
    }
  }, [messages]);

  useEffect(() => {
    if (isOpen && messages.length === 0) {
      initChat();
    }
  }, [isOpen]);

  useEffect(() => {
    const handleOpenChat = (e: Event) => {
      const customEvent = e as CustomEvent<{ prompt?: string }>;
      setIsOpen(true);
      if (customEvent.detail?.prompt) {
        sendDirectPrompt(customEvent.detail.prompt);
      }
    };
    window.addEventListener('open_ai_chat', handleOpenChat);
    return () => {
      window.removeEventListener('open_ai_chat', handleOpenChat);
    };
  }, [messages, language]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendDirectPrompt = async (userMessage: string) => {
    const currentMessages = [...messages];
    
    setMessages(prev => [...prev, {
      id: Date.now().toString(),
      role: 'user',
      content: userMessage
    }]);

    setIsLoading(true);

    try {
      const history = currentMessages.map(msg => ({
        role: msg.role,
        parts: [{ text: msg.content }]
      }));
      
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          history: history,
          message: userMessage,
          lang: language
        })
      });
      
      if (!response.ok) throw new Error('Server error');
      const data = await response.json();
      
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'model',
        content: data.text || tr('Oto analiza Twojego raportu finansowego.', 'Hier ist die Analyse Ihres Finanzberichts.'),
        sources: data.sources || []
      }]);
    } catch (error) {
      console.error('Error sending message:', error);
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'model',
        content: tr(
          'Wystąpił błąd podczas analizowania raportu przez AI. Spróbuj ponownie.',
          'Bei der KI-Analyse des Berichts ist ein Fehler aufgetreten. Bitte versuchen Sie es erneut.'
        )
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const initChat = async () => {
    if (messages.length > 0) return;
    
    setIsLoading(true);
    const defaultGreeting = tr(
      'Witaj! Jestem Twoim osobistym doradcą finansowym AI z dostępem do Google Search w czasie rzeczywistym. W czym mogę Ci dzisiaj pomóc?',
      'Hallo! Ich bin Ihr persönlicher KI-Finanzberater mit Echtzeit-Zugriff auf Google Search. Wie kann ich Ihnen heute helfen?'
    );
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          history: [],
          message: tr(
            'Zacznij rozmowę, przywitaj się i zapytaj w czym możesz pomóc.',
            'Beginne das Gespräch, begrüße den Nutzer kurz auf Deutsch und frage, womit du helfen kannst.'
          ),
          lang: language
        })
      });
      
      if (!response.ok) throw new Error('Server communication error');
      const data = await response.json();
      
      setMessages([{
        id: Date.now().toString(),
        role: 'model',
        content: data.text || defaultGreeting,
        sources: data.sources || []
      }]);
    } catch (error) {
      console.error('Error initializing chat:', error);
      setMessages([{
        id: Date.now().toString(),
        role: 'model',
        content: defaultGreeting
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput('');
    
    const currentMessages = [...messages];
    
    setMessages(prev => [...prev, {
      id: Date.now().toString(),
      role: 'user',
      content: userMessage
    }]);

    setIsLoading(true);

    try {
      const history = currentMessages.map(msg => ({
        role: msg.role,
        parts: [{ text: msg.content }]
      }));
      
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          history: history,
          message: userMessage,
          lang: language
        })
      });
      
      if (!response.ok) throw new Error('Server error');
      const data = await response.json();
      
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'model',
        content: data.text || tr('Przepraszam, nie zrozumiałem.', 'Entschuldigung, das habe ich nicht verstanden.'),
        sources: data.sources || []
      }]);
    } catch (error) {
      console.error('Error sending message:', error);
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'model',
        content: tr(
          'Wystąpił błąd podczas przetwarzania wiadomości. Spróbuj ponownie.',
          'Bei der Verarbeitung Ihrer Nachricht ist ein Fehler aufgetreten. Bitte versuchen Sie es erneut.'
        )
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const clearHistory = () => {
    if (window.confirm(tr(
      'Czy na pewno chcesz usunąć całą historię rozmowy? Ta akcja jest nieodwracalna.',
      'Möchten Sie den gesamten Gesprächsverlauf wirklich löschen? Diese Aktion kann nicht rückgängig gemacht werden.'
    ))) {
      localStorage.removeItem('cashmaker_chat_history');
      setMessages([]);
      if (isOpen) {
        initChat();
      }
    }
  };

  return (
    <>
      {/* Floating Button */}
      <button
        onClick={() => setIsOpen(true)}
        className={`fixed bottom-4 right-4 sm:bottom-6 sm:right-6 w-12 h-12 sm:w-14 sm:h-14 bg-[#22D3EE] hover:bg-[#39FF88] text-[#04130A] rounded-full shadow-[0_8px_24px_-6px_rgba(34,211,238,0.45)] flex items-center justify-center hover:scale-105 active:scale-95 transition-all z-40 cursor-pointer ${isOpen ? 'hidden' : 'flex'}`}
        title={tr('Otwórz Doradcę AI', 'KI-Berater öffnen')}
        aria-label={tr('Otwórz Doradcę AI', 'KI-Berater öffnen')}
      >
        <MessageSquare size={20} className="sm:hidden" />
        <MessageSquare size={24} className="hidden sm:inline" />
      </button>

      {/* Chat Window */}
      {isOpen && (
        <div className="fixed bottom-6 right-6 w-[calc(100%-3rem)] sm:w-[350px] h-[500px] max-h-[80vh] bg-[#0B1733] border border-white/[0.12] rounded-2xl shadow-2xl flex flex-col z-50 overflow-hidden animate-in slide-in-from-bottom-4">
          {/* Header */}
          <div className="bg-[#091227] border-b border-white/[0.08] p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-[#22D3EE]/15 border border-[#22D3EE]/30 rounded-full flex items-center justify-center text-[#22D3EE]">
                <Bot size={18} />
              </div>
              <div>
                <h3 className="text-white font-bold text-sm tracking-tight">{tr('Doradca AI', 'KI-Berater')}</h3>
                <p className="text-[#94A8CC] text-[10px] font-medium">
                  {tr('Pomoc informacyjna', 'Informationshilfe')}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={clearHistory} className="text-[#94A8CC] hover:text-white transition-colors p-1 cursor-pointer" title={tr('Wyczyść historię', 'Verlauf löschen')}>
                <Trash2 size={16} />
              </button>
              <button onClick={() => setIsOpen(false)} className="text-[#94A8CC] hover:text-white transition-colors p-1 cursor-pointer" aria-label={tr('Zamknij', 'Schließen')}>
                <X size={20} />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
            {messages.map((msg) => (
              <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] p-3 text-sm shadow-md ${
                  msg.role === 'user'
                    ? 'bg-[#22D3EE] text-[#04130A] font-medium rounded-2xl rounded-tr-sm'
                    : 'bg-[#132347] text-[#F1F5FF] rounded-2xl rounded-tl-sm border border-white/[0.06]'
                }`}>
                  <div className="whitespace-pre-wrap leading-relaxed">{msg.content}</div>

                  {msg.sources && msg.sources.length > 0 && (
                    <div className="mt-2.5 pt-2 border-t border-white/10 text-[10px]">
                      <div className="flex items-center gap-1 text-[#94A8CC] font-bold uppercase tracking-wider mb-1">
                        <Globe size={11} className="text-[#22D3EE]" />
                        <span>{tr('Źródła:', 'Quellen:')}</span>
                      </div>
                      <div className="flex flex-col gap-1">
                        {msg.sources.slice(0, 3).map((source, sIdx) => (
                          <a
                            key={sIdx}
                            href={source.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-[#C7D4EE] hover:text-white hover:underline truncate transition-colors"
                          >
                            <ExternalLink size={10} className="shrink-0 text-[#22D3EE]" />
                            <span className="truncate">{source.title || source.uri}</span>
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-[#132347] border border-white/[0.06] p-3 rounded-2xl rounded-tl-sm flex items-center gap-2">
                  <Loader2 size={14} className="animate-spin text-[#22D3EE]" />
                  <span className="text-[#94A8CC] text-xs">{tr('Analizuje pytanie...', 'Frage wird geprüft...')}</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="p-4 bg-[#091227] border-t border-white/[0.08]">
            <div className="relative flex items-center">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                placeholder={tr('Napisz wiadomość...', 'Nachricht schreiben...')}
                className="w-full bg-[#060D1F] border border-white/[0.12] rounded-full pl-4 pr-12 py-3 text-sm text-white placeholder:text-[#6E84AE] focus:outline-none focus:border-[#22D3EE] transition-colors"
              />
              <button
                onClick={handleSend}
                disabled={!input.trim() || isLoading}
                className="absolute right-2 w-8 h-8 bg-[#39FF88] hover:brightness-105 text-[#04130A] rounded-full flex items-center justify-center disabled:opacity-40 transition-colors cursor-pointer"
                aria-label={tr('Wyślij wiadomość', 'Nachricht senden')}
              >
                <Send size={14} className="ml-0.5" />
              </button>
            </div>
            <p className="text-[10px] text-zinc-500 text-center mt-2 leading-tight">
              {tr(
                'Doradca AI udziela odpowiedzi edukacyjno-informacyjnych. Zawsze weryfikuj warunki na oficjalnej stronie banku.',
                'Der KI-Berater liefert bildungs- und informationsbezogene Hinweise. Prüfen Sie Konditionen stets auf der offiziellen Bankwebsite.'
              )}
            </p>
          </div>
        </div>
      )}
    </>
  );
}
