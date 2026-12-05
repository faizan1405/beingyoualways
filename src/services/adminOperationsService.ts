import { apiRequest } from "./api";
export interface OperationStatus {
  environment: string;
  integrations: { razorpay: string; google: string; whatsapp: string; smtp: string };
  jobs: { whatsapp: boolean; paymentSweepMinutes: number };
  data: { testOrders: number; testPayments: number; sampleProducts: number; action: string };
}
export interface ActivityPage { entries: { id: string; action: string; entityType: string; summary: string; createdAt: string }[]; count: number; page: number; pageSize: number }
export const adminOperationsService = {
  status: () => apiRequest<OperationStatus>("/api/admin/operations/status"),
  activity: (page: number) => apiRequest<ActivityPage>(`/api/admin/operations/activity?page=${page}`),
};