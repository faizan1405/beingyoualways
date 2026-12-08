import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useShop } from "@/lib/shop-store";
import { inr } from "@/lib/format";
import type { Product } from "@/lib/types";
import { productService } from "@/services/productService";
import { ProductRating } from "./ProductRating";

export function BagRecommendations() {
  const { lines, add } = useShop();
  const [list, setList] = useState<Product[]>([]);
  const key = lines.map((l) => l.productId).join(",");
  useEffect(() => {
    let stale = false;
    void productService.complements(key.split(",").filter(Boolean)).then((r) => { if (!stale) setList(r); }).catch(() => { if (!stale) setList([]); });
    return () => { stale = true; };
  }, [key]);
  if (!list.length) return null;
  return <section className="mt-8 border-t border-border pt-6" aria-label="Complete your routine">
    <h2 className="text-2xl">Complete your routine</h2>
    <div className="mt-4 grid gap-4 sm:grid-cols-2">
      {list.map((p) => { const v = p.variants[0]; if (!v) return null; return <article key={p.id} className="flex min-w-0 items-center gap-3">
        <Link to="/product/$slug" params={{ slug: p.slug }} className="size-20 shrink-0 overflow-hidden rounded-md bg-studio"><img src={p.images?.[0]} alt={p.name} loading="lazy" className="h-full w-full object-contain" /></Link>
        <div className="min-w-0"><Link to="/product/$slug" params={{ slug: p.slug }} className="line-clamp-2 text-sm">{p.name}</Link>
          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{p.shortDescription}</p>
          <ProductRating summary={p.ratingSummary} productId={p.id} slug={p.slug} />
          <p className="mt-1 text-sm text-primary">{inr(v.price)}</p>
          {p.variants.length === 1 ? <Button size="sm" variant="lux" className="mt-2" onClick={() => add(p.id, v.id, 1, { openDrawer: false })}><Plus /> Add to bag</Button> : <Button size="sm" variant="lux" className="mt-2" asChild><Link to="/product/$slug" params={{ slug: p.slug }}>Choose options</Link></Button>}
        </div>
      </article>; })}
    </div>
  </section>;
}