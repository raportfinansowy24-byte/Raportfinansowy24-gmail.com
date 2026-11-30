export type AssetKind =
  | 'logo'
  | 'banner'
  | 'hero'
  | 'og_image'
  | 'promo_card'
  | 'screenshot_9_16'
  | 'sheet'
  | 'unknown';

export type AssetDecision = 'pending' | 'kept' | 'discarded';

export type BatchStatus =
  | 'draft'
  | 'sent_to_telegram'
  | 'approved_uploading'
  | 'completed'
  | 'cancelled'
  | 'failed';

export interface CatalogOffer {
  id: string;
  name: string;
  category: string;
  categories?: string[];
  url: string;
  goUrl?: string;
  features?: string[];
  params?: Record<string, string>;
  comment?: string;
}

export interface OfferAsset {
  id: string;
  offerId: string;
  offerName: string;
  category: string;
  bankName: string;
  kind: AssetKind;
  decision: AssetDecision;
  sourceUrl: string;
  localUploadFile?: string;
  mimeType: string;
  fileName: string;
  sizeBytes?: number;
  width?: number;
  height?: number;
  aiScore: number;
  aiNote: string;
  uploadedToDrive?: boolean;
  driveFileId?: string;
  driveWebViewLink?: string;
  telegramMessageId?: number;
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
  status: BatchStatus;
  categoriesIncluded: string[];
  offers: BatchOfferSummary[];
  assets: OfferAsset[];
  telegramSummaryMessageId?: number;
  driveResult?: DriveUploadLog;
  errorMessage?: string;
}

export interface WarehouseState {
  batches: DailyBatch[];
  processedOfferIds: string[];
  driveHistory: DriveUploadLog[];
  lastCatalogSyncAt?: string;
  lastCronRunAt?: string;
}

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
