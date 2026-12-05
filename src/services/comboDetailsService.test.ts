import { describe, expect, it } from "vitest";
import { products } from "@/lib/mock-data";
import { comboDetails } from "./comboDetailsService";
describe("combo component details", () => {
  it("hair combo includes the actual oil and shampoo values", () => {
    const combo = products.find((p) => p.slug === "hair-care-combo");
    if (!combo) throw new Error("Missing combo draft");
    const items = comboDetails(combo, products);
    expect(items.map((p) => p.slug)).toEqual(["hair-oil", "shampoo"]);
    expect(items[0]?.unitValue).toBe(470); expect(items[1]?.unitValue).toBe(530);
  });
  it("does not invent missing components", () => {
    const combo = products.find((p) => p.slug === "hair-care-combo");
    if (!combo) throw new Error("Missing combo draft");
    expect(comboDetails(combo, [])).toEqual([]);
  });
});