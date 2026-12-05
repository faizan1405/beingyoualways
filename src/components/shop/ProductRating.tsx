import { Star } from "lucide-react";

export function ProductRating({ summary }: { summary?: { average: number | null; count: number } | undefined }) {
  const rated = Boolean(summary && summary.count > 0 && summary.average != null);
  const average = rated ? Math.min(5, Math.max(0, summary?.average ?? 0)) : 0;
  return <div className="mt-2 flex min-h-5 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-primary" aria-label={rated ? `${average.toFixed(1)} out of 5 from ${summary?.count} ratings` : "No reviews yet"}>
    <span className="flex shrink-0 items-center gap-0.5" aria-hidden>
      {Array.from({ length: 5 }, (_, i) => {
        const fill = Math.min(1, Math.max(0, average - i));
        return <span key={i} className="relative block size-3.5 shrink-0">
          <Star className="absolute inset-0 size-3.5" />
          <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${fill * 100}%` }}><Star className="size-3.5 max-w-none fill-primary" /></span>
        </span>;
      })}
    </span>
    <span className="text-muted-foreground">{rated ? `${average.toFixed(1)}/5 (${summary?.count} ratings)` : "Unrated"}</span>
  </div>;
}