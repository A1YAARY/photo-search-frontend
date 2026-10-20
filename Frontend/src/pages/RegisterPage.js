import { useState, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Camera, Check, Eye, EyeOff } from "lucide-react";
import Logo from "../components/Logo";
import ThemeToggle from "../components/ThemeToggle";
import { api, formatApiErrorDetail } from "../lib/api";
import OtpStep from "../components/OtpStep";
import GradientButton from "../components/GradientButton";

const fileToDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = reject;
    r.readAsDataURL(file);
  });

function PasswordInput({ value, onChange, className, testId, autoComplete }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        type={show ? "text" : "password"}
        value={value}
        onChange={onChange}
        autoComplete={autoComplete}
        className={`${className} pr-12`}
        placeholder="••••••••"
        data-testid={testId}
      />
      <button
        type="button"
        onClick={() => setShow((v) => !v)}
        aria-label={show ? "Hide password" : "Show password"}
        className="absolute right-1 top-1 h-10 w-10 rounded-lg text-fg-subtle hover:text-fg flex items-center justify-center"
      >
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

export default function RegisterPage() {
  const navigate = useNavigate();
  const fileInput = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [preview, setPreview] = useState(null);
  const [form, setForm] = useState({
    firstName: "", lastName: "", email: "", phone: "",
    password: "", confirmPassword: "",
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");
  const [challenge, setChallenge] = useState(null);

  const update = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleFile = async (file) => {
    if (!file || !file.type.startsWith("image/")) return;
    if (file.size > 5 * 1024 * 1024) {
      setErrors((er) => ({ ...er, profilePhoto: "Image must be under 5MB" }));
      return;
    }
    const url = await fileToDataUrl(file);
    setPreview(url);
    setErrors((er) => ({ ...er, profilePhoto: undefined }));
  };

  const onDrop = (e) => {
    e.preventDefault(); setDragging(false);
    const f = e.dataTransfer.files?.[0];
    if (f) handleFile(f);
  };

  const validate = () => {
    const e = {};
    if (!form.firstName.trim()) e.firstName = "First name is required";
    if (!form.lastName.trim()) e.lastName = "Last name is required";
    if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = "Enter a valid email";
    if (!/^[+\d][\d\s().-]{4,}$/.test(form.phone)) e.phone = "Enter a valid phone";
    if (form.password.length < 6) e.password = "Min 6 characters";
    if (form.password !== form.confirmPassword) e.confirmPassword = "Passwords do not match";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const onSubmit = async (ev) => {
    ev.preventDefault();
    setServerError("");
    if (!validate()) return;
    setSubmitting(true);
    try {
      const { data } = await api.post("/auth/register", {
        firstName: form.firstName,
        lastName: form.lastName,
        email: form.email,
        phone: form.phone,
        password: form.password,
        profilePhoto: preview,
      });
      setChallenge(data);
    } catch (err) {
      setServerError(formatApiErrorDetail(err.response?.data?.detail) || "Registration failed");
    } finally {
      setSubmitting(false);
    }
  };

  const inputCls = (hasErr) =>
    `w-full h-12 px-4 rounded-xl font-body text-sm input-surface ${hasErr ? "input-error" : ""}`;

  return (
    <div className="relative min-h-screen bg-surface overflow-hidden" data-testid="register-page">

      <div className="relative z-10 max-w-7xl mx-auto px-6 lg:px-12 py-10">
        <div className="flex items-center justify-between mb-16">
          <Logo testId="back-home-link" />
          <div className="flex items-center gap-4">
            <Link to="/login" className="text-sm text-brand-primary hover:text-brand-secondary transition-colors" data-testid="go-to-login-link">
              <span className="hidden sm:inline">Already a member? </span><span className="underline underline-offset-4">Sign in</span>
            </Link>
            <ThemeToggle />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-start">
          <div className="pt-4 lg:pt-16 animate-fade-up">
            <p className="uppercase tracking-[0.28em] text-xs font-semibold text-brand-tertiary mb-6" data-testid="register-overline">
              Join the network
            </p>
            <h1 className="font-heading font-extrabold text-4xl sm:text-5xl lg:text-[3.5rem] leading-[1.05] tracking-tighter">
              Find yourself in<br />
              <span className="text-gradient">every moment.</span>
            </h1>
            <p className="mt-8 text-base text-fg-muted max-w-md font-body leading-relaxed">
              Eventpix uses face recognition to instantly surface photos of you from any event — concerts,
              weddings, conferences. Upload a selfie, enter the event code, and discover every moment you were in.
            </p>

            <ul className="mt-10 space-y-4">
              {[
                "Your selfie is only used for the search and is deleted right after",
                "Private vaults per event code",
                "Download photos one by one, or all together as a ZIP",
              ].map((t) => (
                <li key={t} className="flex items-start gap-3 text-sm text-fg-muted">
                  <span className="mt-[3px] h-5 w-5 rounded-full bg-gradient-cta flex items-center justify-center flex-shrink-0">
                    <Check className="h-3 w-3 text-brand-onContainer" strokeWidth={3} />
                  </span>
                  <span className="font-body">{t}</span>
                </li>
              ))}
            </ul>
          </div>

          {challenge ? (
            <div className="bg-surface-container rounded-[1.5rem] p-8 sm:p-10 shadow-card animate-fade-up">
              <OtpStep
                challenge={challenge}
                onChallenge={setChallenge}
                onVerified={() => navigate("/dashboard", { replace: true })}
                onBack={() => setChallenge(null)}
              />
            </div>
          ) : (
          <form
            onSubmit={onSubmit}
            data-testid="register-form"
            className="bg-surface-container rounded-[1.5rem] p-8 sm:p-10 shadow-card animate-fade-up"
          >
            <div className="flex items-center gap-5 mb-8">
              <div
                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={onDrop}
                onClick={() => fileInput.current?.click()}
                className={`h-24 w-24 rounded-full overflow-hidden cursor-pointer flex items-center justify-center relative bg-surface-high ${dragging ? "ring-2 ring-brand-primary" : ""}`}
                data-testid="profile-photo-dropzone"
              >
                {preview ? (
                  <img src={preview} alt="preview" className="h-full w-full object-cover" />
                ) : (
                  <Camera className="h-7 w-7 text-brand-primary" />
                )}
                <div className="absolute inset-0 rounded-full ring-2 ring-transparent hover:ring-brand-primary/40 transition" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-heading font-semibold">Profile photo</p>
                <p className="text-xs text-fg-subtle font-body mt-1">
                  Drag & drop, or <span className="text-brand-primary underline">browse</span>. PNG / JPG up to 5MB.
                </p>
                {errors.profilePhoto && (
                  <p className="text-xs text-brand-error font-body mt-1">{errors.profilePhoto}</p>
                )}
              </div>
              <input
                ref={fileInput}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleFile(e.target.files?.[0])}
                data-testid="profile-photo-input"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 mb-3">
              <div>
                <label className="text-xs text-fg-subtle font-body mb-1 block">First name</label>
                <input value={form.firstName} onChange={update("firstName")} className={inputCls(errors.firstName)} placeholder="Ada" data-testid="register-firstName-input" />
                {errors.firstName && <p className="text-xs text-brand-error mt-1">{errors.firstName}</p>}
              </div>
              <div>
                <label className="text-xs text-fg-subtle font-body mb-1 block">Last name</label>
                <input value={form.lastName} onChange={update("lastName")} className={inputCls(errors.lastName)} placeholder="Lovelace" data-testid="register-lastName-input" />
                {errors.lastName && <p className="text-xs text-brand-error mt-1">{errors.lastName}</p>}
              </div>
            </div>

            <div className="mb-3">
              <label className="text-xs text-fg-subtle font-body mb-1 block">Email</label>
              <input type="email" value={form.email} onChange={update("email")} className={inputCls(errors.email)} placeholder="you@studio.com" data-testid="register-email-input" />
              {errors.email && <p className="text-xs text-brand-error mt-1">{errors.email}</p>}
            </div>

            <div className="mb-3">
              <label className="text-xs text-fg-subtle font-body mb-1 block">Phone number</label>
              <input value={form.phone} onChange={update("phone")} className={inputCls(errors.phone)} placeholder="+1 555 123 4567" data-testid="register-phone-input" />
              {errors.phone && <p className="text-xs text-brand-error mt-1">{errors.phone}</p>}
            </div>

            <div className="grid grid-cols-2 gap-3 mb-6">
              <div>
                <label className="text-xs text-fg-subtle font-body mb-1 block">Password</label>
                <PasswordInput value={form.password} onChange={update("password")} className={inputCls(errors.password)} autoComplete="new-password" testId="register-password-input" />
                {errors.password && <p className="text-xs text-brand-error mt-1">{errors.password}</p>}
              </div>
              <div>
                <label className="text-xs text-fg-subtle font-body mb-1 block">Confirm</label>
                <PasswordInput value={form.confirmPassword} onChange={update("confirmPassword")} className={inputCls(errors.confirmPassword)} autoComplete="new-password" testId="register-confirmPassword-input" />
                {errors.confirmPassword && <p className="text-xs text-brand-error mt-1">{errors.confirmPassword}</p>}
              </div>
            </div>

            {serverError && (
              <div className="mb-4 rounded-xl p-3 input-error">
                <p className="text-sm text-brand-error font-body" data-testid="register-server-error">{serverError}</p>
              </div>
            )}

            <GradientButton type="submit" loading={submitting} testId="register-submit-button">
              Create account
            </GradientButton>
          </form>
          )}
        </div>
      </div>
    </div>
  );
}
