import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="relative min-h-screen bg-surface overflow-hidden" data-testid="landing-page">
      <div className="absolute -top-40 -left-20 w-[560px] h-[560px] rounded-full bg-gradient-cta blob" />
      <div className="absolute bottom-0 right-0 w-[500px] h-[500px] rounded-full bg-brand-tertiary blob opacity-30" />

      <nav className="relative z-10 max-w-7xl mx-auto px-6 lg:px-12 py-6 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="h-9 w-9 rounded-xl bg-gradient-cta flex items-center justify-center">
            <span className="h-3 w-3 rounded-sm bg-surface" />
          </span>
          <span className="font-heading font-extrabold text-lg tracking-tight">FaceFind</span>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/login" className="text-sm text-[#c7cae6] hover:text-white" data-testid="nav-login">Sign in</Link>
          <Link
            to="/register"
            className="h-10 px-5 rounded-full bg-gradient-cta text-[#0a0081] font-heading font-bold text-sm flex items-center"
            data-testid="nav-register"
          >
            Join
          </Link>
        </div>
      </nav>

      <main className="relative z-10 max-w-7xl mx-auto px-6 lg:px-12 pt-16 pb-24">
        <p className="uppercase tracking-[0.28em] text-xs font-semibold text-brand-tertiary mb-6">AI Event Photo Finder</p>
        <h1 className="font-heading font-extrabold text-5xl sm:text-6xl lg:text-[5rem] tracking-tighter leading-[0.95] max-w-4xl">
          Find yourself in <span className="text-gradient">every moment.</span>
        </h1>
        <p className="mt-8 max-w-xl text-lg text-[#a7aac9] font-body leading-relaxed">
          Upload one selfie. FaceFind scans your events and surfaces every photo you're in — instantly, privately, in high resolution.
        </p>
        <div className="mt-10 flex gap-3">
          <Link
            to="/register"
            data-testid="cta-get-started"
            className="h-14 px-8 rounded-full bg-gradient-cta text-[#0a0081] font-heading font-bold text-base flex items-center gap-2 hover:opacity-95 transition"
          >
            Get started <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/login"
            className="h-14 px-8 rounded-full bg-surface-highest text-white font-heading font-semibold text-base flex items-center hover:bg-[#1f2b4d] transition"
            data-testid="cta-sign-in"
          >
            I have an account
          </Link>
        </div>
      </main>
    </div>
  );
}
