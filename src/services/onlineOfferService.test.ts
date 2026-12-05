import { describe, expect, it } from "vitest";
import { onlineOfferText } from "./onlineOfferService";
describe("online offer rules", () => {
  it("shows the approved 5% online offer", () => expect(onlineOfferText({ enabled: true, percent: 5, stackWithCoupons: true })).toBe("Enjoy 5% OFF on Online Payments"));
  it("hides a disabled offer", () => expect(onlineOfferText({ enabled: false, percent: 5, stackWithCoupons: true })).toBeNull());
  it("uses the admin's updated percentage", () => expect(onlineOfferText({ enabled: true, percent: 7, stackWithCoupons: false })).toBe("Enjoy 7% OFF on Online Payments"));
  it("does not offer missing or invalid discounts", () => {
    expect(onlineOfferText(null)).toBeNull();
    expect(onlineOfferText({ enabled: true, percent: 0, stackWithCoupons: true })).toBeNull();
  });
});