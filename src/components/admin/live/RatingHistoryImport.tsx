import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Panel, adminInput, adminLabel } from "@/components/admin/AdminUI";
import { Button } from "@/components/ui/button";
import { useAllProducts } from "@/hooks/use-demo-store";
import { adminContent } from "@/services/adminContentService";

export function RatingHistoryImport() {
  const products = useAllProducts();
  const [productId, setProductId] = useState("");
  const [average, setAverage] = useState("");
  const [count, setCount] = useState("");
  const [source, setSource] = useState("");
  const [throughDate, setThroughDate] = useState("");
  const [verified, setVerified] = useState(false);
  const [busy, setBusy] = useState(false);
  const [hasHistory, setHasHistory] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const load = async (id: string) => {
    setProductId(id); setLoaded(false); setHasHistory(false); setVerified(false);
    setAverage(""); setCount(""); setSource(""); setThroughDate("");
    if (!id) return;
    setBusy(true);
    try {
      const history = await adminContent.ratingHistory(id);
      if (history) { setAverage(String(Number(history.average))); setCount(String(history.count)); setSource(history.source); setThroughDate(history.throughDate.slice(0, 16)); setHasHistory(true); }
      setLoaded(true);
    } catch (e) { toast.error(e instanceof Error ? e.message : "Rating history could not be loaded."); }
    finally { setBusy(false); }
  };
  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!verified || !productId || !loaded) return;
    setBusy(true);
    try {
      await adminContent.saveRatingHistory(productId, { average: Number(average), count: Number(count), source, throughDate: new Date(`${throughDate}:00Z`).toISOString(), verified: true });
      setHasHistory(true); toast.success("Verified rating history saved to the database.");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Rating history was not saved."); }
    finally { setBusy(false); }
  };
  return <Panel title="Verified historical ratings">
    <form onSubmit={(e) => void save(e)} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <div className="sm:col-span-2"><label htmlFor="history-product" className={adminLabel}>Product</label><select id="history-product" className={adminInput} value={productId} disabled={busy} onChange={(e) => void load(e.target.value)}><option value="">Choose a product</option>{products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
      <div><label htmlFor="history-average" className={adminLabel}>Verified average (1–5)</label><input id="history-average" className={adminInput} type="number" min="1" max="5" step="0.0001" required value={average} onChange={(e) => setAverage(e.target.value)} /></div>
      <div><label htmlFor="history-count" className={adminLabel}>Genuine rating count</label><input id="history-count" className={adminInput} type="number" min="1" max="1000000" step="1" required value={count} onChange={(e) => setCount(e.target.value)} /></div>
      <div className="sm:col-span-2"><label htmlFor="history-source" className={adminLabel}>Evidence / source reference</label><input id="history-source" className={adminInput} minLength={5} maxLength={500} required value={source} onChange={(e) => setSource(e.target.value)} /></div>
      <div className="sm:col-span-2"><label htmlFor="history-cutoff" className={adminLabel}>History includes ratings through (UTC)</label><input id="history-cutoff" className={adminInput} type="datetime-local" required value={throughDate} onChange={(e) => setThroughDate(e.target.value)} /></div>
      <label className="flex items-center gap-2 text-sm sm:col-span-2 lg:col-span-4"><input type="checkbox" checked={verified} onChange={(e) => setVerified(e.target.checked)} /> I have verified these are genuine product-specific ratings, not sample numbers.</label>
      <p className="text-xs text-muted-foreground sm:col-span-2 lg:col-span-4">A saved import replaces the previous historical snapshot. Only reviews recorded after its cutoff are added, so already-imported ratings are not counted twice.</p>
      <div className="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-4"><Button type="submit" variant="lux" disabled={busy || !loaded || !verified}>{hasHistory ? "Replace verified history" : "Import verified history"}</Button>{hasHistory && <Button type="button" variant="outline" disabled={busy} onClick={() => { setBusy(true); void adminContent.removeRatingHistory(productId).then(() => { setHasHistory(false); setAverage(""); setCount(""); toast.success("Historical snapshot removed; eligible reviews remain."); }).catch((e: Error) => toast.error(e.message)).finally(() => setBusy(false)); }}>Remove historical import</Button>}</div>
    </form>
  </Panel>;
}