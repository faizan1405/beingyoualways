import { useState } from "react";
import { ArrowLeft, ArrowRight, RefreshCw } from "lucide-react";
import { Panel } from "@/components/admin/AdminUI";
import { Button } from "@/components/ui/button";
import { adminAuthService } from "@/services/adminAuthService";
import { adminOperationsService } from "@/services/adminOperationsService";
import { LiveState, useLive } from "./shared";

export function LiveOperations() {
  return adminAuthService.current()?.permissions?.includes("users.manage") ? <Operations /> : null;
}
function Operations() {
  const [page, setPage] = useState(0);
  const status = useLive(() => adminOperationsService.status(), []);
  const activity = useLive(() => adminOperationsService.activity(page), [page]);
  return <>
    <Panel title="Integrations & operations" action={<Button variant="ghost" size="icon" aria-label="Refresh operations" onClick={() => void status.reload()}><RefreshCw className="size-4" /></Button>}>
      {!status.data ? <LiveState error={status.error} loading={status.loading} onRetry={() => void status.reload()} /> : <div className="space-y-4">
        <dl className="grid gap-3 sm:grid-cols-4">{Object.entries(status.data.integrations).map(([key, value]) => <div key={key}><dt className="text-xs text-muted-foreground">{key === "smtp" ? "SMTP email" : key === "google" ? "Google sign-in" : key === "whatsapp" ? "WhatsApp" : "Razorpay"}</dt><dd className="mt-1 text-sm font-medium capitalize">{value}</dd></div>)}</dl>
        <p className="text-xs text-muted-foreground">Environment: {status.data.environment}. Payment sweep: every {status.data.jobs.paymentSweepMinutes} minutes. WhatsApp worker: {status.data.jobs.whatsapp ? "enabled" : "disabled"}.</p>
        <p className="text-sm">Marked test orders: {status.data.data.testOrders} · Test payments: {status.data.data.testPayments} · Sample products: {status.data.data.sampleProducts}</p>
        <p className="text-xs text-muted-foreground">Backups and restoration run privately on Hostinger. No data is deleted by this screen.</p>
      </div>}
    </Panel>
    <Panel title="Security & activity log" action={<Button variant="ghost" size="icon" aria-label="Refresh activity log" onClick={() => void activity.reload()}><RefreshCw className="size-4" /></Button>}>
      {!activity.data ? <LiveState error={activity.error} loading={activity.loading} onRetry={() => void activity.reload()} /> : <>
        {activity.data.entries.length ? <ul className="divide-y divide-border">{activity.data.entries.map((entry) => <li key={entry.id} className="grid gap-1 py-3 sm:grid-cols-[160px_1fr]"><time className="text-xs text-muted-foreground">{new Date(entry.createdAt).toLocaleString()}</time><div><p className="text-sm">{entry.summary}</p><p className="mt-1 text-xs text-muted-foreground">{entry.action} · {entry.entityType}</p></div></li>)}</ul> : <p className="text-sm text-muted-foreground">No recorded administrative activity.</p>}
        <div className="mt-4 flex items-center justify-between gap-2"><span className="text-xs text-muted-foreground">{activity.data.count} events · Page {page + 1}</span><div className="flex gap-1"><Button variant="outline" size="icon" aria-label="Previous activity page" disabled={page === 0 || activity.loading} onClick={() => setPage((p) => p - 1)}><ArrowLeft /></Button><Button variant="outline" size="icon" aria-label="Next activity page" disabled={(page + 1) * activity.data.pageSize >= activity.data.count || activity.loading} onClick={() => setPage((p) => p + 1)}><ArrowRight /></Button></div></div>
      </>}
    </Panel>
  </>;
}