import type { Category, CategorySlug } from "@/lib/types";
import { apiRequest } from "./api";
export const categoryService = {
  list: () => apiRequest<{ categories: Category[] }>("/api/categories").then((r) => r.categories),
  save: (slug: CategorySlug, input: Omit<Category, "slug">) => apiRequest<{ category: Category }>(`/api/admin/categories/${slug}`, { method: "PATCH", body: input }).then((r) => r.category),
};