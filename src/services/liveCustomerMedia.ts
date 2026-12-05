import { seedPhotoStories, seedVideoReviews } from "@/content/customer-media";
import { API_ENDPOINTS, apiRequest } from "./api";
import { adminContent } from "./adminContentService";

export const CUSTOMER_MEDIA_FLAGS_KEY = "customer.media.flags";
export interface CustomerMediaFlags { photos: Record<string, boolean>; videos: Record<string, boolean> }
export function cleanMediaFlags(input: unknown): CustomerMediaFlags {
  const obj = input && typeof input === "object" ? input as Record<string, unknown> : {};
  const booleans = (v: unknown) => v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).filter(([, value]) => typeof value === "boolean")) as Record<string, boolean> : {};
  return { photos: booleans(obj["photos"]), videos: booleans(obj["videos"]) };
}
let flags: CustomerMediaFlags = { photos: {}, videos: {} };
let photos = seedPhotoStories, videos = seedVideoReviews;
let loaded = false;
const listeners = new Set<() => void>();
function apply(next: CustomerMediaFlags) {
  flags = next;
  photos = seedPhotoStories.map((p) => ({ ...p, published: next.photos[p.id] ?? p.published }));
  videos = seedVideoReviews.map((p) => ({ ...p, published: next.videos[p.id] ?? p.published }));
  listeners.forEach((fn) => fn());
}
async function read() {
  const r = await apiRequest<{ content: Record<string, unknown> }>(API_ENDPOINTS.publicContent);
  return cleanMediaFlags(r.content[CUSTOMER_MEDIA_FLAGS_KEY]);
}
async function load() {
  if (loaded) return;
  loaded = true;
  try { apply(await read()); } catch { loaded = false; }
}
export const liveCustomerMedia = {
  read,
  photos: () => photos,
  videos: () => videos,
  subscribe: (fn: () => void) => { listeners.add(fn); void load(); return () => { listeners.delete(fn); }; },
  async set(kind: "photos" | "videos", id: string, published: boolean) {
    const current = await read();
    const next = { ...current, [kind]: { ...current[kind], [id]: published } };
    await adminContent.saveContent({ [CUSTOMER_MEDIA_FLAGS_KEY]: next });
    apply(next);
  },
  flags: () => flags,
};