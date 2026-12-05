import { DEMO_MODE, isBackendConfigured } from "./api";
import { shopService, type OnlineDiscountPolicy } from "./shopService";

export function onlineOfferText(policy?: OnlineDiscountPolicy | null): string | null {
  if (!policy?.enabled || !Number.isFinite(policy.percent) || policy.percent <= 0 || policy.percent > 100) return null;
  return `Enjoy ${policy.percent}% OFF on Online Payments`;
}

// Development preview only. In production an unavailable server never invents an offer.
export const onlineOfferService = {
  async read(): Promise<OnlineDiscountPolicy | null> {
    if (isBackendConfigured()) return (await shopService.config()).onlineDiscount ?? null;
    return DEMO_MODE ? { enabled: true, percent: 5, stackWithCoupons: true } : null;
  },
};