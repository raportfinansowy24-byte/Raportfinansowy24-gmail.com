import React, { useState } from 'react';
import { FileText, Image as ImageIcon } from 'lucide-react';
import { OfferAsset } from '../types';

interface AssetPreviewThumbProps {
  asset: OfferAsset;
  className?: string;
}

export const AssetPreviewThumb: React.FC<AssetPreviewThumbProps> = ({ asset, className = '' }) => {
  const [failed, setFailed] = useState(false);

  const isPdf = asset.mimeType === 'application/pdf' || asset.fileName.toLowerCase().endsWith('.pdf');
  const previewSrc = asset.localUploadFile
    ? `/api/uploads/${encodeURIComponent(asset.localUploadFile)}`
    : `/api/assets/proxy?url=${encodeURIComponent(asset.sourceUrl)}`;

  if (isPdf || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-800 p-3 text-center ${className}`}
      >
        {isPdf ? (
          <FileText className="mb-1.5 h-6 w-6 text-zinc-400" />
        ) : (
          <ImageIcon className="mb-1.5 h-6 w-6 text-zinc-500" />
        )}
        <span className="max-w-full truncate text-[11px] font-medium text-zinc-300">{asset.bankName}</span>
        <span className="mt-0.5 text-[10px] text-zinc-500">{isPdf ? 'Dokument PDF' : asset.kind}</span>
      </div>
    );
  }

  return (
    <img
      src={previewSrc}
      alt={`${asset.bankName} — ${asset.fileName}`}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-contain bg-zinc-950 ${className}`}
      loading="lazy"
    />
  );
};
