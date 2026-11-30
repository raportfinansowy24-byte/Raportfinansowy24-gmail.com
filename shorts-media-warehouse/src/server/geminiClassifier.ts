import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { AssetKind, OfferAsset } from './types.js';

interface ClassifiedEntry {
  id: string;
  keep: boolean;
  kind: AssetKind;
  suggestedFileName: string;
  score: number;
  reason: string;
}

function sanitizeFilename(raw: string, fallback: string): string {
  const cleaned = raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9._-]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned.length >= 5 ? cleaned : fallback;
}

export async function classifyAssetsWithGemini(assets: OfferAsset[]): Promise<OfferAsset[]> {
  if (assets.length === 0) return assets;

  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    return assets.map((asset) => ({
      ...asset,
      decision: 'kept',
    }));
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const compactInput = assets.map((a) => ({
      id: a.id,
      bankName: a.bankName,
      offerName: a.offerName,
      category: a.category,
      hintKind: a.kind,
      mimeType: a.mimeType,
      sizeBytes: a.sizeBytes || 0,
      sourceUrl: a.sourceUrl,
      context: a.aiNote,
    }));

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Przeanalizuj poniższą listę wykrytych plików ze stron banków i ofert finansowych.
Twoje zadanie: wytypować czyste, przydatne materiały wizualne do montażu pionowych filmów YouTube Shorts (loga banków, bannery promocyjne, obrazy hero, og:image, karty produktu, regulaminy PDF) oraz odrzucić zbędne techniczne ikony UI, cookie-bannery i piksele.
Dla każdego elementu zwróć zwięzły polski opis zastosowania oraz czystą nazwę pliku z rozszerzeniem pasującym do mimeType.

Dane wejściowe:
${JSON.stringify(compactInput)}`,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              keep: { type: Type.BOOLEAN },
              kind: {
                type: Type.STRING,
                description: 'Jedna z wartości: logo, banner, hero, og_image, promo_card, sheet, unknown',
              },
              suggestedFileName: { type: Type.STRING },
              score: { type: Type.INTEGER },
              reason: { type: Type.STRING },
            },
            required: ['id', 'keep', 'kind', 'suggestedFileName', 'score', 'reason'],
          },
        },
      },
    });

    const rawText = (response.text ?? '[]').trim();
    const classified = JSON.parse(rawText) as ClassifiedEntry[];
    const byId = new Map(classified.map((c) => [c.id, c]));

    const allowedKinds = new Set<AssetKind>([
      'logo',
      'banner',
      'hero',
      'og_image',
      'promo_card',
      'screenshot_9_16',
      'sheet',
      'unknown',
    ]);

    return assets
      .map((asset) => {
        const entry = byId.get(asset.id);
        if (!entry) return { ...asset, decision: 'kept' as const };
        const nextKind = allowedKinds.has(entry.kind) ? entry.kind : asset.kind;
        return {
          ...asset,
          kind: nextKind,
          fileName: sanitizeFilename(entry.suggestedFileName, asset.fileName),
          aiScore: Math.max(0, Math.min(100, entry.score)),
          aiNote: entry.reason || asset.aiNote,
          decision: entry.keep ? ('kept' as const) : ('discarded' as const),
        };
      })
      .filter((asset) => asset.decision !== 'discarded' || asset.aiScore >= 35);
  } catch (err) {
    console.warn('[GeminiClassifier] Fallback klasyfikacji:', (err as Error).message);
    return assets.map((asset) => ({
      ...asset,
      decision: 'kept',
    }));
  }
}
