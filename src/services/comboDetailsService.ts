import type { Product } from "@/lib/types";
export function comboDetails(product: Product, catalogue: Product[]) {
  return (product.comboComponents ?? []).flatMap((component) => {
    const included = catalogue.find((p) => p.variants.some((v) => v.id === component.variantId));
    const variant = included?.variants.find((v) => v.id === component.variantId);
    return included && variant ? [{ productId: included.id, slug: included.slug, name: included.name, variant: variant.label, quantity: component.quantity, unitValue: variant.price, totalValue: variant.price * component.quantity }] : [];
  });
}