import type { PrismaClient } from "@prisma/client";

/** Read-only counts. Unknown records must never be silently labelled or deleted as demo. */
export async function auditProductionData(prisma: PrismaClient) {
  const [orders, testOrders, customers, payments, testPayments, sampleProducts, countedInventory, reviews, campaigns, abandonedCarts, admins] = await Promise.all([
    prisma.order.count(), prisma.order.count({ where: { isTest: true } }), prisma.customer.count(),
    prisma.payment.count(), prisma.payment.count({ where: { isTest: true } }), prisma.product.count({ where: { isSample: true } }),
    prisma.inventory.count({ where: { quantity: { not: null } } }), prisma.review.count(),
    prisma.whatsAppCampaign.count(), prisma.abandonedCheckout.count(), prisma.user.count(),
  ]);
  return { orders, testOrders, customers, payments, testPayments, sampleProducts, countedInventory, reviews, campaigns, abandonedCarts, admins,
    action: testOrders || testPayments || sampleProducts ? "REVIEW_REQUIRED: back up first; remove only positively identified test records during an authorized maintenance window." : "No explicitly marked test orders, payments or sample products found. Unknown data still requires owner review; nothing was deleted." };
}