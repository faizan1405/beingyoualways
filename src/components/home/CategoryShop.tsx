import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { TextReveal } from "@/components/motion/Reveal";
import { ProductCard } from "@/components/shop/ProductCard";
import { Button } from "@/components/ui/button";
import { useSiteContent } from "@/hooks/use-demo-store";
import { useLiveProducts } from "@/hooks/use-live-products";
import { homeCategoryGroups } from "@/lib/concerns";
import type { Product } from "@/lib/types";

export const productsForGroup = (all: Product[], slugs: string[]): Product[] => slugs.flatMap((slug) => all.filter((p) => p.slug === slug && p.status === "active"));
export function CategoryShop({ products: initial }: { products: Product[] }) {
  const all = useLiveProducts(initial, (list) => list.filter((p) => p.status === "active"));
  const { productOrder } = useSiteContent();
  return <>{homeCategoryGroups.filter((g) => g.key !== "de-tan").map((g) => {
    const list = productsForGroup(all, productOrder?.[g.key] ?? g.slugs);
    if (!list.length) return null;
    return <section key={g.key} className="border-t border-border bg-page py-16 md:py-20" aria-label={`Shop All Products — ${g.label}`}>
      <div className="container-lux"><div className="mb-8 flex flex-wrap items-end justify-between gap-4"><div><p className="eyebrow">Shop All Products</p><TextReveal text={g.label} className="mt-3 text-4xl md:text-5xl" /></div><Button variant="lux" asChild><Link to={g.to}>View All <ArrowRight /></Link></Button></div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4">{list.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}</div></div>
    </section>;
  })}</>;
}
