import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Panel, adminInput, adminLabel } from "@/components/admin/AdminUI";
import { Button } from "@/components/ui/button";
import { adminAuthService } from "@/services/adminAuthService";

export function PasswordChange() {
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (password !== confirm) { toast.error("Passwords do not match."); return; }
    setBusy(true);
    try {
      await adminAuthService.changePassword(current, password);
      setCurrent(""); setPassword(""); setConfirm(""); setDone(true);
      toast.success("Password changed. Sign in again with your new password.");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Password was not changed."); }
    finally { setBusy(false); }
  };
  return <Panel title="Admin password">
    {done ? <p role="status" className="text-sm text-primary">Password changed; all previous sessions are closed. Sign in again.</p> : <form onSubmit={(e) => void submit(e)} className="grid gap-4 sm:grid-cols-3">
      <div><label htmlFor="admin-current-password" className={adminLabel}>Current password</label><input id="admin-current-password" type="password" autoComplete="current-password" required className={adminInput} value={current} onChange={(e) => setCurrent(e.target.value)} /></div>
      <div><label htmlFor="admin-new-password" className={adminLabel}>New password (12+ characters)</label><input id="admin-new-password" type="password" autoComplete="new-password" minLength={12} maxLength={200} required className={adminInput} value={password} onChange={(e) => setPassword(e.target.value)} /></div>
      <div><label htmlFor="admin-confirm-password" className={adminLabel}>Confirm new password</label><input id="admin-confirm-password" type="password" autoComplete="new-password" required className={adminInput} value={confirm} onChange={(e) => setConfirm(e.target.value)} /></div>
      <Button type="submit" variant="lux" disabled={busy}>Change password</Button>
    </form>}
  </Panel>;
}