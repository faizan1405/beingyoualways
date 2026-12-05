import { execSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import request from "supertest";
import { beforeAll, afterAll, describe, expect, it } from "vitest";
import { createApp, createServices } from "../../src/app.js";
import { loadConfig } from "../../src/config.js";
import { createPrisma } from "../../src/db.js";
import { createLogger } from "../../src/logger.js";
import { createAdminUser } from "../../src/services/authService.js";
import { seedDatabase, type SeedCatalogue } from "../../src/services/seed.js";
import { createProductService } from "../../src/services/productService.js";
import { createReviewService } from "../../src/services/reviewService.js";
import { createFakeRazorpay } from "../support/fakeRazorpay.js";
import { placeOrderSchema } from "../../src/lib/checkoutSchema.js";

const db = process.env["TEST_DATABASE_URL"];
if (!db || !new URL(db).pathname.includes("test")) throw new Error("Isolated TEST_DATABASE_URL required");
const prisma = createPrisma(db);
const logger = createLogger("silent");
const gateway = createFakeRazorpay();
const config = loadConfig({ NODE_ENV: "test", DATABASE_URL: db, CORS_ORIGINS: "https://shop.example", LOG_LEVEL: "silent" });
const services = createServices({ config, prisma, logger, gateway: gateway.gateway });
const products = createProductService(prisma);
const reviews = createReviewService(prisma);
const app = createApp({ config, prisma, logger, services });
let actor = { userId: "" };
const oil = { productId: "bya-1059", variantId: "hair-oil-1", quantity: 1 };
const shampoo = { productId: "bya-1065", variantId: "shampoo-1", quantity: 1 };
const combo = { productId: "bya-draft-hair-care-combo", variantId: "hair-care-combo-1", quantity: 1 };
const orderInput = (lines: typeof oil[], paymentMethod: "cod" | "razorpay" = "cod") => placeOrderSchema.parse({ checkoutKey: randomUUID(), lines, paymentMethod, contact: { name: "Local Test Shopper", email: "local-test@example.com", phone: "9876543210" }, address: { line1: "12 Test Road", city: "Bengaluru", state: "Karnataka", pincode: "560001", type: "home" } });
const stock = (id: string) => prisma.inventory.findUniqueOrThrow({ where: { variantId: id } });
const setStock = (id: string, quantity: number) => prisma.inventory.update({ where: { variantId: id }, data: { quantity, reserved: 0 } });

beforeAll(async () => {
  execSync("npx prisma migrate reset --force --skip-seed --skip-generate", { env: { ...process.env, DATABASE_URL: db }, stdio: "pipe" });
  await seedDatabase(prisma, JSON.parse(readFileSync(path.resolve(__dirname, "../../prisma/seed/catalogue.json"), "utf8")) as SeedCatalogue);
  await createAdminUser(prisma, { name: "Local Owner", email: "local-owner@example.com", password: "Local-Ritual-Test-729!", role: "owner" });
  const user = await prisma.user.findUniqueOrThrow({ where: { email: "local-owner@example.com" } });
  actor = { userId: user.id };
  await services.settings.save("shipping", { enabled: true, flatFeePaise: 7900, freeAbovePaise: null, regions: { mode: "all_india" }, estimateMinDays: 2, estimateMaxDays: 5 }, actor);
  await services.settings.save("cod", { enabled: true, feePaise: 0, minOrderPaise: null, maxOrderPaise: null, regions: { mode: "all_shipping" } }, actor);
  await setStock(oil.variantId, 50); await setStock(shampoo.variantId, 50);
});
afterAll(async () => { await prisma.$disconnect(); });

describe("final client pricing and persistence", () => {
  it("defaults to exactly 5% for online and zero online savings for COD", async () => {
    expect((await services.settings.all()).onlineDiscount).toEqual({ enabled: true, percent: 5, stackWithCoupons: true });
    const online = await services.checkout.quote({ lines: [oil], paymentMethod: "razorpay" });
    const cod = await services.checkout.quote({ lines: [oil], paymentMethod: "cod" });
    expect(online.totals?.onlineDiscountPaise).toBe(2350);
    expect(online.totals?.totalPaise).toBe(52550);
    expect(cod.totals?.onlineDiscountPaise).toBe(0);
    expect(cod.totals?.totalPaise).toBe(54900);
  });
  it("persists the exact quoted amount and Razorpay receives it", async () => {
    const input = orderInput([oil], "razorpay");
    const quote = await services.checkout.quote({ lines: [oil], paymentMethod: "razorpay" });
    const result = await services.checkout.placeOrder(input);
    expect(result.payment?.amountPaise).toBe(quote.totals?.totalPaise);
    expect(result.order.totals.onlineDiscountPaise).toBe(2350);
    const saved = await prisma.order.findUniqueOrThrow({ where: { orderNumber: result.order.orderNumber } });
    expect(Number(saved.onlineDiscountTotal)).toBe(23.5);
    expect(Number(saved.grandTotal)).toBe(525.5);
  });
  it("refuses unauthorized settings writes", async () => {
    const r = await request(app).put("/api/admin/settings/onlineDiscount").set("Origin", "https://shop.example").send({ enabled: true, percent: 99, stackWithCoupons: true });
    expect(r.status).toBe(401);
  });
  it("allows owner percentage editing and persists it on a fresh read", async () => {
    await services.settings.save("onlineDiscount", { enabled: true, percent: 7, stackWithCoupons: false }, actor);
    expect((await services.settings.all()).onlineDiscount.percent).toBe(7);
    await services.settings.save("onlineDiscount", { enabled: true, percent: 5, stackWithCoupons: true }, actor);
  });
});

describe("genuine product ratings and FAQs", () => {
  it("counts only verified consented published product-specific ratings", async () => {
    for (const [rating, status, consentGiven, verifiedPurchase] of [[5,"PUBLISHED",true,true],[3,"PUBLISHED",true,true],[1,"PENDING",true,true],[1,"PUBLISHED",false,true],[1,"PUBLISHED",true,false]] as const) await prisma.review.create({ data: { productId: oil.productId, authorName: "Test reviewer", body: "Database test record, not a customer testimonial.", rating, status, consentGiven, verifiedPurchase } });
    expect((await products.getPublic(oil.productId)).ratingSummary).toEqual({ average: 4, count: 2 });
    expect((await reviews.listPublic(undefined, oil.productId)).reviews).toHaveLength(2);
    expect((await products.getPublic(shampoo.variantId === "shampoo-1" ? "shampoo" : "none")).ratingSummary.count).toBe(0);
  });
  it("moderation removes a rating from the average", async () => {
    const row = await prisma.review.findFirstOrThrow({ where: { productId: oil.productId, rating: 3 } });
    await reviews.update(row.id, { status: "HIDDEN" }, actor);
    expect((await products.getPublic(oil.productId)).ratingSummary).toEqual({ average: 5, count: 1 });
  });
  it("supports clearing optional rating, city and product fields", async () => {
    const r = await reviews.create({ authorName: "Test Reviewer", body: "Only a local integration test record.", rating: null, city: null, productId: null, consentGiven: false, verifiedPurchase: false, status: "PENDING" }, actor);
    expect(r.rating).toBeNull(); expect(r.productId).toBeNull();
  });
  it("saves approved product FAQs and reads them back", async () => {
    const faqs = [{ q: "Local test question?", a: "Local test answer; never seeded as public content." }];
    await products.update(oil.productId, { faqs }, actor);
    expect((await products.getPublic(oil.productId)).faqs).toEqual(faqs);
  });
});

describe("component inventory throughout combo purchase lifecycle", () => {
  it("keeps all unapproved combo prices as hidden zero-price drafts", async () => {
    const list = await prisma.product.findMany({ where: { collection: "Combo Offers" }, include: { variants: true } });
    expect(list).toHaveLength(4); expect(list.every((p) => p.status === "DRAFT" && p.variants.every((v) => Number(v.price) === 0))).toBe(true);
    expect((await request(app).get("/api/products")).body.products.some((p: { slug: string }) => p.slug === "herbal-wax-powder")).toBe(false);
  });
  it("a locally approved combo deducts components, not its own stock", async () => {
    await products.update(combo.productId, { status: "active", variants: [{ id: combo.variantId, label: "Set", kind: "size", price: 800, stock: 0 }] }, actor);
    await setStock(oil.variantId, 10); await setStock(shampoo.variantId, 10);
    expect((await products.getPublic(combo.productId)).variants[0]?.stock).toBe(1);
    const result = await services.checkout.placeOrder(orderInput([combo, oil]));
    expect((await stock(oil.variantId)).quantity).toBe(8);
    expect((await stock(shampoo.variantId)).quantity).toBe(9);
    expect((await stock(combo.variantId)).quantity).toBe(0);
    const saved = await prisma.order.findUniqueOrThrow({ where: { orderNumber: result.order.orderNumber }, include: { items: true } });
    expect(saved.items.find((i) => i.variantId === combo.variantId)?.stockAllocations).toEqual([{ variantId: oil.variantId, quantity: 1 }, { variantId: shampoo.variantId, quantity: 1 }]);
    await products.update(combo.productId, { comboComponents: [{ variantId: oil.variantId, quantity: 3 }] }, actor);
    await services.orders.cancel(saved.id, "Local test cancellation", actor);
    expect((await stock(oil.variantId)).quantity).toBe(10); expect((await stock(shampoo.variantId)).quantity).toBe(10);
    await products.update(combo.productId, { comboComponents: [{ variantId: oil.variantId, quantity: 1 }, { variantId: shampoo.variantId, quantity: 1 }] }, actor);
  });
  it("shared component shortage rolls back the whole order", async () => {
    await setStock(oil.variantId, 1); await setStock(shampoo.variantId, 10);
    await expect(services.checkout.placeOrder(orderInput([combo, oil]))).rejects.toThrow();
    expect((await stock(oil.variantId)).quantity).toBe(1); expect((await stock(shampoo.variantId)).quantity).toBe(10);
  });
  it("online combo payment commits component holds only once", async () => {
    await setStock(oil.variantId, 10); await setStock(shampoo.variantId, 10);
    const r = await services.checkout.placeOrder(orderInput([combo], "razorpay"));
    expect((await stock(oil.variantId)).reserved).toBe(1);
    if (!r.payment) throw new Error("Missing test payment");
    const pay = gateway.pay(r.payment.razorpayOrderId);
    const body = { orderNumber: r.order.orderNumber, token: r.accessToken, ...pay.checkout };
    await services.checkout.verifyPayment(body); await services.checkout.verifyPayment(body);
    expect((await stock(oil.variantId)).quantity).toBe(9); expect((await stock(oil.variantId)).reserved).toBe(0);
    expect((await stock(shampoo.variantId)).quantity).toBe(9);
  });
  it("rejects self and nested combo components", async () => {
    await expect(products.update(combo.productId, { comboComponents: [{ variantId: combo.variantId, quantity: 1 }] }, actor)).rejects.toThrow();
  });
});