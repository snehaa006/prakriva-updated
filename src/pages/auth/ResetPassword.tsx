// Where the emailed reset link lands. Supabase turns the link into a session
// while the page loads; without one, the link was old or already used.

import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Loader2 } from "@/components/ui/icons";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { describeAuthError, hasSession, setNewPassword } from "@/services/authService";

import { AuthShell } from "./AuthShell";
import { PasswordInput } from "./PasswordInput";

const ResetPassword = () => {
  const navigate = useNavigate();
  const [link, setLink] = useState<"checking" | "good" | "spent">("checking");
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let live = true;
    hasSession().then(
      (ok) => live && setLink(ok ? "good" : "spent"),
      () => live && setLink("spent"),
    );
    return () => {
      live = false;
    };
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      await setNewPassword(password);
      toast.success("Password changed");
      navigate("/redirect", { replace: true });
    } catch (error) {
      toast.error(describeAuthError(error));
      setSaving(false);
    }
  };

  return (
    <AuthShell photo="meadow" progress={link !== "good" ? 0.2 : password.length >= 6 ? 1 : 0.6} line="Nearly back in" detail="Your plan and your logs are where you left them.">
      <div>
        {link === "checking" && (
          <p role="status" className="flex items-center gap-3 text-body">
            <Loader2 aria-hidden className="h-5 w-5 animate-spin" /> Checking your link
          </p>
        )}
        {link === "spent" && (
          <>
            <h1 className="font-display text-page">This link has run out</h1>
            <p className="mt-2 text-body text-foreground-secondary">Reset links work once and for a short time. Ask for a new one and use the latest email.</p>
            <Button asChild size="lg" className="mt-7 w-full">
              <Link to="/auth/patient?mode=forgot">Send a new link</Link>
            </Button>
          </>
        )}
        {link === "good" && (
          <form onSubmit={save}>
            <h1 className="font-display text-page">Choose a new password</h1>
            <div className="mt-7 space-y-1.5">
              <Label htmlFor="new-password">New password</Label>
              <PasswordInput id="new-password" autoComplete="new-password" minLength={6} required value={password} onChange={(e) => setPassword(e.target.value)} disabled={saving} aria-describedby="new-password-help" />
              <p id="new-password-help" className="text-footnote text-foreground-secondary">At least 6 characters.</p>
            </div>
            <Button type="submit" size="lg" className="mt-6 w-full" disabled={saving}>
              {saving && <Loader2 className="animate-spin" />} Save password
            </Button>
          </form>
        )}
      </div>
    </AuthShell>
  );
};

export default ResetPassword;
