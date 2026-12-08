import { Star } from "lucide-react";

const PREVIEW_COUNTS = [19, 29, 34, 45, 56, 60, 69, 78, 86] as const;
const PREVIEW_RATINGS = [4.0, 4.5, 5.0] as const;

function hashSeed(seed?: string): number {
  if (!seed) return 0;
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return hash;
}

function getPreviewCount(seed?: string): number {
  return PREVIEW_COUNTS[hashSeed(seed) % PREVIEW_COUNTS.length];
}

function getPreviewRating(seed?: string): number {
  return PREVIEW_RATINGS[hashSeed(seed ? `${seed}:rating` : undefined) % PREVIEW_RATINGS.length];
}

export function ProductRating({
  summary,
  productId,
  slug,
}: {
  summary?: { average: number | null; count: number } | undefined;
  productId?: string;
  slug?: string;
}) {
  const rated = Boolean(summary && summary.count > 0 && summary.average != null);
  const average = rated ? Math.min(5, Math.max(0, summary?.average ?? 0)) : getPreviewRating(productId ?? slug);
  const displayCount = rated ? summary!.count : getPreviewCount(productId ?? slug);

  return (
    <div
      className="mt-2 flex min-h-5 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-primary"
      aria-label={
        rated
          ? `${average.toFixed(1)} out of 5 from ${displayCount} ratings`
          : `Design preview: ${average.toFixed(1)} out of 5 from ${displayCount} sample ratings`
      }
    >
      <span className="flex shrink-0 items-center gap-0.5" aria-hidden>
        {Array.from({ length: 5 }, (_, i) => {
          const fill = Math.min(1, Math.max(0, average - i));
          return (
            <span key={i} className="relative block size-3.5 shrink-0">
              <Star className="absolute inset-0 size-3.5" />
              <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
                <Star className="size-3.5 max-w-none fill-primary" />
              </span>
            </span>
          );
        })}
      </span>
      <span className="text-muted-foreground">
        {rated
          ? `${average.toFixed(1)}/5 (${displayCount} ratings)`
          : `${average.toFixed(1)}/5 (${displayCount} · Preview)`}
      </span>
    </div>
  );
}