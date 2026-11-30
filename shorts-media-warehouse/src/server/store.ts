import fs from 'fs/promises';
import path from 'path';
import { DailyBatch, DriveUploadLog, OfferAsset, WarehouseState } from './types.js';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const STATE_FILE = path.join(DATA_DIR, 'warehouse-state.json');

const DEFAULT_STATE: WarehouseState = {
  batches: [],
  processedOfferIds: [],
  driveHistory: [],
};

let cachedState: WarehouseState | null = null;
let writeQueue: Promise<void> = Promise.resolve();

async function ensureDirs(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.mkdir(UPLOADS_DIR, { recursive: true });
}

export function getUploadsDir(): string {
  return UPLOADS_DIR;
}

export async function loadState(): Promise<WarehouseState> {
  if (cachedState) return cachedState;
  await ensureDirs();
  try {
    const raw = await fs.readFile(STATE_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<WarehouseState>;
    cachedState = {
      batches: Array.isArray(parsed.batches) ? parsed.batches : [],
      processedOfferIds: Array.isArray(parsed.processedOfferIds) ? parsed.processedOfferIds : [],
      driveHistory: Array.isArray(parsed.driveHistory) ? parsed.driveHistory : [],
      lastCatalogSyncAt: parsed.lastCatalogSyncAt,
      lastCronRunAt: parsed.lastCronRunAt,
    };
  } catch {
    cachedState = { ...DEFAULT_STATE, batches: [], processedOfferIds: [], driveHistory: [] };
  }
  return cachedState;
}

export async function saveState(nextState: WarehouseState): Promise<WarehouseState> {
  cachedState = nextState;
  writeQueue = writeQueue.then(async () => {
    await ensureDirs();
    const tmpFile = `${STATE_FILE}.tmp`;
    await fs.writeFile(tmpFile, JSON.stringify(nextState, null, 2), 'utf-8');
    await fs.rename(tmpFile, STATE_FILE);
  });
  await writeQueue;
  return nextState;
}

export async function upsertBatch(batch: DailyBatch): Promise<DailyBatch> {
  const state = await loadState();
  const idx = state.batches.findIndex((b) => b.id === batch.id);
  if (idx >= 0) {
    state.batches[idx] = batch;
  } else {
    state.batches.unshift(batch);
  }
  if (state.batches.length > 45) {
    state.batches = state.batches.slice(0, 45);
  }
  await saveState(state);
  return batch;
}

export async function getBatchById(batchId: string): Promise<DailyBatch | undefined> {
  const state = await loadState();
  return state.batches.find((b) => b.id === batchId);
}

export async function updateAssetDecision(
  batchId: string,
  assetId: string,
  decision: 'kept' | 'discarded'
): Promise<{ batch: DailyBatch; asset: OfferAsset } | null> {
  const state = await loadState();
  const batch = state.batches.find((b) => b.id === batchId);
  if (!batch) return null;

  const asset = batch.assets.find((a) => a.id === assetId);
  if (!asset) return null;

  asset.decision = decision;
  await saveState(state);
  return { batch, asset };
}

export async function markOffersProcessed(offerIds: string[]): Promise<void> {
  const state = await loadState();
  const set = new Set(state.processedOfferIds);
  for (const id of offerIds) {
    set.add(id);
  }
  state.processedOfferIds = Array.from(set);
  await saveState(state);
}

export async function resetProcessedCycle(): Promise<void> {
  const state = await loadState();
  state.processedOfferIds = [];
  await saveState(state);
}

export async function recordDriveHistory(log: DriveUploadLog): Promise<void> {
  const state = await loadState();
  state.driveHistory.unshift(log);
  if (state.driveHistory.length > 60) {
    state.driveHistory = state.driveHistory.slice(0, 60);
  }
  await saveState(state);
}
