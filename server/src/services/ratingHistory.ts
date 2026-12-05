import { Prisma, type PrismaClient } from "@prisma/client";
import { z } from "zod";
import { badRequest, notFound } from "../errors.js";
import { logActivity, type Actor } from "./activity.js";

export const ratingHistorySchema = z.object({
  average: z.number().finite().min(1).max(5),
  count: z.number().int().min(1).max(1_000_000),
  source: z.string().trim().min(5).max(500),
  throughDate: z.string().datetime().refine((v) => Date.parse(v) <= Date.now(), "Historical cutoff cannot be in the future."),
  verified: z.literal(true),
}).strict();

export function createRatingHistory(prisma: PrismaClient) {
  return {
    get: (productId: string) => prisma.productRatingHistory.findUnique({ where: { productId } }),
    async save(productId: string, input: unknown, actor: Actor) {
      const data = ratingHistorySchema.parse(input);
      if (!(await prisma.product.findUnique({ where: { id: productId }, select: { id: true } }))) throw notFound("Product not found.");
      const throughDate = new Date(data.throughDate);
      // One authoritative snapshot per product: repeated imports replace, never add counts.
      return prisma.$transaction(async (tx) => {
        const row = await tx.productRatingHistory.upsert({ where: { productId }, create: { productId, average: data.average, count: data.count, source: data.source, throughDate, importedById: actor.userId }, update: { average: data.average, count: data.count, source: data.source, throughDate, importedById: actor.userId } });
        await logActivity(tx, actor, { action: "rating.history_import", entityType: "product", entityId: productId, summary: "Replaced verified historical rating snapshot", meta: { average: data.average, count: data.count, throughDate: data.throughDate } as Prisma.InputJsonValue });
        return row;
      });
    },
    async remove(productId: string, actor: Actor) {
      if (!productId) throw badRequest("Product required.");
      await prisma.$transaction(async (tx) => {
        await tx.productRatingHistory.deleteMany({ where: { productId } });
        await logActivity(tx, actor, { action: "rating.history_remove", entityType: "product", entityId: productId, summary: "Removed historical rating snapshot" });
      });
      return { removed: true };
    },
  };
}