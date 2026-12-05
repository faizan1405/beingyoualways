import { Link } from "@tanstack/react-router";
import { useAllProducts } from "@/hooks/use-demo-store";
import { inr } from "@/lib/format";
import type { Product } from "@/lib/types";
import { comboDetails } from "@/services/comboDetailsService";

export function ComboContents({ product }: { product: Product }) {
  const contents = comboDetails(product, useAllProducts());
  if (!contents.length) return null;
  return <ul className="divide-y divide-border">{contents.map((item) => <li key={item.productId} className="flex flex-wrap items-start justify-between gap-2 py-3 text-sm">
    <div className="min-w-0 flex-1"><Link to="/product/$slug" params={{ slug: item.slug }} className="text-primary hover:underline">{item.name}</Link><p className="mt-1 text-xs text-muted-foreground">{item.variant} · {item.quantity} included</p></div><p className="shrink-0">{inr(item.totalValue)}</p>
  </li>)}</ul>;
}