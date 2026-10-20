import { useEffect, useRef, useState } from "react";
import { api, formatApiErrorDetail } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import GradientButton from "./GradientButton";

/**
 * Second step of sign-in / sign-up: the 6-digit code we emailed.
 * `challenge` is the { mfaToken, email, resendAfterSeconds } the server returned after the password step.
 */
export default function OtpStep({ challenge, onChallenge, onVerified, onBack }) {
  const { setUser } = useAuth();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [cooldown, setCooldown] = useState(challenge.resendAfterSeconds || 60);
  const inputRef = useRef(null);

  useEffect(() => { inputRef.current?.focus(); }, []);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const verify = async (value) => {
    setError("");
    setSubmitting(true);
    try {
      const { data } = await api.post("/auth/verify-otp", { mfaToken: challenge.mfaToken, code: value });
      setUser(data);
      onVerified();
    } catch (err) {
      setError(formatApiErrorDetail(err.response?.data?.detail) || "Verification failed");
      setCode("");
      inputRef.current?.focus();
    } finally {
      setSubmitting(false);
    }
  };

  const onChange = (e) => {
    const value = e.target.value.replace(/\D/g, "").slice(0, 6);
    setCode(value);
    if (value.length === 6 && !submitting) verify(value);
  };

  const resend = async () => {
    setError("");
    setInfo("");
    try {
      const { data } = await api.post("/auth/resend-otp", { mfaToken: challenge.mfaToken });
      onChallenge(data);
      setCooldown(data.resendAfterSeconds || 60);
      setInfo("A new code is on its way.");
    } catch (err) {
      setError(formatApiErrorDetail(err.response?.data?.detail) || "Could not resend the code");
    }
  };

  return (
    <form
      onSubmit={(e) => { e.preventDefault(); if (code.length === 6) verify(code); }}
      className="space-y-4"
      data-testid="otp-form"
    >
      <p className="tracking-[0.28em] text-[11px] font-semibold text-brand-tertiary uppercase">Two-step verification</p>
      <h1 className="font-heading font-extrabold text-3xl tracking-tighter leading-[1.05]">Check your email</h1>
      <p className="text-sm text-fg-muted font-body">
        We sent a 6-digit code to <span className="text-fg font-semibold">{challenge.email}</span>. It expires in 10 minutes.
      </p>

      <input
        ref={inputRef}
        value={code}
        onChange={onChange}
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        aria-label="6-digit verification code"
        className="w-full h-14 px-4 rounded-xl font-heading text-2xl tracking-[0.6em] text-center input-surface"
        placeholder="••••••"
        data-testid="otp-input"
      />

      {error && (
        <div className="rounded-xl p-3 input-error" role="alert">
          <p className="text-sm text-brand-error font-body" data-testid="otp-error">{error}</p>
        </div>
      )}
      {info && <p className="text-sm text-fg-muted font-body">{info}</p>}

      <GradientButton type="submit" loading={submitting} disabled={code.length !== 6} testId="otp-submit-button">
        Verify &amp; continue
      </GradientButton>

      <div className="flex items-center justify-between text-sm font-body">
        <button type="button" onClick={onBack} className="text-fg-muted hover:text-fg underline underline-offset-4">
          Back
        </button>
        <button
          type="button"
          onClick={resend}
          disabled={cooldown > 0}
          className="text-brand-primary hover:text-brand-secondary underline underline-offset-4 disabled:opacity-50 disabled:no-underline"
          data-testid="otp-resend-button"
        >
          {cooldown > 0 ? `Resend code in ${cooldown}s` : "Resend code"}
        </button>
      </div>
    </form>
  );
}
