import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import { api, formatApiErrorDetail } from "../lib/api";
import GradientButton from "../components/GradientButton";
import Logo from "../components/Logo";
import OtpStep from "../components/OtpStep";
import ThemeToggle from "../components/ThemeToggle";

export default function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [challenge, setChallenge] = useState(null);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const { data } = await api.post("/auth/login", { email, password });
      setChallenge(data);
    } catch (err) {
      setError(formatApiErrorDetail(err.response?.data?.detail) || "Login failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-surface overflow-hidden flex items-center justify-center p-6" data-testid="login-page">
      <div className="absolute top-5 right-5 z-20"><ThemeToggle /></div>

      <div className="relative z-10 w-full max-w-md">
        <div className="flex justify-center mb-8"><Logo testId="logo-link" /></div>

        <div className="glass-card rounded-[1.5rem] p-8 sm:p-10 shadow-card animate-fade-up" data-testid="login-card">
          {challenge ? (
            <OtpStep
              challenge={challenge}
              onChallenge={setChallenge}
              onVerified={() => navigate("/dashboard", { replace: true })}
              onBack={() => { setChallenge(null); setPassword(""); }}
            />
          ) : (
            <>
          <p className="tracking-[0.28em] text-[11px] font-semibold text-brand-tertiary mb-3 uppercase">Welcome back</p>
          <h1 className="font-heading font-extrabold text-3xl sm:text-4xl tracking-tighter leading-[1.05]">
            Sign in to your <span className="text-gradient">moments.</span>
          </h1>

          <form onSubmit={onSubmit} className="mt-8 space-y-4" data-testid="login-form">
            <div>
              <label htmlFor="login-email" className="text-xs text-fg-subtle font-body mb-1 block">Email</label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-12 px-4 rounded-xl font-body text-sm input-surface"
                placeholder="you@studio.com"
                data-testid="login-email-input"
              />
            </div>
            <div>
              <label htmlFor="login-password" className="text-xs text-fg-subtle font-body mb-1 block">Password</label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-12 pl-4 pr-12 rounded-xl font-body text-sm input-surface"
                  placeholder="••••••••"
                  data-testid="login-password-input"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-1 top-1 h-10 w-10 rounded-lg text-fg-subtle hover:text-fg flex items-center justify-center"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-xl p-3 input-error" role="alert">
                <p className="text-sm text-brand-error font-body" data-testid="login-error">{error}</p>
              </div>
            )}

            <div className="pt-2">
              <GradientButton type="submit" loading={submitting} testId="login-submit-button">
                Sign in
              </GradientButton>
            </div>
          </form>
            </>
          )}
        </div>

        <p className="mt-6 text-center text-sm text-fg-muted font-body">
          New here?{" "}
          <Link to="/register" className="text-brand-primary hover:text-brand-secondary underline underline-offset-4" data-testid="go-to-register-link">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
