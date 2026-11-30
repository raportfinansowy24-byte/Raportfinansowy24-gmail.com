import React, { useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  ChevronRight,
  Clock,
  ExternalLink,
  FolderOpen,
  Layers,
  Loader2,
  Package,
  RefreshCw,
  Send,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  AppScreen,
  CatalogApiResponse,
  DailyBatch,
  MenuSummaryResponse,
  OfferAsset,
} from '../types';
import { AssetPreviewThumb } from './AssetPreviewThumb';

interface MenuScreenProps {
  summary: MenuSummaryResponse | null;
  loading: boolean;
  collecting: boolean;
  onNavigate: (screen: AppScreen) => void;
  onCollectNow: () => void;
}

export const MenuScreen: React.FC<MenuScreenProps> = ({
  summary,
  loading,
  collecting,
  onNavigate,
  onCollectNow,
}) => {
  const stats = summary?.stats;

  const menuItems: Array<{
    id: AppScreen;
    title: string;
    subtitle: string;
    metric: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'batch',
      title: 'Paczka Dnia (12:00)',
      subtitle: stats?.latestBatchDate
        ? `Ostatnia z ${stats.latestBatchDate} · ${stats.latestBatchStatus || 'gotowa'}`
        : 'Brak wygenerowanej paczki',
      metric: stats ? `${stats.latestBatchAssetsCount} plik.` : '0',
      icon: <Package className="h-5 w-5 text-zinc-100" />,
    },
    {
      id: 'categories',
      title: 'Kategorie Ofert',
      subtitle: 'Katalog RaportFinansowy24 · wszystkie nisze',
      metric: stats ? `${stats.categoriesCount} kat.` : '15 kat.',
      icon: <Layers className="h-5 w-5 text-zinc-100" />,
    },
    {
      id: 'drive',
      title: 'Magazyn Google Drive',
      subtitle: 'Zapisane foldery pod Twoje Shortsy',
      metric: stats ? `${stats.driveUploadsCount} wysł.` : '0 wysł.',
      icon: <FolderOpen className="h-5 w-5 text-zinc-100" />,
    },
    {
      id: 'telegram',
      title: 'Telegram i Harmonogram',
      subtitle: 'Akceptacja na telefonie o 12:00 PL',
      metric: summary?.integrations.telegramConfigured ? 'Aktywny' : 'Konfig.',
      icon: <Send className="h-5 w-5 text-zinc-100" />,
    },
    {
      id: 'upload',
      title: 'Dograj Zrzut 9:16',
      subtitle: 'Ręczne zrzuty dla stron banków z blokadą',
      metric: 'MCP / PNG',
      icon: <Camera className="h-5 w-5 text-zinc-100" />,
    },
  ];

  return (
    <div className="flex flex-col gap-5 px-4 pb-6 pt-3">
      <div>
        <p className="text-xs text-zinc-400">
          Magazyn Shortsów <span aria-hidden="true">·</span> 12:00 PL
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-white [text-wrap:balance]">
          Menu Główne
        </h1>
      </div>

      {/* Zwarty pasek statystyk bez pigułek */}
      <div className="grid grid-cols-3 gap-2 rounded-2xl border border-zinc-800/90 bg-[#141418] p-3">
        <div>
          <div className="text-[11px] text-zinc-400">Paczki</div>
          <div className="font-mono-tabular mt-0.5 text-lg font-semibold text-white">
            {loading ? '—' : stats?.batchesCount ?? 0}
          </div>
        </div>
        <div className="border-l border-zinc-800 pl-3">
          <div className="text-[11px] text-zinc-400">Przerobione</div>
          <div className="font-mono-tabular mt-0.5 text-lg font-semibold text-white">
            {loading ? '—' : stats?.processedOffersCount ?? 0}
          </div>
        </div>
        <div className="border-l border-zinc-800 pl-3">
          <div className="text-[11px] text-zinc-400">Na Dysku</div>
          <div className="font-mono-tabular mt-0.5 text-lg font-semibold text-white">
            {loading ? '—' : stats?.driveUploadsCount ?? 0}
          </div>
        </div>
      </div>

      {/* Lista kafelków Menu */}
      <div className="flex flex-col gap-2.5">
        {menuItems.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onNavigate(item.id)}
            className="flex min-h-[68px] w-full items-center gap-3.5 rounded-2xl border border-zinc-800/80 bg-[#141418] px-3.5 py-3 text-left transition-colors hover:border-zinc-700 hover:bg-[#19191f] active:scale-[0.99]"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900">
              {item.icon}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold text-zinc-100">{item.title}</div>
              <div className="mt-0.5 truncate text-xs text-zinc-400">{item.subtitle}</div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <span className="font-mono-tabular text-xs font-medium text-zinc-300">
                {item.metric}
              </span>
              <ChevronRight className="h-4 w-4 text-zinc-500" />
            </div>
          </button>
        ))}
      </div>

      {/* Główny przycisk akcji w strefie kciuka */}
      <button
        type="button"
        onClick={onCollectNow}
        disabled={collecting}
        className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#DC143C] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#b81132] disabled:opacity-60 whitespace-nowrap"
      >
        {collecting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Zbieram paczkę ofert...
          </>
        ) : (
          <>
            <RefreshCw className="h-4 w-4" />
            Zbierz paczkę dnia teraz
          </>
        )}
      </button>
    </div>
  );
};

interface BatchScreenProps {
  batches: DailyBatch[];
  selectedBatchId: string | null;
  selectedAsset: OfferAsset | null;
  busyAction: string | null;
  onSelectBatch: (id: string) => void;
  onSelectAsset: (asset: OfferAsset) => void;
  onToggleDecision: (batchId: string, assetId: string, decision: 'kept' | 'discarded') => void;
  onSendTelegram: (batchId: string) => void;
  onApproveDrive: (batch: DailyBatch) => void;
  onCollectNow: () => void;
}

export const BatchScreen: React.FC<BatchScreenProps> = ({
  batches,
  selectedBatchId,
  selectedAsset,
  busyAction,
  onSelectBatch,
  onSelectAsset,
  onToggleDecision,
  onSendTelegram,
  onApproveDrive,
  onCollectNow,
}) => {
  const [filterDecision, setFilterDecision] = useState<'all' | 'kept' | 'discarded'>('all');

  const activeBatch = useMemo(() => {
    if (batches.length === 0) return null;
    return batches.find((b) => b.id === selectedBatchId) || batches[0];
  }, [batches, selectedBatchId]);

  const visibleAssets = useMemo(() => {
    if (!activeBatch) return [];
    if (filterDecision === 'all') return activeBatch.assets;
    if (filterDecision === 'discarded') {
      return activeBatch.assets.filter((a) => a.decision === 'discarded');
    }
    return activeBatch.assets.filter((a) => a.decision !== 'discarded');
  }, [activeBatch, filterDecision]);

  if (!activeBatch) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 px-5 py-16 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-zinc-800 bg-[#141418]">
          <Package className="h-6 w-6 text-zinc-400" />
        </div>
        <div>
          <h2 className="text-base font-semibold text-white">Brak paczek dziennych</h2>
          <p className="mt-1 text-xs leading-relaxed text-zinc-400">
            Uruchom pierwszą paczkę teraz lub poczekaj na harmonogram GitHub Actions o 12:00 PL.
          </p>
        </div>
        <button
          type="button"
          onClick={onCollectNow}
          disabled={busyAction === 'collect'}
          className="min-h-[44px] rounded-xl bg-[#DC143C] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#b81132] whitespace-nowrap"
        >
          {busyAction === 'collect' ? 'Zbieranie...' : 'Zbierz pierwszą paczkę'}
        </button>
      </div>
    );
  }

  const keptCount = activeBatch.assets.filter((a) => a.decision !== 'discarded').length;
  const discardedCount = activeBatch.assets.length - keptCount;

  return (
    <div className="flex flex-col gap-3.5 px-4 pb-6 pt-3">
      {/* Wybór paczki jeśli jest więcej */}
      {batches.length > 1 && (
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {batches.slice(0, 6).map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => onSelectBatch(b.id)}
              className={`min-h-[36px] shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                b.id === activeBatch.id
                  ? 'bg-zinc-100 text-zinc-950'
                  : 'border border-zinc-800 bg-[#141418] text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {b.dateLabel}
            </button>
          ))}
        </div>
      )}

      {/* Podsumowanie paczki */}
      <div className="rounded-2xl border border-zinc-800 bg-[#141418] p-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="text-sm font-semibold text-white">Paczka {activeBatch.dateLabel}</div>
          <span className="font-mono-tabular text-xs text-zinc-400">
            {activeBatch.status}
          </span>
        </div>
        <div className="mt-1 text-xs text-zinc-400">
          {activeBatch.offers.length} ofert <span aria-hidden="true">·</span>{' '}
          <span className="font-mono-tabular text-zinc-200">{keptCount} zostaje</span>{' '}
          <span aria-hidden="true">·</span>{' '}
          <span className="font-mono-tabular text-zinc-500">{discardedCount} wyrzuconych</span>
        </div>
        {activeBatch.errorMessage && (
          <p className="mt-2 rounded-lg border border-amber-500/30 bg-amber-950/30 px-2.5 py-1.5 text-[11px] text-amber-200">
            {activeBatch.errorMessage}
          </p>
        )}
      </div>

      {/* Filtry */}
      <div className="grid grid-cols-3 gap-1 rounded-xl bg-[#141418] p-1 border border-zinc-800/80">
        {(
          [
            { id: 'all', label: `Wszystkie (${activeBatch.assets.length})` },
            { id: 'kept', label: `Zostają (${keptCount})` },
            { id: 'discarded', label: `Wyrzuć (${discardedCount})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilterDecision(tab.id)}
            className={`min-h-[36px] rounded-lg px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
              filterDecision === tab.id
                ? 'bg-zinc-800 text-white'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Karty materiałów */}
      <div className="flex flex-col gap-3">
        {visibleAssets.map((asset) => {
          const isDiscarded = asset.decision === 'discarded';
          const isSelected = selectedAsset?.id === asset.id;
          return (
            <div
              key={asset.id}
              onClick={() => onSelectAsset(asset)}
              className={`cursor-pointer overflow-hidden rounded-2xl border transition-colors ${
                isSelected
                  ? 'border-zinc-500 bg-[#1a1a20]'
                  : 'border-zinc-800/90 bg-[#141418]'
              } ${isDiscarded ? 'opacity-55' : ''}`}
            >
              <div className="relative aspect-[16/10] w-full bg-zinc-950">
                <AssetPreviewThumb asset={asset} className="h-full w-full" />
              </div>

              <div className="p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-white">{asset.bankName}</div>
                    <div className="mt-0.5 truncate text-[11px] text-zinc-400">{asset.offerName}</div>
                  </div>
                  <span className="font-mono-tabular shrink-0 text-[11px] text-zinc-400">
                    {asset.sizeBytes ? `${Math.round(asset.sizeBytes / 1024)} KB` : asset.kind}
                  </span>
                </div>

                <div className="mt-1.5 truncate text-[11px] text-zinc-500">
                  {asset.kind} <span aria-hidden="true">·</span> {asset.fileName}
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleDecision(activeBatch.id, asset.id, 'discarded');
                    }}
                    className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap ${
                      isDiscarded
                        ? 'border-rose-500/50 bg-rose-950/40 text-rose-200'
                        : 'border-zinc-800 bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
                    }`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {isDiscarded ? 'Odrzucony' : 'Wyrzuć'}
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleDecision(activeBatch.id, asset.id, 'kept');
                    }}
                    className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap ${
                      !isDiscarded
                        ? 'border-emerald-500/40 bg-emerald-950/35 text-emerald-200'
                        : 'border-zinc-800 bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" />
                    Zostaje
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Akcje wysyłki paczki */}
      <div className="flex flex-col gap-2 pt-1">
        <button
          type="button"
          onClick={() => onSendTelegram(activeBatch.id)}
          disabled={Boolean(busyAction) || activeBatch.assets.length === 0}
          className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2.5 text-xs font-semibold text-zinc-100 transition-colors hover:bg-zinc-800 disabled:opacity-50 whitespace-nowrap"
        >
          <Send className="h-4 w-4" />
          {busyAction === 'telegram' ? 'Wysyłanie na Telegrama...' : 'Wyślij paczkę na Telegrama'}
        </button>

        <button
          type="button"
          onClick={() => onApproveDrive(activeBatch)}
          disabled={Boolean(busyAction) || keptCount === 0}
          className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#DC143C] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#b81132] disabled:opacity-50 whitespace-nowrap"
        >
          <Upload className="h-4 w-4" />
          {busyAction === 'drive'
            ? 'Zapisuję na Google Drive...'
            : `Wyślij zatwierdzone (${keptCount}) na Drive`}
        </button>
      </div>
    </div>
  );
};

interface CategoriesScreenProps {
  catalog: CatalogApiResponse | null;
  loading: boolean;
  busyCategory: string | null;
  onRefresh: () => void;
  onCollectCategory: (category: string) => void;
  onCollectOffer: (offerId: string) => void;
}

export const CategoriesScreen: React.FC<CategoriesScreenProps> = ({
  catalog,
  loading,
  busyCategory,
  onRefresh,
  onCollectCategory,
  onCollectOffer,
}) => {
  const [activeCategory, setActiveCategory] = useState<string>('all');

  const categories = catalog?.categories || [];
  const filteredOffers = useMemo(() => {
    if (!catalog) return [];
    if (activeCategory === 'all') return catalog.offers;
    return catalog.offers.filter(
      (o) => o.category === activeCategory || o.categories?.includes(activeCategory)
    );
  }, [catalog, activeCategory]);

  return (
    <div className="flex flex-col gap-3.5 px-4 pb-6 pt-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-white">Katalog 15 Kategorii</h2>
          <p className="font-mono-tabular text-xs text-zinc-400">
            {catalog ? `${catalog.total} ofert · ${catalog.sourceMode}` : 'Łączenie z API...'}
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-zinc-800 bg-[#141418] text-zinc-300 hover:bg-zinc-800"
          aria-label="Odśwież katalog ofert"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Poziome zakładki kategorii */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
        <button
          type="button"
          onClick={() => setActiveCategory('all')}
          className={`min-h-[38px] shrink-0 rounded-xl px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
            activeCategory === 'all'
              ? 'bg-zinc-100 text-zinc-950'
              : 'border border-zinc-800 bg-[#141418] text-zinc-400 hover:text-zinc-200'
          }`}
        >
          Wszystkie
        </button>
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setActiveCategory(cat)}
            className={`min-h-[38px] shrink-0 rounded-xl px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              activeCategory === cat
                ? 'bg-zinc-100 text-zinc-950'
                : 'border border-zinc-800 bg-[#141418] text-zinc-400 hover:text-zinc-200'
            }`}
          >
            {cat.replace(/-/g, ' ')}
          </button>
        ))}
      </div>

      {activeCategory !== 'all' && (
        <button
          type="button"
          onClick={() => onCollectCategory(activeCategory)}
          disabled={Boolean(busyCategory)}
          className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#DC143C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#b81132] disabled:opacity-50 whitespace-nowrap"
        >
          {busyCategory === activeCategory ? 'Zbieram kategorię...' : `Zbierz paczkę z: ${activeCategory}`}
        </button>
      )}

      {loading && !catalog ? (
        <div className="py-10 text-center text-xs text-zinc-400">Pobieranie ofert z RaportFinansowy24...</div>
      ) : (
        <div className="flex flex-col gap-2">
          {filteredOffers.slice(0, 35).map((offer) => (
            <div
              key={offer.id}
              className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-800/80 bg-[#141418] p-3"
            >
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-semibold text-zinc-100">{offer.name}</div>
                <div className="mt-0.5 truncate text-[11px] text-zinc-500">
                  {offer.category}
                  {offer.processedInCycle ? ' · już wysłana w cyklu' : ''}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onCollectOffer(offer.id)}
                disabled={Boolean(busyCategory)}
                className="min-h-[40px] shrink-0 rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-[11px] font-medium text-zinc-200 hover:bg-zinc-800 disabled:opacity-50 whitespace-nowrap"
              >
                Pobierz
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

interface DriveScreenProps {
  summary: MenuSummaryResponse | null;
  onResetCycle: () => void;
}

export const DriveScreen: React.FC<DriveScreenProps> = ({ summary, onResetCycle }) => {
  const folderId = summary?.integrations.googleDriveFolderId || '10XLTEtkBiJzynNXAvUPqSIb6ZzUr6Bch';
  const folderUrl = `https://drive.google.com/drive/folders/${folderId}`;

  return (
    <div className="flex flex-col gap-4 px-4 pb-6 pt-3">
      <div className="rounded-2xl border border-zinc-800 bg-[#141418] p-4">
        <div className="text-xs text-zinc-400">Docelowy magazyn Google Drive</div>
        <div className="font-mono-tabular mt-1 break-all text-xs font-medium text-zinc-200">
          {folderId}
        </div>
        <div className="mt-2 text-xs text-zinc-400">
          Service Account:{' '}
          <span className="font-mono-tabular text-zinc-200">
            {summary?.integrations.googleDriveConfigured
              ? summary.integrations.serviceAccountEmailPreview || 'Skonfigurowane'
              : 'Brak konfiguracji w sekretach'}
          </span>
        </div>
        <a
          href={folderUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#DC143C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#b81132] whitespace-nowrap"
        >
          <ExternalLink className="h-4 w-4" />
          Otwórz folder na Google Drive
        </a>
      </div>

      <div>
        <h3 className="mb-2 text-xs font-semibold text-zinc-300">Historia zapisanych paczek</h3>
        {!summary || summary.driveHistory.length === 0 ? (
          <div className="rounded-2xl border border-zinc-800/80 bg-[#141418] p-4 text-xs text-zinc-400">
            Brak zakończonych wysyłek na Google Drive. Zatwierdź paczkę na Telegramie lub z widoku Paczka Dnia.
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {summary.driveHistory.map((log, idx) => (
              <a
                key={`${log.batchId}-${idx}`}
                href={log.folderUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-[#141418] p-3 hover:border-zinc-700"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-white">Paczka {log.batchDate}</div>
                  <div className="font-mono-tabular mt-0.5 text-[11px] text-zinc-400">
                    {log.uploadedCount} wgranych · {log.skippedCount} odrzuconych
                  </div>
                </div>
                <ExternalLink className="h-4 w-4 shrink-0 text-zinc-400" />
              </a>
            ))}
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={onResetCycle}
        className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-zinc-800 bg-[#141418] px-4 py-2 text-xs font-medium text-zinc-300 hover:bg-zinc-800 whitespace-nowrap"
      >
        <RefreshCw className="h-3.5 w-3.5" />
        Resetuj cykl przerobionych ofert ({summary?.stats.processedOffersCount ?? 0})
      </button>
    </div>
  );
};

interface TelegramScreenProps {
  summary: MenuSummaryResponse | null;
  busy: string | null;
  onTestTelegram: () => void;
  onCollectAndSend: () => void;
}

export const TelegramScreen: React.FC<TelegramScreenProps> = ({
  summary,
  busy,
  onTestTelegram,
  onCollectAndSend,
}) => {
  const integ = summary?.integrations;
  const rows = [
    {
      label: 'RaportFinansowy24 API',
      ok: Boolean(integ?.raportApiConfigured),
      detail: integ?.raportApiConfigured ? 'Połączono z katalogiem ofert' : 'Brak adresu API',
    },
    {
      label: 'Gemini 4 Hydrogen AI',
      ok: Boolean(integ?.geminiConfigured),
      detail: integ?.geminiConfigured ? 'Klucz po stronie serwera' : 'Fallback bez AI',
    },
    {
      label: 'Telegram Bot & Chat ID',
      ok: Boolean(integ?.telegramConfigured),
      detail: integ?.telegramConfigured ? 'Gotowy do wysyłki kart' : 'Uzupełnij w sekretach',
    },
    {
      label: 'Sekret Webhooka Telegrama',
      ok: Boolean(integ?.telegramWebhookSecretSet),
      detail: integ?.telegramWebhookSecretSet ? 'Weryfikacja aktywna' : 'Zalecany w produkcji',
    },
    {
      label: 'Harmonogram 12:00 PL (CRON)',
      ok: Boolean(integ?.cronSecretSet),
      detail: integ?.cronSecretSet ? 'Zabezpieczony CRON_SECRET' : 'Uzupełnij CRON_SECRET',
    },
  ];

  return (
    <div className="flex flex-col gap-4 px-4 pb-6 pt-3">
      <div className="rounded-2xl border border-zinc-800 bg-[#141418] p-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-white">
          <Clock className="h-4 w-4 text-zinc-400" />
          Codzienna paczka o 12:00 czasu polskiego
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
          GitHub Actions wybudza aplikację codziennie o 12:00 PL, wysyła podglądy na Twój czat Telegrama z przyciskami Wyrzuć / Zostaw, a po kliknięciu Zatwierdź wgrywa resztę na Google Drive.
        </p>
      </div>

      <div className="divide-y divide-zinc-800/80 rounded-2xl border border-zinc-800 bg-[#141418]">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center justify-between gap-3 px-3.5 py-3">
            <div className="min-w-0">
              <div className="truncate text-xs font-medium text-zinc-100">{r.label}</div>
              <div className="mt-0.5 truncate text-[11px] text-zinc-400">{r.detail}</div>
            </div>
            <span
              className={`shrink-0 text-xs font-medium ${
                r.ok ? 'text-emerald-400' : 'text-amber-400'
              }`}
            >
              {r.ok ? 'OK' : 'Brak'}
            </span>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={onTestTelegram}
          disabled={Boolean(busy)}
          className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2 text-xs font-semibold text-zinc-100 hover:bg-zinc-800 disabled:opacity-50 whitespace-nowrap"
        >
          <Send className="h-4 w-4" />
          {busy === 'test-tg' ? 'Wysyłanie testu...' : 'Wyślij testową wiadomość na Telegrama'}
        </button>

        <button
          type="button"
          onClick={onCollectAndSend}
          disabled={Boolean(busy)}
          className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#DC143C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#b81132] disabled:opacity-50 whitespace-nowrap"
        >
          <RefreshCw className="h-4 w-4" />
          {busy === 'collect' ? 'Zbieram i wysyłam...' : 'Uruchom paczkę 12:00 i wyślij teraz'}
        </button>
      </div>
    </div>
  );
};

interface UploadScreenProps {
  batches: DailyBatch[];
  onUploaded: (batch: DailyBatch) => void;
}

export const UploadScreen: React.FC<UploadScreenProps> = ({ batches, onUploaded }) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [bankName, setBankName] = useState('PKO Bank Polski');
  const [offerName, setOfferName] = useState('Zrzut oferty 9:16');
  const [category, setCategory] = useState('konta-osobiste');
  const [uploading, setUploading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setStatusMsg(null);

    try {
      const dataBase64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Błąd odczytu pliku'));
        reader.readAsDataURL(file);
      });

      const res = await fetch('/api/screenshots/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          batchId: batches[0]?.id,
          bankName,
          offerName,
          category,
          fileName: file.name,
          mimeType: file.type || 'image/png',
          dataBase64,
        }),
      });

      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        throw new Error(err.error || 'Błąd zapisu zrzutu');
      }

      const data = (await res.json()) as { batch: DailyBatch };
      setStatusMsg('Zrzut 9:16 dodany do bieżącej paczki.');
      onUploaded(data.batch);
    } catch (err) {
      setStatusMsg((err as Error).message);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="flex flex-col gap-3.5 px-4 pb-6 pt-3">
      <div className="rounded-2xl border border-zinc-800 bg-[#141418] p-4">
        <h2 className="text-sm font-semibold text-white">Dograj zrzut ekranu 9:16</h2>
        <p className="mt-1 text-xs leading-relaxed text-zinc-400">
          Dla banków blokujących automatyczne crawlery możesz wgrać własny zrzut PNG/JPG z telefonu albo wysłać go przez API z zewnętrznego agenta MCP.
        </p>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-zinc-800 bg-[#141418] p-4">
        <label className="flex flex-col gap-1 text-xs text-zinc-300">
          Bank / Partner
          <input
            type="text"
            value={bankName}
            onChange={(e) => setBankName(e.target.value)}
            className="min-h-[42px] rounded-xl border border-zinc-800 bg-zinc-950 px-3 text-xs text-white outline-none focus:border-zinc-500"
          />
        </label>

        <label className="flex flex-col gap-1 text-xs text-zinc-300">
          Nazwa oferty
          <input
            type="text"
            value={offerName}
            onChange={(e) => setOfferName(e.target.value)}
            className="min-h-[42px] rounded-xl border border-zinc-800 bg-zinc-950 px-3 text-xs text-white outline-none focus:border-zinc-500"
          />
        </label>

        <label className="flex flex-col gap-1 text-xs text-zinc-300">
          Kategoria
          <input
            type="text"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="min-h-[42px] rounded-xl border border-zinc-800 bg-zinc-950 px-3 text-xs text-white outline-none focus:border-zinc-500"
          />
        </label>

        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={handleFileChange}
          className="hidden"
        />

        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          className="mt-1 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#DC143C] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#b81132] disabled:opacity-50 whitespace-nowrap"
        >
          <Camera className="h-4 w-4" />
          {uploading ? 'Wgrywanie pliku...' : 'Wybierz obraz 9:16 z urządzenia'}
        </button>

        {statusMsg && (
          <p className="text-xs text-zinc-300">{statusMsg}</p>
        )}
      </div>
    </div>
  );
};
