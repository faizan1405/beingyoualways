import { describe, expect, it } from "vitest";
import { loadConfig } from "../../src/config.js";
import { WA_ENV } from "../support/fakeMeta.js";
const base = { NODE_ENV: "production", STORE_ENVIRONMENT: "production", DATABASE_URL: "mysql://u:p@h/test", CORS_ORIGINS: "https://shop.example", PUBLIC_SITE_URL: "https://shop.example", MEDIA_ROOT: "/private/media", ORDER_LINK_SECRET: "isolated-test-signing-value-40-characters" };
const providers = {
  RAZORPAY_KEY_ID: "rzp_test_ABC123", RAZORPAY_KEY_SECRET: "isolated-test-value", RAZORPAY_WEBHOOK_SECRET: "isolated-test-hook",
  AUTH_GOOGLE_ID: "123456789-abcdefghij.apps.googleusercontent.com", AUTH_GOOGLE_SECRET: "isolated-test-google", GOOGLE_REDIRECT_URL: "https://api.example/api/auth/google/callback", AUTH_SECRET: "isolated-google-signing-value-40-characters",
  MAIL_TRANSPORT: "smtp", SMTP_HOST: "smtp.example", SMTP_USER: "test@example.com", SMTP_PASSWORD: "isolated-mail-test-value",
  ...WA_ENV,
};
describe("explicit production integration activation", () => {
  it("keeps all services disabled even with complete credentials", () => {
    const c = loadConfig({ ...base, ...providers }, "/srv/app/server");
    expect(c.razorpay).toBeNull(); expect(c.google).toBeNull(); expect(c.whatsapp).toBeNull(); expect(c.mail).toBeNull(); expect(c.whatsappWorker).toBe(false);
  });
  it("activates only the provider explicitly enabled", () => {
    const c = loadConfig({ ...base, ...providers, RAZORPAY_ENABLED: "true" }, "/srv/app/server");
    expect(c.razorpay?.mode).toBe("test"); expect(c.google).toBeNull(); expect(c.whatsapp).toBeNull(); expect(c.mail).toBeNull();
  });
  it("refuses activation without complete credentials", () => expect(() => loadConfig({ ...base, GOOGLE_ENABLED: "true" }, "/srv/app/server")).toThrow(/GOOGLE_ENABLED=true requires/));
});