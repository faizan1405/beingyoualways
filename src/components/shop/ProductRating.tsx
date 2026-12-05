import { Star } from "lucide-react";

export function ProductRating({ summary }: { summary?: { average: number | null; count: number } | undefined }) {
  if (!summary?.count || summary.average == null) return <p className="mt-2 text-xs text-muted-foreground">No Reviews Yet</p>;
  return <div className="mt-2 flex flex-wrap items-center gap-2 text-xs" aria-label={`${summary.average.toFixed(1)} out of 5 from ${summary.count} ratings`}>
    <span className="flex gap-0.5 text-primary" aria-hidden>{Array.from({ length: 5 }, (_, i) => <Star key={i} className={`size-3.5 ${i < Math.round(summary.average ?? 0) ? "fill-primary" : "fill-transparent"}`} />)}</span>
    <span>{summary.average.toFixed(1)} <span className="text-muted-foreground">({summary.count} {summary.count === 1 ? "rating" : "ratings"})</span></span>
  </div>;
}