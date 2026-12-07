import React, { useState, useEffect } from 'react';
import { 
  GitPullRequest, 
  Bot, 
  Cpu, 
  Terminal, 
  CheckCircle2, 
  Clock, 
  Copy, 
  Check, 
  X, 
  RefreshCw, 
  Plus, 
  ExternalLink,
  ShieldCheck,
  AlertTriangle,
  GitBranch,
  Layers,
  Sparkles
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface GitHubPrEvent {
  id: string;
  prNumber: number;
  title: string;
  author: string;
  sourceAi?: string;
  branch: string;
  action: 'opened' | 'synchronize' | 'closed' | 'merged' | 'manual_sync';
  timestamp: string;
  filesChanged?: string[];
  summary?: string;
  url?: string;
}

interface SyncStatusData {
  status: string;
  lastSyncTimestamp: string;
  totalEvents: number;
  recentPrEvents: GitHubPrEvent[];
  mcpEndpoint: string;
  githubWebhookEndpoint: string;
  suggestedBranchStrategy: {
    aiStudioBranch: string;
    claudeBranch: string;
    manusBranch: string;
  };
}

interface AiSyncHubModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AiSyncHubModal: React.FC<AiSyncHubModalProps> = ({ isOpen, onClose }) => {
  const { tr, locale } = useLanguage();
  const [activeTab, setActiveTab] = useState<'events' | 'mcp_setup' | 'strategy'>('events');
  const [syncData, setSyncData] = useState<SyncStatusData | null>(null);
  const [loading, setLoading] = useState(false);
  const [copiedMcp, setCopiedMcp] = useState(false);
  const [copiedWebhook, setCopiedWebhook] = useState(false);

  // Formularz ręcznego dodawania PR / zmiany
  const [showManualForm, setShowManualForm] = useState(false);
  const [manualTitle, setManualTitle] = useState('');
  const [manualAuthor, setManualAuthor] = useState('Claude / Manus');
  const [manualBranch, setManualBranch] = useState('feature/nowy-modul');
  const [manualSummary, setManualSummary] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchSyncStatus = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/sync/status');
      if (res.ok) {
        const data = await res.json();
        setSyncData(data);
      }
    } catch (err) {
      console.error('Błąd pobierania statusu synchronizacji:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchSyncStatus();
    }
  }, [isOpen]);

  const appOrigin = typeof window !== 'undefined' ? window.location.origin : 'https://ais-dev-wcica52vlfxdydssgpt4n7-970396927092.europe-west2.run.app';
  const mcpUrl = `${appOrigin}/api/mcp`;
  const webhookUrl = `${appOrigin}/api/sync/github-webhook`;

  const mcpConfigJson = JSON.stringify({
    "mcpServers": {
      "raport-finansowy24": {
        "url": mcpUrl,
        "type": "http"
      }
    }
  }, null, 2);

  const handleCopyMcp = () => {
    navigator.clipboard.writeText(mcpConfigJson);
    setCopiedMcp(true);
    setTimeout(() => setCopiedMcp(false), 2000);
  };

  const handleCopyWebhook = () => {
    navigator.clipboard.writeText(webhookUrl);
    setCopiedWebhook(true);
    setTimeout(() => setCopiedWebhook(false), 2000);
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualTitle.trim()) return;

    try {
      setIsSubmitting(true);
      const res = await fetch('/api/sync/manual-pr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: manualTitle.trim(),
          author: manualAuthor.trim(),
          sourceAi: manualAuthor.trim(),
          branch: manualBranch.trim(),
          summary: manualSummary.trim()
        })
      });

      if (res.ok) {
        setManualTitle('');
        setManualSummary('');
        setShowManualForm(false);
        await fetchSyncStatus();
      }
    } catch (err) {
      console.error('Błąd dodawania PR:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-3xl max-h-[92vh] flex flex-col bg-[#111116] border border-white/10 rounded-3xl shadow-2xl overflow-hidden">
        
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-white/10 bg-black/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#DC143C]/20 border border-[#DC143C]/40 flex items-center justify-center text-[#DC143C]">
              <GitPullRequest size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-black text-white uppercase tracking-tight">
                  {tr('Konektor Multi-AI & GitHub Bridge', 'Multi-AI-Connector & GitHub Bridge')}
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] font-bold border border-emerald-500/30 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  {tr('MCP 2.0 Aktywny', 'MCP 2.0 Aktiv')}
                </span>
              </div>
              <p className="text-xs text-zinc-400">
                {tr('Współpraca Claude, Manus, ChatGPT i GitHub Actions w jednym repozytorium', 'Zusammenarbeit von Claude, Manus, ChatGPT und GitHub Actions in einem Repository')}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Status Bar */}
        <div className="grid grid-cols-3 gap-2 px-5 py-3 bg-white/[0.02] border-b border-white/5 text-center text-xs">
          <div className="flex flex-col items-center">
            <span className="text-[10px] text-zinc-400 uppercase font-semibold">{tr('Protokół MCP', 'MCP-Protokoll')}</span>
            <span className="text-white font-mono font-bold flex items-center gap-1 text-[11px] mt-0.5">
              <CheckCircle2 size={12} className="text-emerald-400" /> /api/mcp
            </span>
          </div>
          <div className="flex flex-col items-center border-x border-white/5 px-2">
            <span className="text-[10px] text-zinc-400 uppercase font-semibold">{tr('Bramka GitHub', 'GitHub-Gateway')}</span>
            <span className="text-white font-mono font-bold flex items-center gap-1 text-[11px] mt-0.5">
              <Bot size={12} className="text-[#DC143C]" /> {tr('Webhook Aktywny', 'Webhook Aktiv')}
            </span>
          </div>
          <div className="flex flex-col items-center">
            <span className="text-[10px] text-zinc-400 uppercase font-semibold">{tr('Zarejestrowane Zdarzenia', 'Registrierte Ereignisse')}</span>
            <span className="text-white font-mono font-bold text-[11px] mt-0.5">
              {syncData?.totalEvents || 0} {tr('zdarzeń', 'Ereignisse')}
            </span>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-white/10 bg-black/20 px-5 pt-2 gap-2">
          <button
            onClick={() => setActiveTab('events')}
            className={`pb-3 px-3 text-xs font-bold transition-all border-b-2 cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'events'
                ? 'border-[#DC143C] text-white'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <GitPullRequest size={14} />
            <span>{tr('Pull Requesty i Boty', 'Pull Requests & Bots')} ({syncData?.recentPrEvents?.length || 0})</span>
          </button>

          <button
            onClick={() => setActiveTab('mcp_setup')}
            className={`pb-3 px-3 text-xs font-bold transition-all border-b-2 cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'mcp_setup'
                ? 'border-[#DC143C] text-white'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Cpu size={14} />
            <span>{tr('Podłączenie Claude / Manus / MCP', 'Claude / Manus / MCP verbinden')}</span>
          </button>

          <button
            onClick={() => setActiveTab('strategy')}
            className={`pb-3 px-3 text-xs font-bold transition-all border-b-2 cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'strategy'
                ? 'border-[#DC143C] text-white'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <ShieldCheck size={14} />
            <span>{tr('Reguły Bezkonfliktowe', 'Konfliktfreie Regeln')}</span>
          </button>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-5 custom-scrollbar space-y-4">
          
          {/* TAB 1: EVENTS */}
          {activeTab === 'events' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-xs text-zinc-300">
                  {tr('Ostatnie zmiany zarejestrowane przez bramkę synchronizacji z GitHuba i zewnętrznych AI:', 'Letzte vom Synchronisierungs-Gateway erfasste Änderungen von GitHub und externen KIs:')}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setShowManualForm(!showManualForm)}
                    className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <Plus size={13} />
                    <span>{tr('Zgłoś zmianę innej AI', 'Änderung melden')}</span>
                  </button>
                  <button
                    onClick={fetchSyncStatus}
                    disabled={loading}
                    className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white transition-colors cursor-pointer"
                    title={tr('Odśwież zdarzenia', 'Ereignisse aktualisieren')}
                  >
                    <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
                  </button>
                </div>
              </div>

              {/* Formularz ręcznego zgłoszenia */}
              {showManualForm && (
                <form onSubmit={handleManualSubmit} className="p-4 rounded-2xl bg-black/60 border border-[#DC143C]/30 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white flex items-center gap-1.5">
                      <Sparkles size={13} className="text-[#DC143C]" />
                      {tr('Ręczna rejestracja zmian od innej inteligencji (Claude/Manus/ChatGPT)', 'Manuelle Erfassung von Änderungen externer KIs (Claude/Manus/ChatGPT)')}
                    </span>
                    <button type="button" onClick={() => setShowManualForm(false)} className="text-zinc-500 hover:text-white">
                      <X size={14} />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    <div>
                      <label className="text-[10px] text-zinc-400 block mb-1">{tr('Tytuł zmiany lub Pull Requesta', 'Titel der Änderung oder des Pull Requests')}</label>
                      <input
                        type="text"
                        placeholder={tr('np. Dodano nowe filtry w kalkulatorze', 'z. B. Neue Filter im Rechner hinzugefügt')}
                        value={manualTitle}
                        onChange={(e) => setManualTitle(e.target.value)}
                        required
                        className="w-full px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-[#DC143C]"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-zinc-400 block mb-1">{tr('Źródło AI / Autor', 'KI-Quelle / Autor')}</label>
                      <input
                        type="text"
                        placeholder={tr('np. Claude Code / Manus', 'z. B. Claude Code / Manus')}
                        value={manualAuthor}
                        onChange={(e) => setManualAuthor(e.target.value)}
                        className="w-full px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-[#DC143C]"
                      />
                    </div>
                  </div>

                  <div className="text-xs">
                    <label className="text-[10px] text-zinc-400 block mb-1">{tr('Krótki opis / zmienione pliki', 'Kurzbeschreibung / geänderte Dateien')}</label>
                    <textarea
                      placeholder={tr('Opisz co zostało zmienione, aby AI Studio uwzględniło to przy kolejnych edycjach...', 'Beschreiben Sie die Änderungen für nachfolgende Bearbeitungen...')}
                      value={manualSummary}
                      onChange={(e) => setManualSummary(e.target.value)}
                      rows={2}
                      className="w-full px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-[#DC143C]"
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowManualForm(false)}
                      className="px-3 py-1.5 rounded-lg text-zinc-400 hover:text-white text-xs cursor-pointer"
                    >
                      {tr('Anuluj', 'Abbrechen')}
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="px-4 py-1.5 rounded-lg bg-[#DC143C] hover:bg-[#b01030] text-white font-bold text-xs cursor-pointer active:scale-95 transition-all shadow-md shadow-[#DC143C]/20"
                    >
                      {isSubmitting ? tr('Zapisywanie...', 'Speichern...') : tr('Zarejestruj w AI Studio', 'Im Portal registrieren')}
                    </button>
                  </div>
                </form>
              )}

              {/* Lista zdarzeń PR */}
              <div className="space-y-2.5">
                {syncData?.recentPrEvents && syncData.recentPrEvents.length > 0 ? (
                  syncData.recentPrEvents.map((pr) => (
                    <div
                      key={pr.id}
                      className="p-3.5 rounded-2xl bg-black/40 border border-white/[0.08] hover:border-white/20 transition-all flex flex-col gap-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider ${
                            pr.action === 'merged' 
                              ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                              : pr.action === 'opened' || pr.action === 'synchronize'
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                              : 'bg-white/10 text-zinc-300 border border-white/15'
                          }`}>
                            {pr.prNumber > 0 ? `PR #${pr.prNumber}` : 'Commit Push'}
                          </span>
                          <span className="text-xs font-bold text-white">{pr.title}</span>
                        </div>

                        <span className="text-[10px] text-zinc-500 font-mono shrink-0">
                          {new Date(pr.timestamp).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-zinc-400">
                        <div className="flex items-center gap-3">
                          <span className="flex items-center gap-1 text-zinc-300">
                            <Bot size={12} className="text-[#DC143C]" />
                            <strong>{pr.sourceAi || pr.author}</strong>
                          </span>
                          <span className="flex items-center gap-1 font-mono text-zinc-400">
                            <GitBranch size={12} />
                            {pr.branch}
                          </span>
                        </div>

                        {pr.url && (
                          <a
                            href={pr.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#DC143C] hover:underline flex items-center gap-1 font-semibold"
                          >
                            <span>{tr('Otwórz na GitHubie', 'Auf GitHub öffnen')}</span>
                            <ExternalLink size={11} />
                          </a>
                        )}
                      </div>

                      {pr.summary && (
                        <p className="text-[11px] text-zinc-400 bg-white/[0.02] p-2 rounded-lg border border-white/5 leading-relaxed">
                          {pr.summary}
                        </p>
                      )}
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 text-zinc-500 text-xs">
                    {tr('Brak zarejestrowanych zdarzeń synchronizacji. Uruchom workflow na GitHubie lub dodaj zmianę ręcznie.', 'Keine Synchronisierungsereignisse registriert. Starten Sie den GitHub-Workflow oder fügen Sie manuell einen Eintrag hinzu.')}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: MCP SETUP */}
          {activeTab === 'mcp_setup' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-[#DC143C]/10 border border-[#DC143C]/30 text-xs space-y-1.5">
                <div className="font-bold text-white flex items-center gap-2">
                  <Cpu size={15} className="text-[#DC143C]" />
                  <span>{tr('Jak podłączyć Claude Desktop, Manus lub ChatGPT do tego projektu?', 'Wie verbindet man Claude Desktop, Manus oder ChatGPT mit diesem Projekt?')}</span>
                </div>
                <p className="text-zinc-300 leading-relaxed">
                  {tr(
                    'Ten projekt posiada wbudowany serwer Model Context Protocol (MCP 2.0) pod adresem /api/mcp. Zewnętrzne AI mogą z niego pobierać definicje komponentów, kontrakty TypeScript oraz listę bezpiecznych tras afiliacyjnych, eliminując ryzyko zepsucia aplikacji.',
                    'Dieses Projekt verfügt über einen integrierten MCP-2.0-Server unter /api/mcp. Externe KIs können darüber Komponentendefinitionen, TypeScript-Verträge und sichere Affiliate-Routen abrufen.'
                  )}
                </p>
              </div>

              {/* MCP Configuration snippet */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-bold text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
                    <Terminal size={13} className="text-emerald-400" />
                    {tr('Konfiguracja dla Claude Desktop (claude_desktop_config.json)', 'Konfiguration für Claude Desktop (claude_desktop_config.json)')}
                  </label>
                  <button
                    onClick={handleCopyMcp}
                    className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    {copiedMcp ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                    <span>{copiedMcp ? tr('Skopiowano!', 'Kopiert!') : tr('Kopiuj JSON', 'JSON kopieren')}</span>
                  </button>
                </div>

                <pre className="p-3.5 rounded-2xl bg-black/70 border border-white/10 text-[11px] font-mono text-emerald-300 overflow-x-auto custom-scrollbar">
                  {mcpConfigJson}
                </pre>
              </div>

              {/* Webhook Configuration for GitHub */}
              <div className="space-y-2 pt-2 border-t border-white/5">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-bold text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
                    <Bot size={13} className="text-[#DC143C]" />
                    {tr('URL Webhooka dla GitHub Actions & Botów PR', 'Webhook-URL für GitHub Actions & PR-Bots')}
                  </label>
                  <button
                    onClick={handleCopyWebhook}
                    className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    {copiedWebhook ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                    <span>{copiedWebhook ? tr('Skopiowano!', 'Kopiert!') : tr('Kopiuj URL', 'URL kopieren')}</span>
                  </button>
                </div>

                <div className="p-2.5 rounded-xl bg-black/50 border border-white/10 text-xs font-mono text-zinc-200 break-all select-all">
                  {webhookUrl}
                </div>
                <p className="text-[10px] text-zinc-500">
                  {tr('Gotowy workflow został utworzony w repozytorium:', 'Der fertige Workflow liegt im Repository:')}{' '}
                  <code>.github/workflows/ai-sync-bridge.yml</code>.
                </p>
              </div>
            </div>
          )}

          {/* TAB 3: BRANCH STRATEGY */}
          {activeTab === 'strategy' && (
            <div className="space-y-3.5 text-xs">
              <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-2">
                <div className="font-bold text-white flex items-center gap-2">
                  <ShieldCheck size={16} className="text-emerald-400" />
                  <span>{tr('3 Złote Zasady Pracy z Wieloma AI na Jednym Kodzie', '3 Goldene Regeln für die Zusammenarbeit mehrerer KIs')}</span>
                </div>
                <p className="text-zinc-300 leading-relaxed">
                  {tr('Aby uniknąć konfliktów i nadpisywania kodu przez różne inteligencje, stosuj prosty podział:', 'Um Konflikte und Überschreibungen zu vermeiden, empfiehlt sich diese Aufteilung:')}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-2xl bg-black/40 border border-white/5 space-y-1.5">
                  <div className="text-[#DC143C] font-bold text-xs flex items-center gap-1.5">
                    <Layers size={14} />
                    <span>Google AI Studio</span>
                  </div>
                  <p className="text-[11px] text-zinc-400 leading-snug">
                    {tr('Tworzenie i szlifowanie interfejsu React, symulatorów rat, kalkulatorów i bezpiecznego routingu afiliacyjnego w nowej karcie.', 'Entwicklung und Feinschliff der React-Oberfläche, Ratensimulatoren, Rechner und sicherer Affiliate-Routen.')}
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-black/40 border border-white/5 space-y-1.5">
                  <div className="text-purple-400 font-bold text-xs flex items-center gap-1.5">
                    <Bot size={14} />
                    <span>Claude / Cursor</span>
                  </div>
                  <p className="text-[11px] text-zinc-400 leading-snug">
                    {tr('Praca na dedykowanej gałęzi feature/claude – backend, skrobak M2M, zaawansowane testy jednostkowe.', 'Arbeit auf dediziertem Branch feature/claude – Backend, M2M-Synchronisierung und Tests.')}
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-black/40 border border-white/5 space-y-1.5">
                  <div className="text-amber-400 font-bold text-xs flex items-center gap-1.5">
                    <Sparkles size={14} />
                    <span>Manus / ChatGPT</span>
                  </div>
                  <p className="text-[11px] text-zinc-400 leading-snug">
                    {tr('Automatyzacje, parsowanie dokumentów i analizy prawne – zmiany wklejane lub zaciągane przez Pull Requesty.', 'Automatisierungen, Dokumenten-Parsing und rechtliche Analysen über Pull Requests.')}
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-200 text-[11px] flex items-start gap-2 leading-relaxed">
                <AlertTriangle size={15} className="shrink-0 mt-0.5" />
                <span>
                  <strong>{tr('Najważniejsze:', 'Wichtig:')}</strong>{' '}
                  {tr(
                    'Zanim poprosisz o modyfikację modułu, nad którym pracowała inna AI na GitHubie, zatwierdź jej PR lub wspomnij o tym w czacie. Zapobiega to przypadkowemu cofnięciu kodu.',
                    'Bevor ein Modul geändert wird, an dem eine andere KI auf GitHub gearbeitet hat, sollte der PR gemerged oder im Chat erwähnt werden.'
                  )}
                </span>
              </div>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="p-4 border-t border-white/10 bg-black/50 flex items-center justify-between">
          <span className="text-[10px] text-zinc-500">
            Model Context Protocol v2.0 • RaportFinansowy24 Multi-AI Hub
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs transition-colors cursor-pointer"
          >
            {tr('Zamknij', 'Schließen')}
          </button>
        </div>

      </div>
    </div>
  );
};
