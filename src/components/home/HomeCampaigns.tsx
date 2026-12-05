import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Hero } from "./Hero";
import { useSiteContent } from "@/hooks/use-demo-store";
import { useLiveProducts } from "@/hooks/use-live-products";
import type { Product } from "@/lib/types";

/** Only client-approved video/lifestyle assets replace the genuine catalogue fallback. */
export function HomeCampaigns({ products }: { products: Product[] }) {
  const c = useSiteContent();
  const all = useLiveProducts(products);
  const serum = all.find((p) => p.slug === "face-serum" && p.status === "active");
  const oil = all.find((p) => p.slug === "hair-oil" && p.status === "active");
  const banners = c.homeBanners;
  return <>
    {banners?.video ? <section className="relative isolate flex min-h-[440px] items-end justify-center overflow-hidden bg-page px-5 py-10 md:min-h-[560px]" aria-label="Plant-based skin and hair care">
      <video src={banners.video} poster={banners.poster ?? serum?.images?.[0]} muted autoPlay loop playsInline controls preload="metadata" className="absolute inset-0 -z-10 h-full w-full object-cover" />
      <Button variant="lux" size="xl" asChild className="mb-8"><Link to="/shop">Shop Collection <ArrowRight /></Link></Button>
    </section> : <Hero />}
    {[serum, oil].map((p, i) => {
      if (!p) return null;
      const creative = i === 0 ? banners?.serumImage : banners?.oilImage;
      return <section key={p.id} className="relative isolate flex h-[420px] items-end justify-center overflow-hidden border-t border-border bg-page px-5 py-8 md:h-[560px]" aria-label={i === 0 ? "Mulberry Face Serum" : "Moringa Hair Oil"}>
        <img src={creative ?? p.images?.[0]} alt={p.name} loading="lazy" className={`absolute inset-0 -z-10 h-full w-full ${creative ? "object-cover" : "object-contain pb-20"}`} />
        <Button variant="lux" size="xl" asChild><Link to="/product/$slug" params={{ slug: p.slug }}>Shop Now <ArrowRight /></Link></Button>
      </section>;
    })}
  </>;
}