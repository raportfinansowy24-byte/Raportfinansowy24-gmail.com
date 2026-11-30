import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  FolderOpen,
  Home,
  Layers,
  Package,
  RefreshCw,
  Send,
} from 'lucide-react';
import { AssetPreviewThumb } from './components/AssetPreviewThumb';
import { ConfirmModal } from './components/ConfirmModal';
import {
  BatchScreen,
  CategoriesScreen,
  DriveScreen,
  MenuScreen,
  TelegramScreen,
  UploadScreen,
} from './components/Screens';
import {
  AppScreen,
  CatalogApiResponse,
  DailyBatch,
  MenuSummaryResponse,
  OfferAsset,
} from './types';

export default function App() {
  const [screen, setScreen] = useState<AppScreen>('menu');
  const [history, setHistory] = useState<AppScreen[]>([]);
  const [summary, setSummary] = useState<MenuSummaryResponse | null>(null);
  const [catalog, setCatalog] = useState<CatalogApiResponse | null>(null);
  const [selectedBatchId, setSelectedBatchId] = useState<string | null>(null);
  const [selectedAsset, setSelectedAsset] = useState<OfferAsset | null>(null);
  const [loadingSummary, setLoadingSummary] = useState(true);
  const [loadingCatalog, setLoadingCatalog] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [confirmDriveBatch, setConfirmDriveBatch] = useState<DailyBatch | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 4000);
  }, []);

  const loadSummary = useCallback(async () => {
    setLoadingSummary(true);
    try {
      const res = await fetch('/api/menu-summary');
      if (!res.ok) throw new Error('Błąd pobierania stanu aplikacji');
      const data = (await res.json()) as MenuSummaryResponse;
      setSummary(data);
      if (data.batches.length > 0 && !selectedBatchId) {
        setSelectedBatchId(data.batches[0].id);
        if (data.batches[0].assets.length > 0) {
          setSelectedAsset(data.batches[0].assets[0]);
        }
      }
    } catch (err) {
      showToast((err as Error).message);
    } finally {
      setLoadingSummary(false);
    }
  }, [selectedBatchId, showToast]);

  const loadCatalog = useCallback(async () => {
    setLoadingCatalog(true);
    try {
      const res = await fetch('/api/catalog');
      if (!res.ok) throw new Error('Nie udało się pobrać katalogu z RaportFinansowy24');
      const data = (await res.json()) as CatalogApiResponse;
      setCatalog(data);
    } catch (err) {
      showToast((err as Error).message);
    } finally {
      setLoadingCatalog(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  const navigateTo = (next: AppScreen) => {
    if (next === screen) return;
    setHistory((prev) => [...prev.slice(-10), screen]);
    setScreen(next);
    if (next === 'categories' && !catalog) {
      void loadCatalog();
    }
  };

  const handleBack = () => {
    if (history.length > 0) {
      const prev = history[history.length - 1];
      setHistory((h) => h.slice(0, -1));
      setScreen(prev);
      return;
    }
    setScreen('menu');
  };

  const handleCollectBatch = async (opts?: {
    category?: string;
    offerId?: string;
    sendToTelegram?: boolean;
  }) => {
    setBusyAction(opts?.category || opts?.offerId || 'collect');
    try {
      const res = await fetch('/api/batches/collect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: opts?.category,
          offerId: opts?.offerId,
          sendToTelegram: Boolean(opts?.sendToTelegram),
        }),
      });
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        throw new Error(err.error || 'Nie udało się utworzyć paczki');
      }
      const created = (await res.json()) as DailyBatch;
      setSelectedBatchId(created.id);
      setSelectedAsset(created.assets[0] || null);
      await loadSummary();
      navigateTo('batch');
      showToast(`Utworzono paczkę (${created.assets.length} materiałów).`);
    } catch (err) {
      showToast((err as Error).message);
    } finally {
      setBusyAction(null);
    }
  };

  const handleToggleDecision = async (
    batchId: string,
    assetId: string,
    decision: 'kept' | 'discarded'
  ) => {
    try {
      const res = await fetch(`/api/batches/${encodeURIComponent(batchId)}/assets/${encodeURIComponent(assetId)}/decision`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision }),
      });
      if (!res.ok) throw new Error('Błąd aktualizacji statusu');
      const updatedBatch = (await res.json()) as DailyBatch;
      setSummary((prev) =>
        prev
          ? {
              ...prev,
              batches: prev.batches.map((b) => (b.id === updatedBatch.id ? updatedBatch : b)),
            }
          : prev
      );
      const updatedAsset = updatedBatch.assets.find((a) => a.id === assetId);
      if (updatedAsset && selectedAsset?.id === assetId) {
        setSelectedAsset(updatedAsset);
      }
    } catch (err) {
      showToast((err as Error).message);
    }
  };

  const handleSendTelegram = async (batchId: string) => {
    setBusyAction('telegram');
    try {
      const res = await fetch(`/api/batches/${encodeURIComponent(batchId)}/send-telegram`, {
        method: 'POST',
      });
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        throw new Error(err.error || 'Błąd wysyłki na Telegrama');
      }
      await loadSummary();
      showToast('Karty paczki wysłane na Telegrama.');
    } catch (err) {
      showToast((err as Error).message);
    } finally {
      setBusyAction(null);
    }
  };

  const executeDriveUpload = async (batchId: string) => {
    setConfirmDriveBatch(null);
    setBusyAction('drive');
    try {
      const res = await fetch(`/api/batches/${encodeURIComponent(batchId)}/approve-drive`, {
        method: 'POST',
      });
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        throw new Error(err.error || 'Błąd zapisu na Google Drive');
      }
      await loadSummary();
      showToast('Zatwierdzone pliki wgrane na Google Drive.');
    } catch (err) {
      showToast((err as Error).message);
    } finally {
      setBusyAction(null);
    }
  };

  const handleApproveDriveRequest = (batch: DailyBatch) => {
    if (batch.status === 'completed' || batch.driveResult) {
      setConfirmDriveBatch(batch);
      return;
    }
    void executeDriveUpload(batch.id);
  };

  const handleTestTelegram = async () => {
    setBusyAction('test-tg');
    try {
      const res = await fetch('/api/telegram/test', { method: 'POST' });
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        throw new Error(err.error || 'Błąd testu Telegrama');
      }
      showToast('Wysłano wiadomość testową na Telegrama.');
    } catch (err) {
      showToast((err as Error).message);
    } finally {
      setBusyAction(null);
    }
  };

  const handleResetCycle = async () => {
    try {
      await fetch('/api/cycle/reset', { method: 'POST' });
      await loadSummary();
      if (catalog) await loadCatalog();
      showToast('Zresetowano cykl przerobionych ofert.');
    } catch {
      showToast('Błąd resetu cyklu.');
    }
  };

  const screenTitleMap: Record<AppScreen, string> = {
    menu: 'Menu',
    batch: 'Paczka Dnia',
    categories: 'Kategorie',
    drive: 'Google Drive',
    telegram: 'Telegram 12:00',
    upload: 'Dograj Zrzut',
  };

  const phoneShellContent = (
    <div className="relative flex h-full w-full flex-col bg-[#09090b] text-zinc-100">
      {/* Kompaktowy górny pasek (<= 52px) */}
      <header className="sticky top-0 z-20 flex h-[52px] shrink-0 items-center justify-between border-b border-zinc-800/80 bg-[#09090b]/90 px-3 backdrop-blur-md">
        <div className="flex items-center gap-1">
          {screen !== 'menu' ? (
            <button
              type="button"
              onClick={handleBack}
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-zinc-300 hover:bg-zinc-900"
              aria-label="Powrót"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
          ) : (
            <div className="flex min-h-[44px] min-w-[44px] items-center justify-center text-zinc-300">
              <Package className="h-5 w-5 text-[#DC143C]" />
            </div>
          )}
        </div>

        <div className="truncate text-sm font-semibold tracking-tight text-white">
          {screenTitleMap[screen]}
        </div>

        <button
          type="button"
          onClick={() => void loadSummary()}
          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-zinc-300 hover:bg-zinc-900"
          aria-label="Odśwież"
        >
          <RefreshCw className={`h-4 w-4 ${loadingSummary ? 'animate-spin' : ''}`} />
        </button>
      </header>

      {/* Powiadomienie */}
      {toast && (
        <div className="mx-3 mt-2 rounded-xl border border-zinc-700 bg-[#18181f] px-3 py-2 text-xs text-zinc-100">
          {toast}
        </div>
      )}

      {/* Główny obszar przewijany */}
      <main className="min-h-0 flex-1 overflow-y-auto no-scrollbar">
        {screen === 'menu' && (
          <MenuScreen
            summary={summary}
            loading={loadingSummary}
            collecting={busyAction === 'collect'}
            onNavigate={navigateTo}
            onCollectNow={() => void handleCollectBatch()}
          />
        )}
        {screen === 'batch' && (
          <BatchScreen
            batches={summary?.batches || []}
            selectedBatchId={selectedBatchId}
            selectedAsset={selectedAsset}
            busyAction={busyAction}
            onSelectBatch={(id) => setSelectedBatchId(id)}
            onSelectAsset={(asset) => setSelectedAsset(asset)}
            onToggleDecision={handleToggleDecision}
            onSendTelegram={(id) => void handleSendTelegram(id)}
            onApproveDrive={handleApproveDriveRequest}
            onCollectNow={() => void handleCollectBatch()}
          />
        )}
        {screen === 'categories' && (
          <CategoriesScreen
            catalog={catalog}
            loading={loadingCatalog}
            busyCategory={busyAction}
            onRefresh={() => void loadCatalog()}
            onCollectCategory={(cat) => void handleCollectBatch({ category: cat })}
            onCollectOffer={(offerId) => void handleCollectBatch({ offerId })}
          />
        )}
        {screen === 'drive' && (
          <DriveScreen summary={summary} onResetCycle={() => void handleResetCycle()} />
        )}
        {screen === 'telegram' && (
          <TelegramScreen
            summary={summary}
            busy={busyAction}
            onTestTelegram={() => void handleTestTelegram()}
            onCollectAndSend={() => void handleCollectBatch({ sendToTelegram: true })}
          />
        )}
        {screen === 'upload' && (
          <UploadScreen
            batches={summary?.batches || []}
            onUploaded={(updatedBatch) => {
              setSelectedBatchId(updatedBatch.id);
              void loadSummary();
              navigateTo('batch');
            }}
          />
        )}
      </main>

      {/* Dolna nawigacja kciukowa */}
      <nav
        aria-label="Nawigacja główna"
        className="grid h-[60px] shrink-0 grid-cols-4 border-t border-zinc-800/80 bg-[#0d0d10]/95 px-1 backdrop-blur-md"
      >
        {(
          [
            { id: 'menu', label: 'Menu', icon: <Home className="h-5 w-5" /> },
            { id: 'batch', label: 'Paczka', icon: <Package className="h-5 w-5" /> },
            { id: 'categories', label: 'Oferty', icon: <Layers className="h-5 w-5" /> },
            { id: 'drive', label: 'Dysk', icon: <FolderOpen className="h-5 w-5" /> },
          ] as const
        ).map((tab) => {
          const active = screen === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => navigateTo(tab.id)}
              className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
                active ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              <span className={active ? 'text-[#DC143C]' : ''}>{tab.icon}</span>
              <span className="whitespace-nowrap">{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );

  return (
    <div className="min-h-dvh w-full bg-[#121214] text-zinc-100">
      {/* Widok mobilny: pełny ekran 9:16 natywny na telefonie */}
      <div className="flex h-dvh w-full lg:hidden">{phoneShellContent}</div>

      {/* Widok desktopowy: wyśrodkowana ramka telefonu 9:16 + boczny pionowy pasek ikon + inspektor */}
      <div className="hidden min-h-dvh items-center justify-center gap-6 px-8 py-6 lg:flex">
        <div className="flex items-start gap-4">
          {/* Ramka smartfona 9:16 inspirowana załączonym zrzutem */}
          <div className="relative h-[780px] w-[392px] overflow-hidden rounded-[36px] border-[6px] border-[#26262b] bg-[#09090b] shadow-2xl">
            {phoneShellContent}
          </div>

          {/* Pływający pionowy pasek narzędzi po prawej stronie telefonu */}
          <aside
            aria-label="Szybkie sterowanie telefonem"
            className="mt-3 flex flex-col items-center gap-1.5 rounded-full border border-zinc-800 bg-[#1c1c20] p-2 shadow-xl"
          >
            <button
              type="button"
              onClick={handleBack}
              title="Powrót"
              className="flex h-11 w-11 items-center justify-center rounded-full text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => navigateTo('menu')}
              title="Menu Główne"
              className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors ${
                screen === 'menu' ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:bg-zinc-800 hover:text-white'
              }`}
            >
              <Home className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => void loadSummary()}
              title="Odśwież"
              className="flex h-11 w-11 items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-white"
            >
              <RefreshCw className={`h-4 w-4 ${loadingSummary ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => navigateTo('batch')}
              title="Paczka Dnia"
              className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors ${
                screen === 'batch' ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:bg-zinc-800 hover:text-white'
              }`}
            >
              <Package className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => navigateTo('telegram')}
              title="Telegram 12:00"
              className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors ${
                screen === 'telegram' ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:bg-zinc-800 hover:text-white'
              }`}
            >
              <Send className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => navigateTo('upload')}
              title="Dograj Zrzut 9:16"
              className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors ${
                screen === 'upload' ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:bg-zinc-800 hover:text-white'
              }`}
            >
              <Camera className="h-4 w-4" />
            </button>
          </aside>
        </div>

        {/* Panel boczny inspektora na szerokich ekranach */}
        <section className="flex h-[780px] w-[380px] flex-col justify-between rounded-3xl border border-zinc-800/90 bg-[#141418] p-6">
          <div>
            <div className="text-xs text-zinc-400">
              Shorts Media Warehouse <span aria-hidden="true">·</span> Podgląd roboczy
            </div>
            <h2 className="mt-1 text-xl font-bold text-white">
              {selectedAsset ? selectedAsset.bankName : 'Gotowy do paczki o 12:00 PL'}
            </h2>

            {selectedAsset ? (
              <div className="mt-4 flex flex-col gap-3">
                <div className="aspect-[4/3] w-full overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950">
                  <AssetPreviewThumb asset={selectedAsset} className="h-full w-full" />
                </div>
                <div className="text-sm font-semibold text-zinc-100">{selectedAsset.offerName}</div>
                <div className="font-mono-tabular text-xs text-zinc-400">
                  {selectedAsset.fileName} · {selectedAsset.mimeType}
                </div>
                <p className="text-xs leading-relaxed text-zinc-300">{selectedAsset.aiNote}</p>
              </div>
            ) : (
              <div className="mt-5 flex flex-col gap-3 text-xs leading-relaxed text-zinc-400">
                <p>
                  Aplikacja pobiera katalog 15 kategorii ofert z RaportFinansowy24, rozwiązuje przekierowania na docelowe strony banków, klasyfikuje surowe materiały przez Gemini 4 Hydrogen i wysyła paczkę na Telegrama codziennie o 12:00.
                </p>
                <p>
                  Zaznaczasz na telefonie co wyrzucić, a reszta automatycznie trafia na Google Drive pod Twoje Shortsy.
                </p>
              </div>
            )}
          </div>

          <div className="border-t border-zinc-800 pt-4 text-xs text-zinc-400">
            Folder docelowy:{' '}
            <span className="font-mono-tabular text-zinc-200">
              {summary?.integrations.googleDriveFolderId || '10XLTEtkBiJzynNXAvUPqSIb6ZzUr6Bch'}
            </span>
          </div>
        </section>
      </div>

      <ConfirmModal
        open={Boolean(confirmDriveBatch)}
        title="Ponowna wysyłka na Google Drive"
        message={`Paczka ${confirmDriveBatch?.dateLabel || ''} była już wysłana na Dysk. Czy chcesz wgrać zatwierdzone pliki ponownie do folderu paczki?`}
        confirmLabel="Wyślij ponownie"
        onCancel={() => setConfirmDriveBatch(null)}
        onConfirm={() => {
          if (confirmDriveBatch) {
            void executeDriveUpload(confirmDriveBatch.id);
          }
        }}
      />
    </div>
  );
}
