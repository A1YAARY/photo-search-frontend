import { Link } from "react-router-dom";
import { ArrowRight, ScanFace, FolderLock, FileArchive } from "lucide-react";
import Logo from "../components/Logo";
import ThemeToggle from "../components/ThemeToggle";

const STEPS = [
  {
    icon: FolderLock,
    title: "Organisers create a vault",
    body: "Make an event, share its code, and upload the photos. Each event holds up to 250 MB.",
  },
  {
    icon: ScanFace,
    title: "Guests upload one selfie",
    body: "Enter the event code and a selfie. We find every photo you appear in, even group shots.",
  },
  {
    icon: FileArchive,
    title: "Download in one go",
    body: "Save photos one by one, or grab everything as a single ZIP.",
  },
];

export default function LandingPage() {
  return (
    <div className="relative min-h-screen bg-surface overflow-hidden" data-testid="landing-page">

      <nav className="relative z-10 max-w-7xl mx-auto px-6 lg:px-12 py-6 flex items-center justify-between">
        <Logo />
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <Link to="/login" className="hidden sm:block px-2 text-sm text-fg-muted hover:text-fg transition-colors" data-testid="nav-login">
            Sign in
          </Link>
          <Link
            to="/register"
            className="h-10 px-5 rounded-full bg-gradient-cta text-brand-onContainer font-heading font-bold text-sm flex items-center"
            data-testid="nav-register"
          >
            Join
          </Link>
        </div>
      </nav>

      <main className="relative z-10 max-w-7xl mx-auto px-6 lg:px-12 pt-12 sm:pt-16 pb-24">
        <p className="tracking-[0.28em] text-xs font-semibold text-brand-tertiary mb-6 uppercase">AI Event Photo Finder</p>
        <h1 className="font-heading font-extrabold text-5xl sm:text-6xl lg:text-[5rem] tracking-tighter leading-[0.95] max-w-4xl">
          Find yourself in <span className="text-gradient">every moment.</span>
        </h1>
        <p className="mt-8 max-w-xl text-lg text-fg-muted font-body leading-relaxed">
          Upload one selfie. Eventpix scans the event&apos;s photos and surfaces every one you&apos;re in, in full resolution.
        </p>
        <div className="mt-10 flex flex-col sm:flex-row gap-3 sm:items-center">
          <Link
            to="/register"
            data-testid="cta-get-started"
            className="h-14 px-8 rounded-full bg-gradient-cta bg-gradient-cta-hover text-brand-onContainer font-heading font-bold text-base flex items-center justify-center gap-2 transition"
          >
            Get started <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/login"
            className="h-14 px-8 rounded-full bg-surface-highest text-fg font-heading font-semibold text-base flex items-center justify-center hover:bg-line transition-colors"
            data-testid="cta-sign-in"
          >
            I have an account
          </Link>
        </div>

        <section className="mt-24 grid grid-cols-1 md:grid-cols-3 gap-5" aria-label="How it works">
          {STEPS.map(({ icon: Icon, title, body }, i) => (
            <div key={title} className="bg-surface-container rounded-[1.5rem] p-7 shadow-card">
              <div className="flex items-center justify-between mb-5">
                <span className="h-11 w-11 rounded-2xl bg-surface-high flex items-center justify-center">
                  <Icon className="h-5 w-5 text-brand-primary" />
                </span>
                <span className="font-heading font-extrabold text-3xl text-fg-faint/50">0{i + 1}</span>
              </div>
              <h3 className="font-heading font-bold text-lg">{title}</h3>
              <p className="mt-2 text-sm text-fg-muted font-body leading-relaxed">{body}</p>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
