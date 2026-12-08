import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase.js";

export default function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [recoveryReady, setRecoveryReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!supabase) {
      setError("Password reset is temporarily unavailable. Please try again later.");
      return undefined;
    }

    let active = true;
    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (active && event === "PASSWORD_RECOVERY" && session) {
        setRecoveryReady(true);
        setError("");
      }
    });

    supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!active) return;
      if (data.session) {
        setRecoveryReady(true);
      } else if (sessionError) {
        setError("This reset link is invalid or has expired. Request a new password reset link.");
      } else {
        setError("Open the password reset link from your email to continue.");
      }
    });

    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setNotice("");

    if (!supabase) {
      setError("Password reset is temporarily unavailable. Please try again later.");
      return;
    }
    if (password.length < 8) {
      setError("Your new password must contain at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("New password and confirm password do not match.");
      return;
    }

    setBusy(true);
    try {
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      if (!sessionData.session || !recoveryReady) {
        throw new Error("Your reset session is invalid or has expired. Request a new reset link.");
      }

      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;

      setNotice("Your password has been updated successfully. Redirecting you to login…");
      setPassword("");
      setConfirmPassword("");
      await supabase.auth.signOut();
      window.setTimeout(() => {
        window.location.replace(`${window.location.origin}/#login`);
      }, 900);
    } catch (err) {
      setError(err?.message || "Unable to update your password. Please request a new reset link.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="auth-page reset-password-page">
      <div className="auth-heading">
        <span className="eyebrow">ACCOUNT SECURITY</span>
        <h1>Create a new password</h1>
        <p>Choose a strong password to secure your Complaint Portal account.</p>
      </div>
      <div className="auth-panel reset-password-panel">
        <form className="auth-form" onSubmit={submit}>
          <h3>Reset your password</h3>
          <p className="reset-password-help">
            Enter a new password with at least 8 characters, then confirm it.
          </p>
          <label>
            New password
            <div className="password-input">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={8}
                autoComplete="new-password"
                name="new-password"
                required
                disabled={!recoveryReady || busy}
                placeholder="Enter new password (8+ characters)"
              />
              <button type="button" onClick={() => setShowPassword((value) => !value)}>
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </label>
          <label>
            Confirm new password
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              minLength={8}
              autoComplete="new-password"
              name="confirm-new-password"
              required
              disabled={!recoveryReady || busy}
              placeholder="Re-enter new password"
            />
          </label>
          {!recoveryReady && !error && (
            <p className="info" role="status">Verifying your password reset link…</p>
          )}
          {error && <p className="error" role="alert">{error}</p>}
          {notice && <p className="info" role="status">{notice}</p>}
          <button className="btn btn-primary auth-submit" type="submit" disabled={!recoveryReady || busy}>
            {busy ? "Updating password…" : "Update password →"}
          </button>
          <p className="auth-switch">
            Remembered your password? <a href="#login">Back to login</a>
          </p>
        </form>
      </div>
    </section>
  );
}
