import { useState } from "react";
import { toast } from "sonner";
import { Panel } from "@/components/admin/AdminUI";
import { Switch } from "@/components/ui/switch";
import { customerMediaService } from "@/services/testimonialService";
import { liveCustomerMedia } from "@/services/liveCustomerMedia";
import { LiveState, useLive } from "./shared";

export function LiveBrandMedia() {
  const { data, setData, loading, error, reload } = useLive(() => liveCustomerMedia.read(), []);
  const [busy, setBusy] = useState<string | null>(null);
  const change = async (kind: "photos" | "videos", id: string, published: boolean) => {
    setBusy(id);
    try { await liveCustomerMedia.set(kind, id, published); setData(await liveCustomerMedia.read()); toast.success("Customer media visibility saved to the database."); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Visibility was not saved."); }
    finally { setBusy(null); }
  };
  return <Panel title="Original-site customer photos & videos">
    {!data ? <LiveState error={error} loading={loading} onRetry={() => void reload()} /> : <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {customerMediaService.serverPhotoStories().map((p) => <label key={p.id} className="flex items-center justify-between gap-3 text-sm"><span>{p.city} photo story</span><Switch aria-label={`Publish ${p.city} photo story`} checked={data.photos[p.id] ?? p.published} disabled={busy !== null || !p.consent} onCheckedChange={(on) => void change("photos", p.id, on)} /></label>)}
      {customerMediaService.serverVideoReviews().map((v, i) => <label key={v.id} className="flex items-center justify-between gap-3 text-sm"><span>{v.title} {i + 1}</span><Switch aria-label={`Publish customer video ${i + 1}`} checked={data.videos[v.id] ?? v.published} disabled={busy !== null || !v.consent} onCheckedChange={(on) => void change("videos", v.id, on)} /></label>)}
    </div>}
  </Panel>;
}