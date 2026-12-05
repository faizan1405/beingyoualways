// Editable storefront content (demo). Defaults come from the verified facts in
// config/business.ts; admin edits are saved in this browser and shown on the storefront
// after it loads. Legal policies are NOT editable here. Swap for Hostinger CMS calls later.
import { aboutContent, contactConfig } from "@/config/business";
import { faqs as defaultFaqs } from "@/content/faqs";
import { homeCategoryGroups } from "@/lib/concerns";
import { createDemoStore, isObject } from "@/lib/demo-store";
import serumCampaign from "@/assets/campaigns/serum.webp.asset.json";
import oilCampaign from "@/assets/campaigns/hair-oil.webp.asset.json";
import expressPortrait from "@/assets/campaigns/express.webp.asset.json";
import forestFilm from "@/assets/campaigns/forest-film.mp4.asset.json";
import forestPoster from "@/assets/campaigns/forest-poster.webp.asset.json";
import serumDesktop from "@/assets/campaigns/serum-desktop-v2.webp.asset.json";
import serumMobile from "@/assets/campaigns/serum-mobile-v2.webp.asset.json";
import oilDesktop from "@/assets/campaigns/oil-desktop-v2.webp.asset.json";
import oilMobile from "@/assets/campaigns/oil-mobile-v2.webp.asset.json";

export const campaignImages = { serum: serumDesktop.url, oil: oilDesktop.url, express: expressPortrait.url };
// Upgrade built-in creatives without overwriting a client's CMS image choice.
export function campaignCreative(kind: 'serum' | 'oil', configured?: string | null, configuredMobile?: string | null) {
  const desktop = campaignImages[kind];
  const previous = kind === 'serum' ? serumCampaign.url : oilCampaign.url;
  const mobile = kind === 'serum' ? serumMobile.url : oilMobile.url;
  return configured && configured !== previous && configured !== desktop
    ? { desktop: configured, mobile: configuredMobile || configured }
    : { desktop, mobile };
}
export const campaignFilm = { video: forestFilm.url, poster: forestPoster.url };

export const HOME_SECTIONS = [
  { key: "shopByConcern", label: "Shop by concern" },
  { key: "categoryShop", label: "Shop by category" },
  { key: "bestSeller", label: "Best Seller" },
  { key: "ourStory", label: "Our story" },
  { key: "scrollStory", label: "The beauty of being you (scroll story)" },
  { key: "collections", label: "Featured collections" },
  { key: "testimonials", label: "Customer stories" },
  { key: "videos", label: "Customer videos" },
  { key: "globalStandards", label: "Global Standards" },
  { key: "whyChooseUs", label: "What we stand for" },
  { key: "founder", label: "Founder quote" },
  { key: "faq", label: "FAQs" },
  { key: "contact", label: "Contact band" },
  { key: "newsletter", label: "Newsletter" },
] as const;
export type HomeSectionKey = (typeof HOME_SECTIONS)[number]["key"];

export const PROMO_LINKS = [
  { to: "/shop", label: "Shop all" },
  { to: "/skincare", label: "Skin Care" },
  { to: "/haircare", label: "Hair Care" },
  { to: "/de-tan-care", label: "De-Tan Care" },
  { to: "/colour-cosmetics", label: "Cosmetics" },
  { to: "/combos", label: "Combos" },
  { to: "/explore-concerns", label: "Explore by Concern" },
] as const;
export type PromoLink = (typeof PROMO_LINKS)[number]["to"];

export interface ContactPhone { label: string; display: string; tel: string }
export interface SiteContent {
  homeBanners?: { video: string | null; poster: string | null; serumImage: string | null; oilImage: string | null; expressImage: string | null; serumMobileImage?: string | null; oilMobileImage?: string | null } | undefined;
  announcement: { enabled: boolean; text: string };
  promo: { enabled: boolean; heading: string; text: string; image: string | null; linkTo: PromoLink; linkLabel: string; couponCode?: string; startsAt?: string; endsAt?: string };
  productOrder?: Record<string, string[]> | undefined;
  categoryOrder: string[];
  hiddenCollections: string[];
  sections: Record<HomeSectionKey, boolean>;
  about: { story: string[]; mission: string; vision: string; signoff: string };
  contact: { phones: ContactPhone[]; email: string; addressLines: string[] };
  faqs: { q: string; a: string }[];
}

export const defaultContent = (): SiteContent => ({
  // Off by default — the client asked for the thin top bar to be removed.
  homeBanners: { video: campaignFilm.video, poster: campaignFilm.poster, serumImage: campaignImages.serum, oilImage: campaignImages.oil, expressImage: campaignImages.express },
  announcement: { enabled: false, text: "" },
  promo: { enabled: false, heading: "", text: "", image: null, linkTo: "/shop", linkLabel: "Shop now" },
  productOrder: Object.fromEntries(homeCategoryGroups.map((g) => [g.key, [...g.slugs]])),
  categoryOrder: homeCategoryGroups.map((g) => g.key),
  hiddenCollections: [],
  sections: Object.fromEntries(HOME_SECTIONS.map((s) => [s.key, true])) as Record<HomeSectionKey, boolean>,
  about: { story: [...aboutContent.story], mission: aboutContent.mission, vision: aboutContent.vision, signoff: aboutContent.signoff },
  contact: { phones: contactConfig.phones.map((p) => ({ ...p })), email: contactConfig.email, addressLines: [...contactConfig.addressLines] },
  faqs: defaultFaqs.map((f) => ({ ...f })),
});

export const contentStore = createDemoStore<SiteContent>({
  key: "bya.demo.content", label: "Website content", version: 1,
  seed: defaultContent,
  validate: (v): v is SiteContent => isObject(v) && isObject(v["sections"]) && isObject(v["about"]) && isObject(v["contact"]) && Array.isArray(v["faqs"]),
});

export const telFrom = (display: string) => { const d = display.replace(/[^0-9+]/g, ""); return d.startsWith("+") ? d : `+91${d}`; };
export const mapsUrlFor = (lines: string[]) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(lines.join(", "))}`;

const strList = (v: unknown): string[] | null => (Array.isArray(v) && v.every((x) => typeof x === "string") ? (v as string[]) : null);

/**
 * Merges wording stored on the server over the built-in copy. Anything missing or the wrong shape
 * falls back to the default, so a partial or old stored document can never blank out the site.
 */
export function mergeSiteContent(stored: unknown): SiteContent {
  const base = defaultContent();
  if (!isObject(stored)) return base;
  const s = stored as Record<string, unknown>;
  const phones = Array.isArray((s["contact"] as Record<string, unknown> | undefined)?.["phones"])
    ? ((s["contact"] as Record<string, unknown>)["phones"] as unknown[]).filter((p): p is ContactPhone => isObject(p) && typeof p["label"] === "string" && typeof p["display"] === "string")
    : null;
  const faqs = Array.isArray(s["faqs"])
    ? (s["faqs"] as unknown[]).filter((f): f is { q: string; a: string } => isObject(f) && typeof f["q"] === "string" && typeof f["a"] === "string")
    : null;
  const contact = isObject(s["contact"]) ? (s["contact"] as Record<string, unknown>) : null;
  const about = isObject(s["about"]) ? (s["about"] as Record<string, unknown>) : null;
  return {
    homeBanners: isObject(s["homeBanners"]) ? { ...base.homeBanners, ...s["homeBanners"] } as NonNullable<SiteContent["homeBanners"]> : base.homeBanners,
    announcement: isObject(s["announcement"])
      ? { enabled: Boolean((s["announcement"] as Record<string, unknown>)["enabled"]), text: String((s["announcement"] as Record<string, unknown>)["text"] ?? "") }
      : base.announcement,
    promo: isObject(s["promo"])
      ? { ...base.promo, ...(s["promo"] as Record<string, unknown>) } as SiteContent["promo"]
      : base.promo,
    productOrder: isObject(s["productOrder"]) ? Object.fromEntries(Object.entries(s["productOrder"]).filter(([, v]) => strList(v) != null)) as Record<string, string[]> : base.productOrder,
    categoryOrder: strList(s["categoryOrder"]) ?? base.categoryOrder,
    hiddenCollections: strList(s["hiddenCollections"]) ?? base.hiddenCollections,
    sections: isObject(s["sections"]) ? ({ ...base.sections, ...(s["sections"] as Record<string, unknown>) } as SiteContent["sections"]) : base.sections,
    about: about
      ? {
          story: strList(about["story"]) ?? base.about.story,
          mission: typeof about["mission"] === "string" ? about["mission"] : base.about.mission,
          vision: typeof about["vision"] === "string" ? about["vision"] : base.about.vision,
          signoff: typeof about["signoff"] === "string" ? about["signoff"] : base.about.signoff,
        }
      : base.about,
    contact: contact
      ? {
          phones: phones && phones.length ? phones.map((p) => ({ ...p, tel: p.tel || telFrom(p.display) })) : base.contact.phones,
          email: typeof contact["email"] === "string" ? contact["email"] : base.contact.email,
          addressLines: strList(contact["addressLines"]) ?? base.contact.addressLines,
        }
      : base.contact,
    faqs: faqs ?? base.faqs,
  };
}

export function validateContent(c: SiteContent): string[] {
  const e: string[] = [];
  if (c.announcement.enabled && !c.announcement.text.trim()) e.push("Write the announcement text, or switch it off.");
  if (c.announcement.text.length > 120) e.push("Keep the announcement under 120 characters.");
  if (c.promo.enabled && !c.promo.heading.trim()) e.push("Add a heading for the promotional banner, or switch it off.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.contact.email.trim())) e.push("Enter a valid contact email.");
  if (c.contact.phones.length === 0 || c.contact.phones.some((p) => p.display.replace(/\D/g, "").length < 10)) e.push("Each contact number needs at least 10 digits.");
  if (c.contact.addressLines.filter((l) => l.trim()).length === 0) e.push("Business address can't be empty.");
  if (c.about.story.filter((p) => p.trim()).length === 0) e.push("About Us needs at least one paragraph.");
  for (const url of Object.values(c.homeBanners ?? {})) if (url && !/^https:\/\/[^\s]+$/.test(url) && !(import.meta.env.DEV && /^http:\/\/(localhost|127\.0\.0\.1):\d+\/api\/media\//.test(url)) && !/^\/__l5e\/assets-v1\/[a-f0-9-]+\/[A-Za-z0-9._-]+$/.test(url)) e.push("Campaign media needs an HTTPS address.");
  for (const value of [c.promo.startsAt, c.promo.endsAt]) if (value && !Number.isFinite(Date.parse(value))) e.push("Promotional dates must be valid ISO dates.");
  if (c.promo.startsAt && c.promo.endsAt && Date.parse(c.promo.startsAt) > Date.parse(c.promo.endsAt)) e.push("Promotion expiry must follow its start.");
  if (c.faqs.some((f) => !f.q.trim() || !f.a.trim())) e.push("Every FAQ needs a question and an answer.");
  return e;
}

export const contentService = {
  get: () => contentStore.get(),
  save: (c: SiteContent) => {
    const clean: SiteContent = {
      ...c,
      contact: { ...c.contact, phones: c.contact.phones.map((p) => ({ ...p, tel: telFrom(p.display) })), addressLines: c.contact.addressLines.filter((l) => l.trim()) },
      about: { ...c.about, story: c.about.story.filter((p) => p.trim()) },
    };
    const errors = validateContent(clean);
    if (errors.length) throw new Error(errors.join(" "));
    contentStore.set(clean);
  },
};

export function promoActive(p: SiteContent["promo"], now: Date): boolean {
  if (!p.enabled || !p.heading.trim()) return false;
  const start = p.startsAt ? Date.parse(p.startsAt) : null;
  const end = p.endsAt ? Date.parse(p.endsAt) : null;
  if (start != null && (!Number.isFinite(start) || now.getTime() < start)) return false;
  if (end != null && (!Number.isFinite(end) || now.getTime() > end)) return false;
  return true;
}
