import type { PrismaClient } from "@prisma/client";
import { conflict } from "../errors.js";
import { createAdminUser } from "./authService.js";

export const OWNER_EMAIL = "admin@beingyoualways.com";

/** Console-only bootstrap. Redeployment never resets an existing owner's credentials. */
export async function ensureOwner(prisma: PrismaClient, password: string) {
  const existing = await prisma.user.findUnique({ where: { email: OWNER_EMAIL }, include: { roles: { include: { role: true } } } });
  if (existing) {
    if (!existing.isActive || !existing.roles.some((r) => r.role.key === "owner")) throw conflict("The owner email already exists without active owner access. Review it privately; setup will not elevate or reactivate an account.");
    return { created: false, userId: existing.id };
  }
  const user = await createAdminUser(prisma, { email: OWNER_EMAIL, name: "Store Owner", password, role: "owner" }, { allowAdditional: true });
  return { created: true, userId: user.id };
}