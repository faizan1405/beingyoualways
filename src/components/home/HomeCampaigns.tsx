import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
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
    <section className="relative isolate flex min-h-[440px] items-center justify-center overflow-hidden bg-studio px-5 py-16 text-center md:min-h-[560px]" aria-label="Plant-based skin and hair care">
      {banners?.video ? <video src={banners.video} poster={banners.poster ?? serum?.images?.[0]} muted autoPlay loop playsInline controls preload="metadata" className="absolute inset-0 -z-10 h-full w-full object-cover" /> : <img src={banners?.poster ?? serum?.images?.[0]} alt="Being You Mulberry Face Serum" fetchPriority="high" className="absolute inset-0 -z-10 h-full w-full object-contain opacity-20" />}
      <div className="max-w-3xl"><h1 className="hero-in text-4xl leading-tight text-primary sm:text-5xl md:text-6xl">India's Plant-Based Skin &amp; Hair Care</h1><Button variant="lux" size="xl" asChild className="mt-7"><Link to="/shop">Shop Collection <ArrowRight /></Link></Button></div>
    </section>
    {[serum, oil].map((p, i) => p && <section key={p.id} className="relative border-t border-border bg-page" aria-label={i === 0 ? "Mulberry Face Serum" : "Moringa Hair Oil"}>
      <div className="container-lux grid items-center gap-8 py-12 md:grid-cols-[1fr_1.2fr_1fr] md:py-16">
        <div className="text-center md:text-left"><p className="eyebrow">{i === 0 ? "Skin ritual" : "Hair ritual"}</p><h2 className="mt-3 text-4xl text-primary">{i === 0 ? "Mulberry Face Serum" : "Moringa Hair Oil"}</h2><ul className="mt-5 space-y-2 text-sm text-muted-foreground">{p.keyIngredients?.map((k) => <li key={k}>{k}</li>)}</ul></div>
        <img src={(i === 0 ? banners?.serumImage : banners?.oilImage) ?? p.images?.[0]} alt={p.name} loading="lazy" className="mx-auto aspect-square w-full max-w-md rounded-lg bg-studio object-contain" />
        <div className="text-center md:text-left">{p.benefits?.length ? <ul className="space-y-3 text-sm text-muted-foreground">{p.benefits.map((b) => <li key={b}>{b}</li>)}</ul> : <p className="text-sm leading-relaxed text-muted-foreground">{p.shortDescription}</p>}<Button variant="lux" size="xl" className="mt-6" asChild><Link to="/product/$slug" params={{ slug: p.slug }}>Shop Now <ArrowRight /></Link></Button></div>
      </div>
    </section>)}
  </>;
}