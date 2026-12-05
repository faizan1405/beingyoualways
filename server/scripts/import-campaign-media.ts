// One-time (idempotent) portability step: approved campaign files move to Hostinger's media API.
// API upload validation, permissions, metadata and activity logging remain authoritative.
import { readFileSync } from "node:fs";
import path from "node:path";
import { argValue, askHidden } from "./prompt.js";

const api = argValue("api-origin")?.replace(/\/$/, "");
if (!api || !/^https:\/\/[^/\s]+$/.test(api) && !/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(api)) {
  console.error("Usage: npm run media:import-campaigns -- --api-origin https://api.your-domain --credential-file /private/initial-owner.json");
  process.exit(1);
}
let cookie = "";
const call = async (route: string, method = "GET", body?: unknown) => {
  const response = await fetch(api + route, { method, headers: { Origin: process.env["PUBLIC_SITE_URL"] ?? "", ...(cookie ? { Cookie: cookie } : {}), ...(body ? { "Content-Type": "application/json" } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(120000) });
  if (!response.ok) throw new Error("Store API refused the operation.");
  return response;
};
const manifest = [
  ["video", "forest-film.mp4.asset.json"], ["poster", "forest-poster.webp.asset.json"],
  ["serumImage", "serum-desktop-v2.webp.asset.json"], ["serumMobileImage", "serum-mobile-v2.webp.asset.json"],
  ["oilImage", "oil-desktop-v2.webp.asset.json"], ["oilMobileImage", "oil-mobile-v2.webp.asset.json"],
  ["expressImage", "express.webp.asset.json"],
] as const;
try {
  const file = argValue("credential-file");
  const account = file ? JSON.parse(readFileSync(file, "utf8")) as { email: string; password: string } : { email: argValue("email") ?? "admin@beingyoualways.com", password: await askHidden("Admin password: ") };
  const login = await call("/api/auth/login", "POST", account);
  cookie = login.headers.get("set-cookie")?.split(";")[0] ?? "";
  if (!cookie) throw new Error("Private session missing.");
  const stored = await (await call("/api/admin/content")).json() as { content: Record<string, unknown> };
  const site = stored.content["site.content"] as { homeBanners?: Record<string, string | null> } | undefined;
  const banners = { ...site?.homeBanners };
  const saved = { ...(stored.content["campaign.media.import"] as Record<string, string> | undefined) };
  for (const [key, filename] of manifest) {
    // Non-built-in URLs are the client's CMS overrides, not ours to replace.
    if (banners[key] && !banners[key]?.startsWith("/__l5e/")) continue;
    let url = saved[key];
    if (url) {
      const response = await fetch(url, { method: "HEAD", signal: AbortSignal.timeout(15000) });
      if (!response.ok) throw new Error("An earlier import is missing; review its media record before retrying.");
    } else {
      const pointer = JSON.parse(readFileSync(path.resolve(process.cwd(), "../src/assets/campaigns", filename), "utf8")) as { url: string; content_type: string; original_filename: string; size: number };
      if (!pointer.url.startsWith("/__l5e/assets-v1/") || pointer.size > 80 * 1024 * 1024) throw new Error("Invalid campaign source.");
      const source = await fetch(new URL(pointer.url, "https://beingyoualways.lovable.app"), { signal: AbortSignal.timeout(120000) });
      if (!source.ok) throw new Error("Approved campaign source could not be retrieved.");
      const bytes = await source.arrayBuffer();
      if (bytes.byteLength > 80 * 1024 * 1024) throw new Error("Campaign source exceeds limit.");
      const form = new FormData(); form.append("file", new Blob([bytes], { type: pointer.content_type }), pointer.original_filename);
      const kind = key === "video" ? "CONTENT_VIDEO" : "CONTENT_IMAGE";
      const uploaded = await fetch(`${api}/api/admin/media/upload?kind=${kind}`, { method: "POST", headers: { Cookie: cookie, Origin: process.env["PUBLIC_SITE_URL"] ?? "" }, body: form, signal: AbortSignal.timeout(120000) });
      if (!uploaded.ok) throw new Error("Campaign upload was rejected by server validation.");
      const body = await uploaded.json() as { media: { url: string } };
      url = new URL(body.media.url, api).href;
      saved[key] = url;
      // Persist progress after each upload, so reruns never duplicate successful files.
      await call("/api/admin/content", "PUT", { items: { "campaign.media.import": saved } });
    }
    banners[key] = url;
  }
  await call("/api/admin/content", "PUT", { items: { "site.content": { ...site, homeBanners: banners } } });
  console.log("Campaign media imported to permanent Hostinger storage; CMS overrides and existing content preserved.");
} catch {
  console.error("Campaign import incomplete. Successful uploads remain recorded for safe retry; no credentials were logged. Check the API, private sign-in, source availability and media permissions.");
  process.exitCode = 1;
} finally {
  if (cookie) await call("/api/auth/logout", "POST", {}).catch(() => undefined);
}