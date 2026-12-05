import { API_ENDPOINTS, apiRequest, isBackendConfigured, toQuery } from "./api";
import type { AdminReview } from "./adminContentService";
import { isPublic, testimonialService } from "./testimonialService";

export const productReviewService = {
  async list(productId: string, slug: string): Promise<{ id: string; authorName: string; body: string; rating: number | null }[]> {
    if (isBackendConfigured()) return (await apiRequest<{ reviews: AdminReview[] }>(API_ENDPOINTS.publicReviews + toQuery({ productId }))).reviews;
    return testimonialService.all().filter((r) => isPublic(r) && r.productSlug === slug).map((r) => ({ id: r.id, authorName: r.name, body: r.quote, rating: r.rating ?? null }));
  },
};