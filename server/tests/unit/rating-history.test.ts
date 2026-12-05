import { describe, expect, it } from "vitest";
import { ratingHistorySchema } from "../../src/services/ratingHistory.js";
const valid = { average: 4, count: 54, source: "Isolated test evidence only", throughDate: "2026-01-01T00:00:00.000Z", verified: true };
describe("verified historical rating imports", () => {
  it("requires explicit verification", () => expect(ratingHistorySchema.safeParse({ ...valid, verified: false }).success).toBe(false));
  it("requires genuine positive integer counts", () => {
    expect(ratingHistorySchema.safeParse({ ...valid, count: 0 }).success).toBe(false);
    expect(ratingHistorySchema.safeParse({ ...valid, count: 54.5 }).success).toBe(false);
  });
  it("allows only five-star averages", () => expect(ratingHistorySchema.safeParse({ ...valid, average: 6 }).success).toBe(false));
  it("refuses future cutoff dates", () => expect(ratingHistorySchema.safeParse({ ...valid, throughDate: "2099-01-01T00:00:00.000Z" }).success).toBe(false));
  it("requires evidence", () => expect(ratingHistorySchema.safeParse({ ...valid, source: "" }).success).toBe(false));
});