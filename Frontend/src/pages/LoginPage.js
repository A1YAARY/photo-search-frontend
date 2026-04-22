import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, formatApiErrorDetail } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import GradientButton from "../components/GradientButton";

export default function LoginPage() {
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const { data } = await api.post("/auth/login", { email, password });
      setUser(data);
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(formatApiErrorDetail(err.response?.data?.detail) || "Login failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-surface overflow-hidden flex items-center justify-center p-6" data-testid="login-page">
      <div className="absolute inset-0 dots-texture pointer-events-none" />
      <div className="absolute -z-0 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-gradient-cta blob" />

      <div className="relative z-10 w-full max-w-md">
        <Link to="/" className="flex items-center gap-2 justify-center mb-8" data-testid="logo-link">
          <span className="h-9 w-9 rounded-xl bg-gradient-cta flex items-center justify-center">
            <span className="h-3 w-3 rounded-sm bg-surface" />
          </span>
          <span className="font-heading font-extrabold text-xl tracking-tight">FaceFind</span>
        </Link>

        <div className="glass-card rounded-[1.5rem] p-8 sm:p-10 shadow-2xl shadow-black/50 animate-fade-up" data-testid="login-card">
          <p className="uppercase tracking-[0.28em] text-[11px] font-semibold text-brand-tertiary mb-3">Welcome back</p>
          <h1 className="font-heading font-extrabold text-3xl sm:text-4xl tracking-tighter leading-[1.05]">
            Sign in to your <span className="text-gradient">moments.</span>
          </h1>

          <form onSubmit={onSubmit} className="mt-8 space-y-3" data-testid="login-form">
            <div>
              <label className="text-xs text-[#8a8fb4] font-body mb-1 block">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-12 px-4 rounded-xl font-body text-sm input-surface"
                placeholder="you@studio.com"
                data-testid="login-email-input"
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs text-[#8a8fb4] font-body">Password</label>
                <button
                  type="button"
                  className="text-xs text-brand-tertiary hover:text-brand-primary transition-colors"
                  data-testid="forgot-password-link"
                  onClick={() => setError("Password reset will be available soon.")}
                >
                  Forgot password?
                </button>
              </div>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full h-12 px-4 rounded-xl font-body text-sm input-surface"
                placeholder="••••••••"
                data-testid="login-password-input"
              />
            </div>

            {error && (
              <div className="rounded-xl p-3 input-error">
                <p className="text-sm text-brand-error font-body" data-testid="login-error">{error}</p>
              </div>
            )}

            <div className="pt-2">
              <GradientButton type="submit" loading={submitting} testId="login-submit-button">
                Sign in
              </GradientButton>
            </div>
          </form>
        </div>

        <p className="mt-6 text-center text-sm text-[#a7aac9] font-body">
          New here?{" "}
          <Link to="/register" className="text-brand-primary hover:text-brand-secondary underline underline-offset-4" data-testid="go-to-register-link">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
