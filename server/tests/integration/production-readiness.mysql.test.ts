import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import request from "supertest";
import { beforeAll, afterAll, describe, expect, it } from "vitest";
import { createApp } from "../../src/app.js";
import { loadConfig } from "../../src/config.js";
import { createPrisma } from "../../src/db.js";
import { createLogger } from "../../src/logger.js";
import { createAdminUser, consumePasswordResetToken, issuePasswordResetToken } from "../../src/services/authService.js";
import { ensureOwner, OWNER_EMAIL } from "../../src/services/ownerSetup.js";
import { auditProductionData } from "../../src/services/productionAudit.js";
import { createProductService } from "../../src/services/productService.js";
import { seedDatabase, type SeedCatalogue } from "../../src/services/seed.js";

const url = process.env["TEST_DATABASE_URL"];
if (!url || !new URL(url).pathname.includes("test")) throw new Error("An isolated TEST_DATABASE_URL is required.");
const prisma = createPrisma(url);
const origin = "https://shop.example";
const config = loadConfig({ NODE_ENV: "test", DATABASE_URL: url, CORS_ORIGINS: origin, LOG_LEVEL: "silent" });
const app = createApp({ config, prisma, logger: createLogger("silent") });
const products = createProductService(prisma);
const catalogue = JSON.parse(readFileSync(path.resolve(__dirname, "../../prisma/seed/catalogue.json"), "utf8")) as SeedCatalogue;
const initial = "Isolated-Owner-Test-2026!";
let userId = "";
let cookie = "";
const signIn = async (password: string) => request(app).post("/api/auth/login").set("Origin", origin).send({ email: OWNER_EMAIL, password });
beforeAll(async () => {
  execSync("npx prisma migrate reset --force --skip-seed --skip-generate", { env: { ...process.env, DATABASE_URL: url }, stdio: "pipe" });
  await seedDatabase(prisma, catalogue);
});
afterAll(async () => { await prisma.$disconnect(); });

describe("fresh production preparation", () => {
  it("imports genuine catalogue without demo business data or counted stock", async () => {
    const audit = await auditProductionData(prisma);
    expect(audit.orders).toBe(0); expect(audit.payments).toBe(0); expect(audit.customers).toBe(0);
    expect(audit.reviews).toBe(0); expect(audit.campaigns).toBe(0); expect(audit.abandonedCarts).toBe(0);
    expect(audit.countedInventory).toBe(0); expect(audit.sampleProducts).toBe(0);
  });
  it("creates the permanent owner with hashed credentials and full permissions", async () => {
    const result = await ensureOwner(prisma, initial);
    expect(result.created).toBe(true); userId = result.userId;
    const owner = await prisma.user.findUniqueOrThrow({ where: { email: OWNER_EMAIL }, include: { roles: { include: { role: { include: { permissions: true } } } } } });
    expect(owner.passwordHash).toMatch(/^\$argon2id\$/); expect(owner.passwordHash).not.toContain(initial);
    expect(owner.roles.some((r) => r.role.key === "owner")).toBe(true);
    expect(owner.roles[0]?.role.permissions.length).toBeGreaterThan(15);
  });
  it("repeated setup preserves one owner and the original password", async () => {
    expect((await ensureOwner(prisma, "Different-Unused-Password!"))).toEqual({ created: false, userId });
    expect(await prisma.user.count({ where: { email: OWNER_EMAIL } })).toBe(1);
    const result = await signIn(initial); expect(result.status).toBe(200);
    const cookies = result.headers["set-cookie"] as string[] | undefined;
    const first = cookies?.[0]; if (!first) throw new Error("Session cookie missing.");
    cookie = first.split(";")[0] ?? "";
  });
  it("redeployment seed preserves edited products and owner accounts", async () => {
    await prisma.product.update({ where: { id: "bya-1059" }, data: { shortDescription: "Isolated database edit, never production content." } });
    await seedDatabase(prisma, catalogue);
    expect((await prisma.product.findUniqueOrThrow({ where: { id: "bya-1059" } })).shortDescription).toBe("Isolated database edit, never production content.");
    expect(await prisma.user.count()).toBe(1);
  });
  it("category edits persist and are not reset by a repeated catalogue import", async () => {
    const r = await request(app).patch("/api/admin/categories/haircare").set("Cookie", cookie).set("Origin", origin).send({ name: "Hair Care", tagline: "Isolated saved tagline", description: "Isolated category content" });
    expect(r.status).toBe(200);
    await seedDatabase(prisma, catalogue);
    expect((await prisma.category.findUniqueOrThrow({ where: { slug: "haircare" } })).tagline).toBe("Isolated saved tagline");
  });
  it("original customer-media visibility persists in MySQL", async () => {
    const r = await request(app).put("/api/admin/content").set("Cookie", cookie).set("Origin", origin).send({ items: { "customer.media.flags": { photos: {}, videos: { "video-1": false } } } });
    expect(r.status).toBe(200);
    const read = await request(app).get("/api/content");
    expect(read.body.content["customer.media.flags"].videos["video-1"]).toBe(false);
  });
  it("security log access is owner-only and returns recorded actions", async () => {
    expect((await request(app).get("/api/admin/operations/activity")).status).toBe(401);
    const read = await request(app).get("/api/admin/operations/activity").set("Cookie", cookie);
    expect(read.status).toBe(200); expect(read.body.entries.some((e: { action: string }) => e.action === "auth.login")).toBe(true);
  });
  it("starts with a zero-sales database-backed dashboard", async () => {
    const r = await request(app).get("/api/admin/dashboard").set("Cookie", cookie);
    expect(r.status).toBe(200); expect(r.body.revenuePaise).toBe(0); expect(r.body.paidOrders).toBe(0);
  });
});

describe("historical rating imports", () => {
  const productId = "bya-1059";
  const history = { average: 4, count: 54, source: "Isolated test historical evidence", throughDate: "2026-01-01T00:00:00.000Z", verified: true };
  it("refuses signed-out historical imports", async () => {
    expect((await request(app).put(`/api/admin/products/${productId}/rating-history`).set("Origin", origin).send(history)).status).toBe(401);
  });
  it("refuses staff imports despite valid sign-in", async () => {
    await createAdminUser(prisma, { name: "Test Staff", email: "staff@isolated.test", password: "Isolated-Permission-Test-2026!", role: "staff" }, { allowAdditional: true });
    const r = await request(app).post("/api/auth/login").set("Origin", origin).send({ email: "staff@isolated.test", password: "Isolated-Permission-Test-2026!" });
    const cookies = r.headers["set-cookie"] as string[] | undefined;
    const staffCookie = cookies?.[0]?.split(";")[0]; if (!staffCookie) throw new Error("Staff cookie missing");
    expect((await request(app).put(`/api/admin/products/${productId}/rating-history`).set("Cookie", staffCookie).set("Origin", origin).send(history)).status).toBe(403);
  });
  it("persists verified history on a fresh product read", async () => {
    expect((await request(app).put(`/api/admin/products/${productId}/rating-history`).set("Cookie", cookie).set("Origin", origin).send(history)).status).toBe(200);
    expect((await products.getPublic(productId)).ratingSummary).toEqual({ average: 4, count: 54 });
  });
  it("replacement imports never double the historical count", async () => {
    await products.ratingHistory.save(productId, history, { userId });
    expect((await products.getPublic(productId)).ratingSummary.count).toBe(54);
  });
  it("excludes pre-cutoff and unverified reviews; weights newer genuine ratings", async () => {
    for (const [date, rating, verifiedPurchase] of [["2025-12-01", 1, true], ["2026-02-01", 5, true], ["2026-02-02", 1, false]] as const) {
      await prisma.review.create({ data: { productId, authorName: "Isolated reviewer", body: "Isolated fixture; never genuine customer activity.", rating, createdAt: new Date(date), status: "PUBLISHED", consentGiven: true, verifiedPurchase } });
    }
    const summary = (await products.getPublic(productId)).ratingSummary;
    expect(summary.count).toBe(55); expect(summary.average).toBeCloseTo(221 / 55);
    expect((await products.getPublic("shampoo")).ratingSummary).toEqual({ average: null, count: 0 });
  });
});

describe("owner password security", () => {
  it("refuses a wrong current password without changing the account", async () => {
    expect((await request(app).post("/api/auth/change-password").set("Cookie", cookie).set("Origin", origin).send({ currentPassword: "Wrong-Test-Password!", password: "New-Isolated-Password-2026!" })).status).toBe(401);
    expect((await signIn(initial)).status).toBe(200);
  });
  it("changes a password and revokes all prior sessions", async () => {
    const r = await request(app).post("/api/auth/change-password").set("Cookie", cookie).set("Origin", origin).send({ currentPassword: initial, password: "New-Isolated-Password-2026!" });
    expect(r.status).toBe(200);
    expect((await request(app).get("/api/auth/me").set("Cookie", cookie)).status).toBe(401);
    expect((await signIn(initial)).status).toBe(401); expect((await signIn("New-Isolated-Password-2026!")).status).toBe(200);
  });
  it("a recovery token can be consumed once even concurrently", async () => {
    const token = await issuePasswordResetToken(prisma, userId);
    const results = await Promise.allSettled([consumePasswordResetToken(prisma, token, "Recovery-Isolated-Test-2026!"), consumePasswordResetToken(prisma, token, "Second-Recovery-Test-2026!")]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
  });
});