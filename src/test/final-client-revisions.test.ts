import { describe, expect, it } from "vitest";
import { bestSellerSlugs, concerns, homeCategoryGroups } from "@/lib/concerns";
import { products } from "@/lib/mock-data";
import { defaultContent, promoActive } from "@/services/contentService";
import { complementsFor } from "@/services/productService";

describe("final client rules", () => {
  it("keeps the four requested best sellers in exact order", () => expect(bestSellerSlugs).toEqual(["face-serum", "sunscreen", "hair-oil", "shampoo"]));
  it("orders the eight skin-care products without duplicating records", () => expect(homeCategoryGroups.find((g) => g.key === "skin")?.slugs).toEqual(["face-wash", "tomato-face-wash", "toner", "sunscreen", "face-serum", "aloe-vera-gel", "face-mask", "volcanic-scrub"]));
  it("archives wax and its combo but retains standalone aloe", () => {
    expect(products.find((p) => p.slug === "herbal-wax-powder")?.status).toBe("archived");
    expect(products.find((p) => p.slug === "wax-powder-aloe-vera-gel-combo")?.status).toBe("archived");
    expect(products.find((p) => p.slug === "aloe-vera-gel")?.status).toBe("active");
  });
  it("publishes all four combos at ₹1,000 temporary price with stock 0", () => {
    const list = products.filter((p) => p.collection === "Combo Offers");
    expect(list).toHaveLength(4);
    expect(list.every((p) => p.status === "active" && p.variants.every((v) => v.price === 1000 && v.stock === 0))).toBe(true);
  });
  it("does not guess Night Serum identity", () => {
    for (const slug of ["skin-care-combo", "de-tan-combo"]) expect(products.find((p) => p.slug === slug)?.comboComponents?.some((c) => c.variantId === "face-serum-1")).toBe(false);
  });
  it("relabels concerns without assigning a new pore benefit", () => {
    expect(concerns.map((c) => c.name)).toEqual(["Pigmentation", "Gentle Skin Cleanser", "Hydration", "Open Pores", "Sun Protection", "Hair Fall & Hair Growth", "Dandruff", "Tan Removal"]);
  });
  it("only displays promotions inside their approved date window", () => {
    const promo = { ...defaultContent().promo, enabled: true, heading: "Approved offer", startsAt: "2026-12-05T09:00:00Z", endsAt: "2026-12-06T09:00:00Z" };
    expect(promoActive(promo, new Date("2026-12-05T08:59:00Z"))).toBe(false);
    expect(promoActive(promo, new Date("2026-12-05T10:00:00Z"))).toBe(true);
    expect(promoActive(promo, new Date("2026-12-06T10:00:00Z"))).toBe(false);
    expect(promoActive({ ...promo, enabled: false }, new Date("2026-12-05T10:00:00Z"))).toBe(false);
  });
  it("recommendations exclude products already in the bag and inactive products", () => {
    const oil = products.find((p) => p.slug === "hair-oil");
    const shampoo = products.find((p) => p.slug === "shampoo");
    if (!oil || !shampoo) throw new Error("Missing catalogue fixtures");
    const list = products.map((p) => p.id === oil.id ? { ...p, relatedSlugs: ["shampoo", "herbal-wax-powder"] } : p);
    expect(complementsFor(list, [oil.id]).map((p) => p.slug)).toEqual(["shampoo"]);
    expect(complementsFor(list, [oil.id, shampoo.id]).map((p) => p.slug)).toEqual(["hair-mask"]);
  });
});