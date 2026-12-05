import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Panel, adminInput, adminLabel } from "@/components/admin/AdminUI";
import { Button } from "@/components/ui/button";
import type { Category } from "@/lib/types";
import { categoryService } from "@/services/categoryService";
import { LiveState, useLive } from "./shared";

export function LiveCategories() {
  const { data, error, loading, reload } = useLive(() => categoryService.list(), []);
  return <Panel title="Catalogue categories">
    {!data ? <LiveState error={error} loading={loading} onRetry={() => void reload()} /> : <div className="grid gap-6 lg:grid-cols-3">{data.map((category) => <CategoryForm key={category.slug} category={category} />)}</div>}
  </Panel>;
}
function CategoryForm({ category }: { category: Category }) {
  const [draft, setDraft] = useState(category);
  const [busy, setBusy] = useState(false);
  const save = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true);
    try { setDraft(await categoryService.save(draft.slug, { name: draft.name, tagline: draft.tagline, description: draft.description })); toast.success("Category saved to the database."); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Category was not saved."); }
    finally { setBusy(false); }
  };
  return <form onSubmit={(e) => void save(e)} className="space-y-3">
    <div><label htmlFor={`category-${draft.slug}`} className={adminLabel}>Category name</label><input id={`category-${draft.slug}`} className={adminInput} required minLength={2} maxLength={120} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></div>
    <div><label htmlFor={`tagline-${draft.slug}`} className={adminLabel}>Tagline</label><input id={`tagline-${draft.slug}`} className={adminInput} maxLength={200} value={draft.tagline} onChange={(e) => setDraft({ ...draft, tagline: e.target.value })} /></div>
    <div><label htmlFor={`description-${draft.slug}`} className={adminLabel}>Description</label><textarea id={`description-${draft.slug}`} className={`${adminInput} h-auto py-2`} rows={3} maxLength={4000} value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} /></div>
    <Button type="submit" variant="outline" disabled={busy}>Save {category.name}</Button>
  </form>;
}