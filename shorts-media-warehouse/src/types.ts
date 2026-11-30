export type AppScreen = 'menu' | 'batch' | 'categories' | 'drive' | 'telegram' | 'upload';

export interface IntegrationStatus {
  raportApiConfigured: boolean;
  raportApiUrl: string;
  geminiConfigured: boolean;
  telegramConfigured: boolean;
  telegramWebhookSecretSet: boolean;
  googleDriveConfigured: boolean;
  googleDriveFolderId: string;
  serviceAccountEmailPreview: string | null;
  cronSecretSet: boolean;
}

export interface OfferAsset {
  id: string;
  offerId: string;
  offerName: string;
  category: string;
  bankName: string;
  kind: string;
  decision: 'pending' | 'kept' | 'discarded';
  sourceUrl: string;
  localUploadFile?: string;
  mimeType: string;
  fileName: string;
  sizeBytes?: number;
  aiScore: number;
  aiNote: string;
  uploadedToDrive?: boolean;
  driveWebViewLink?: string;
}

export interface BatchOfferSummary {
  offerId: string;
  offerName: string;
  category: string;
  bankName: string;
  partnerUrl: string;
  resolvedLandingUrl?: string;
  campaignActive: boolean;
  httpStatus?: number;
  requiresManualScreenshot: boolean;
  assetsCount: number;
  note?: string;
}

export interface DriveUploadLog {
  batchId: string;
  batchDate: string;
  folderId: string;
  folderUrl: string;
  uploadedCount: number;
  skippedCount: number;
  failedCount: number;
  completedAt: string;
  errors: string[];
}

export interface DailyBatch {
  id: string;
  dateLabel: string;
  createdAt: string;
  trigger: 'cron-1200' | 'manual-ui' | 'api';
  status: 'draft' | 'sent_to_telegram' | 'approved_uploading' | 'completed' | 'cancelled' | 'failed';
  categoriesIncluded: string[];
  offers: BatchOfferSummary[];
  assets: OfferAsset[];
  driveResult?: DriveUploadLog;
  errorMessage?: string;
}

export interface MenuSummaryResponse {
  integrations: IntegrationStatus;
  stats: {
    categoriesCount: number;
    batchesCount: number;
    processedOffersCount: number;
    driveUploadsCount: number;
    latestBatchId: string | null;
    latestBatchStatus: string | null;
    latestBatchDate: string | null;
    latestBatchAssetsCount: number;
    lastCatalogSyncAt: string | null;
    lastCronRunAt: string | null;
  };
  batches: DailyBatch[];
  driveHistory: DriveUploadLog[];
}

export interface CatalogOfferItem {
  id: string;
  name: string;
  category: string;
  categories?: string[];
  url: string;
  goUrl?: string;
  features?: string[];
  comment?: string;
  processedInCycle?: boolean;
}

export interface CatalogApiResponse {
  total: number;
  categoriesCount: number;
  categories: string[];
  fetchedAt: string;
  sourceMode: string;
  offers: CatalogOfferItem[];
}
