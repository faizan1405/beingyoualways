import { Router } from "express";
import type { PrismaClient } from "@prisma/client";
import type { Config } from "../config.js";
import { requirePermission } from "../middleware/auth.js";
import { auditProductionData } from "../services/productionAudit.js";

export function operationsRoutes(prisma: PrismaClient, config: Config) {
  const r = Router();
  r.use(requirePermission("users.manage"));
  r.use((_req, res, next) => { res.setHeader("Cache-Control", "no-store"); next(); });
  r.get("/status", async (_req, res) => res.json({
    environment: config.deployment,
    integrations: { razorpay: config.razorpay?.mode ?? "disabled", google: config.google ? "enabled" : "disabled", whatsapp: config.whatsapp ? "enabled" : "disabled", smtp: config.mail ? "enabled" : "disabled" },
    jobs: { whatsapp: config.whatsappWorker, paymentSweepMinutes: 5 },
    data: await auditProductionData(prisma),
  }));
  r.get("/activity", async (req, res) => {
    const page = Math.max(0, Math.min(10000, Math.floor(Number(req.query["page"]) || 0)));
    const [entries, count] = await Promise.all([
      prisma.adminActivityLog.findMany({ orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 50, skip: page * 50, select: { id: true, action: true, entityType: true, summary: true, createdAt: true } }),
      prisma.adminActivityLog.count(),
    ]);
    res.json({ entries: entries.map((entry) => ({ ...entry, id: entry.id.toString() })), count, page, pageSize: 50 });
  });
  return r;
}