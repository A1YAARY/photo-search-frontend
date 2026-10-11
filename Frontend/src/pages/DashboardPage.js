import { useState, useRef, useEffect, useCallback } from "react";
import { useAuth } from "../context/AuthContext";
import { Link, useSearchParams } from "react-router-dom";
import {
  Camera, Search, Download, Plus, X, ChevronLeft, ChevronRight, Check,
  AlertCircle, Loader2, ImagePlus, ScanFace, History, ArrowRight, ShieldCheck, CalendarHeart, Pencil,
} from "lucide-react";
import Logo from "../components/Logo";
import ThemeToggle from "../components/ThemeToggle";
import ProfileMenu from "../components/ProfileMenu";
import { api, formatApiErrorDetail } from "../lib/api";
import { downloadPhotosAsZip } from "../lib/zip";

const MAX_SELFIE_BYTES = 10 * 1024 * 1024;
const RECENT_KEY = "eventpix-recent-codes";

const readRecent = () => {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY)) || [];
  } catch {
    return [];
  }
};

function Lightbox({ photos, index, onClose, onNavigate, selected, onToggle }) {
  const photo = photos[index];
  const isSelected = selected.has(index);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") onNavigate(1);
      if (e.key === "ArrowLeft") onNavigate(-1);
      if (e.key === " ") { e.preventDefault(); onToggle(index); }
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose, onNavigate, onToggle, index]);

  return (
    <div className="fixed inset-0 z-50 bg-black/95 flex flex-col" role="dialog" aria-modal="true" aria-label={`Photo ${index + 1} of ${photos.length}`}>
      <div className="flex items-center justify-between px-4 sm:px-6 h-16 text-white/80 text-sm">
        <span className="tabular-nums">{index + 1} / {photos.length}</span>
        <div className="flex items-center gap-2">
          <button
            onClick={() => onToggle(index)}
            className={`h-10 px-4 rounded-full flex items-center gap-2 font-medium transition-colors ${isSelected ? "bg-white text-black" : "bg-white/10 hover:bg-white/20"}`}
          >
            <Check className="h-4 w-4" /> {isSelected ? "Selected" : "Select"}
          </button>
          <a href={photo.url} download={photo.filename} className="h-10 px-4 rounded-full bg-white/10 hover:bg-white/20 flex items-center gap-2 font-medium">
            <Download className="h-4 w-4" /> <span className="hidden sm:inline">Download</span>
          </a>
          <button onClick={onClose} aria-label="Close" className="h-10 w-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center">
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div className="relative flex-1 flex items-center justify-center px-4 pb-6 min-h-0" onClick={onClose}>
        {photos.length > 1 && (
          <>
            <button onClick={(e) => { e.stopPropagation(); onNavigate(-1); }} aria-label="Previous photo" className="absolute left-2 sm:left-6 h-12 w-12 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center">
              <ChevronLeft className="h-6 w-6" />
            </button>
            <button onClick={(e) => { e.stopPropagation(); onNavigate(1); }} aria-label="Next photo" className="absolute right-2 sm:right-6 h-12 w-12 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center">
              <ChevronRight className="h-6 w-6" />
            </button>
          </>
        )}
        <img src={photo.url} alt={photo.filename} onClick={(e) => e.stopPropagation()} className="max-h-full max-w-full object-contain rounded-lg" />
      </div>
      <p className="pb-5 text-center text-xs text-white/50 truncate px-6">{photo.filename} · ← → to browse, space to select</p>
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [params] = useSearchParams();

  // A shared link (/dashboard?code=WED24) pre-fills the event.
  const [eventCode, setEventCode] = useState(() => params.get("code") || "");
  const [recent, setRecent] = useState(readRecent);
  const [event, setEvent] = useState(null); // verified { name, code }
  const [checking, setChecking] = useState(false);
  const [selfie, setSelfie] = useState(null); // data URL
  const [dragging, setDragging] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);

  const [searching, setSearching] = useState(false);
  const [stage, setStage] = useState("");
  const [error, setError] = useState("");
  const [results, setResults] = useState(null); // [{ url, filename, similarity }]
  const [searchedCode, setSearchedCode] = useState("");
  const [selected, setSelected] = useState(() => new Set());
  const [lightboxIndex, setLightboxIndex] = useState(null);

  const [zip, setZip] = useState(null); // { stage, percent }
  const [notice, setNotice] = useState("");
  const zipAbort = useRef(null);

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const fileInputRef = useRef(null);
  const codeInputRef = useRef(null);
  const resultsRef = useRef(null);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraActive(false);
  }, []);

  useEffect(() => stopCamera, [stopCamera]);

  // Found photos are moved out of the event vault: warn before the user loses them.
  useEffect(() => {
    if (!results?.length) return undefined;
    const warn = (e) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [results]);

  const rememberCode = (code) => {
    const next = [code, ...recent.filter((c) => c !== code)].slice(0, 5);
    setRecent(next);
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(next)); } catch { /* not critical */ }
  };

  // Step 1: make sure the code exists, and show the event's name so the user knows
  // they're in the right place before handing over a selfie.
  const verifyCode = useCallback(async (raw) => {
    const code = (raw || "").trim();
    if (!code) return;
    setChecking(true);
    setError("");
    try {
      const { data } = await api.get(`/events/${encodeURIComponent(code)}`);
      setEvent({ name: data.name, code: data.code });
      setEventCode(data.code);
    } catch (err) {
      setEvent(null);
      setError(err.response?.status === 404
        ? `There's no event with the code "${code}". Check it with whoever shared it.`
        : formatApiErrorDetail(err.response?.data?.detail) || "Couldn't check that code. Try again.");
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    const shared = params.get("code");
    if (shared) verifyCode(shared);
  }, [params, verifyCode]);

  const changeEvent = () => {
    setEvent(null);
    setResults(null);
    setSelected(new Set());
    setError("");
    requestAnimationFrame(() => codeInputRef.current?.focus());
  };

  const readSelfie = (file) => {
    setError("");
    if (!file) return;
    if (!file.type.startsWith("image/")) return setError("Please choose an image for your selfie.");
    if (file.size > MAX_SELFIE_BYTES) return setError("That image is over 10 MB. Please choose a smaller one.");
    const reader = new FileReader();
    reader.onload = () => setSelfie(reader.result);
    reader.readAsDataURL(file);
  };

  const startCamera = async () => {
    setError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } });
      streamRef.current = stream;
      setCameraActive(true);
      requestAnimationFrame(() => { if (videoRef.current) videoRef.current.srcObject = stream; });
    } catch {
      setError("Couldn't open the camera. Allow camera access, or upload a photo instead.");
    }
  };

  const capturePhoto = () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    // un-mirror: the preview is mirrored like a mirror, the photo shouldn't be
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0);
    setSelfie(canvas.toDataURL("image/jpeg", 0.92));
    stopCamera();
  };

  const onSearch = async () => {
    const code = event?.code;
    if (!selfie || !code) return;
    setSearching(true);
    setError("");
    setResults(null);
    setSelected(new Set());
    setNotice("");

    try {
      setStage("Uploading selfie");
      const blob = await (await fetch(selfie)).blob();
      const file = new File([blob], "selfie.jpg", { type: blob.type || "image/jpeg" });

      const { data: signed } = await api.post("/photos/get-screenshots", {
        files: [{ name: file.name, type: file.type }],
        eventCode: code,
      });
      const { key, url } = signed.urls[0];
      const put = await fetch(url, { method: "PUT", headers: { "Content-Type": file.type }, body: file });
      if (!put.ok) throw new Error("Couldn't upload your selfie. Please try again.");

      setStage("Looking for you in every photo");
      const { data } = await api.post("/selfie-search", { eventCode: code, key });

      setSearchedCode(code);
      setResults(data.matches || []);
      rememberCode(code);
      requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
    } catch (err) {
      setError(formatApiErrorDetail(err.response?.data?.detail) || err.message || "Search failed. Please try again.");
    } finally {
      setSearching(false);
      setStage("");
    }
  };

  const toggleSelect = useCallback((i) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i); else next.add(i);
      return next;
    });
  }, []);

  const downloadZip = async (onlySelected) => {
    if (!results?.length || zip) return;
    const photos = onlySelected ? results.filter((_, i) => selected.has(i)) : results;
    zipAbort.current = new AbortController();
    setNotice("");
    setZip({ stage: "fetching", percent: 0 });
    try {
      const { added, failed } = await downloadPhotosAsZip(photos, {
        zipName: `eventpix-${searchedCode || "photos"}${onlySelected ? "-selection" : ""}.zip`,
        onProgress: setZip,
        signal: zipAbort.current.signal,
      });
      setNotice(failed.length ? `Saved ${added} photos. ${failed.length} couldn't be fetched.` : `Saved ${added} ${added === 1 ? "photo" : "photos"}.`);
    } catch (err) {
      if (err.name !== "AbortError") setNotice(err.message || "Couldn't build the ZIP. Try again.");
    } finally {
      setZip(null);
      zipAbort.current = null;
    }
  };

  const navigateLightbox = useCallback(
    (delta) => setLightboxIndex((i) => (i === null ? i : (i + delta + results.length) % results.length)),
    [results],
  );

  const step = !event ? 1 : results ? 3 : 2;

  return (
    <div className="min-h-screen bg-surface" data-testid="dashboard-page">
      <nav className="glass-card sticky top-0 z-30 px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between">
        <Logo to="/dashboard" size="sm" />
        <div className="flex items-center gap-2">
          <Link to="/events" className="h-10 px-4 rounded-full text-sm font-medium text-fg-muted hover:text-fg hover:bg-surface-high transition-colors flex items-center gap-2" aria-label="Your events">
            <Plus className="h-4 w-4" /> <span className="hidden sm:inline">Your events</span>
          </Link>
          <ThemeToggle />
          <ProfileMenu />
        </div>
      </nav>

      <main className={`max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 pt-14 sm:pt-20 ${results?.length ? "pb-36" : "pb-20"}`}>
        <header className="max-w-3xl animate-fade-up">
          <p className="text-sm text-fg-subtle mb-4">Hi {user?.firstName || "there"} —</p>
          <h1 className="font-heading font-bold text-4xl sm:text-6xl tracking-tighter leading-[1.02]">
            Find the photos <span className="text-gradient">you&apos;re</span> in.
          </h1>
          <p className="mt-5 text-fg-muted max-w-xl">
            Tell us which event you were at, add a quick selfie, and we&apos;ll pull out every photo of you.
          </p>
        </header>

        {/* progress: where am I, what's next */}
        <ol className="mt-10 flex items-center gap-2 sm:gap-3 text-xs sm:text-sm" aria-label="Steps">
          {["Event", "Selfie", "Your photos"].map((label, i) => {
            const n = i + 1;
            const state = n < step ? "done" : n === step ? "current" : "todo";
            return (
              <li key={label} className="flex items-center gap-2 sm:gap-3" aria-current={state === "current" ? "step" : undefined}>
                <span className={`h-7 w-7 rounded-full flex items-center justify-center text-xs font-semibold transition-colors ${state === "done" ? "bg-fg text-surface" : state === "current" ? "ring-2 ring-fg text-fg" : "bg-surface-high text-fg-faint"}`}>
                  {state === "done" ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : n}
                </span>
                <span className={state === "todo" ? "text-fg-faint" : "text-fg font-medium"}>{label}</span>
                {n < 3 && <span className="w-6 sm:w-12 h-px bg-line" />}
              </li>
            );
          })}
        </ol>

        <div className="mt-6 grid gap-4">
          {/* STEP 1 — which event */}
          <section className="bg-surface-container rounded-[1.5rem] shadow-card p-4 sm:p-6 animate-fade-up" aria-labelledby="step1-title">
            {event ? (
              <div className="flex items-center gap-4">
                <span className="h-12 w-12 rounded-2xl bg-surface-high flex items-center justify-center flex-shrink-0">
                  <CalendarHeart className="h-5 w-5 text-brand-primary" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-fg-subtle">Searching in</p>
                  <h2 id="step1-title" className="font-semibold text-lg truncate">{event.name}</h2>
                  <p className="text-xs tracking-widest font-semibold text-fg-subtle">{event.code}</p>
                </div>
                <button onClick={changeEvent} disabled={searching} className="h-10 px-4 rounded-full text-sm text-fg-muted hover:text-fg hover:bg-surface-high flex items-center gap-2 disabled:opacity-40">
                  <Pencil className="h-3.5 w-3.5" /> Change
                </button>
              </div>
            ) : (
              <>
                <h2 id="step1-title" className="font-semibold text-lg">Which event were you at?</h2>
                <p className="mt-1 text-sm text-fg-subtle">Enter the code the organiser shared — it&apos;s usually on the invite, or in the link they sent you.</p>
                <form onSubmit={(e) => { e.preventDefault(); verifyCode(eventCode); }} className="mt-5 flex items-center gap-2 rounded-full input-surface pl-5 pr-1.5 h-16">
                  <input
                    ref={codeInputRef}
                    value={eventCode}
                    onChange={(e) => setEventCode(e.target.value)}
                    placeholder="e.g. WEDDING2024"
                    aria-label="Event code"
                    autoFocus
                    autoCapitalize="off"
                    autoComplete="off"
                    spellCheck="false"
                    className="flex-1 min-w-0 bg-transparent outline-none font-semibold tracking-widest text-lg placeholder:text-fg-faint placeholder:font-normal placeholder:tracking-normal"
                  />
                  <button type="submit" disabled={!eventCode.trim() || checking} className="h-12 px-5 rounded-full bg-gradient-cta bg-gradient-cta-hover text-brand-onContainer font-semibold text-sm flex items-center gap-2 transition disabled:opacity-30 disabled:cursor-not-allowed">
                    {checking ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
                    <span className="hidden sm:inline">Continue</span>
                  </button>
                </form>
                {recent.length > 0 && (
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                    <History className="h-3.5 w-3.5 text-fg-faint" />
                    <span className="text-fg-faint mr-1">Recent</span>
                    {recent.map((c) => (
                      <button key={c} onClick={() => verifyCode(c)} className="h-7 px-3 rounded-full bg-surface-high text-fg-muted hover:text-fg font-medium transition-colors">
                        {c}
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </section>

          {/* STEP 2 — selfie (only once we know the event). Compact: one row. */}
          {event && (
            <section className="bg-surface-container rounded-[1.5rem] shadow-card p-4 sm:p-5 animate-fade-up" aria-labelledby="step2-title">
              <div className="flex items-center gap-4 sm:gap-5">
                <div
                  role="button"
                  tabIndex={0}
                  aria-label={selfie ? "Change selfie" : "Add a selfie"}
                  onClick={() => !cameraActive && fileInputRef.current?.click()}
                  onKeyDown={(e) => { if ((e.key === "Enter" || e.key === " ") && !cameraActive) { e.preventDefault(); fileInputRef.current?.click(); } }}
                  onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={(e) => { e.preventDefault(); setDragging(false); readSelfie(e.dataTransfer.files?.[0]); }}
                  className={`relative flex-shrink-0 rounded-full overflow-hidden cursor-pointer transition-all duration-300 ${cameraActive ? "h-36 w-36" : "h-16 w-16 sm:h-20 sm:w-20"} ${dragging ? "ring-2 ring-fg" : ""} ${selfie || cameraActive ? "" : "bg-surface-high hover:bg-surface-highest"}`}
                >
                  {cameraActive ? (
                    <>
                      <video ref={videoRef} autoPlay playsInline muted className="absolute inset-0 h-full w-full object-cover -scale-x-100" />
                      <div className="absolute inset-[16%] rounded-[50%] border-2 border-dashed border-white/80 pointer-events-none" />
                    </>
                  ) : selfie ? (
                    <img src={selfie} alt="Your selfie" className="h-full w-full object-cover" />
                  ) : (
                    <div className="h-full w-full flex items-center justify-center text-fg-subtle">
                      <ImagePlus className="h-6 w-6" />
                    </div>
                  )}
                  <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={(e) => { readSelfie(e.target.files?.[0]); e.target.value = ""; }} />
                </div>

                <div className="flex-1 min-w-0">
                  <h2 id="step2-title" className="font-semibold">{cameraActive ? "Fit your face in the oval" : selfie ? "Ready when you are" : "Add a selfie"}</h2>
                  <p className="text-xs sm:text-sm text-fg-subtle mt-0.5 flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5 flex-shrink-0" />
                    <span>{selfie ? "Used only for this search, then deleted." : "Face the camera in good light. Deleted right after the search."}</span>
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {cameraActive ? (
                      <>
                        <button onClick={capturePhoto} className="h-10 px-4 rounded-full bg-gradient-cta text-brand-onContainer text-sm font-semibold flex items-center gap-2">
                          <Camera className="h-4 w-4" /> Capture
                        </button>
                        <button onClick={stopCamera} className="h-10 px-3 rounded-full text-sm font-medium text-fg-muted hover:bg-surface-high">Cancel</button>
                      </>
                    ) : selfie ? (
                      <>
                        <button onClick={onSearch} disabled={searching} data-testid="find-me" className="h-10 px-5 rounded-full bg-gradient-cta bg-gradient-cta-hover text-brand-onContainer font-semibold text-sm flex items-center gap-2 transition disabled:opacity-50">
                          {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                          {searching ? "Searching…" : "Find my photos"}
                        </button>
                        <button onClick={startCamera} disabled={searching} className="h-10 px-3 rounded-full text-sm font-medium text-fg-muted hover:bg-surface-high disabled:opacity-40">Retake</button>
                      </>
                    ) : (
                      <>
                        <button onClick={startCamera} className="h-10 px-4 rounded-full bg-gradient-cta bg-gradient-cta-hover text-brand-onContainer text-sm font-semibold flex items-center gap-2">
                          <ScanFace className="h-4 w-4" /> Take selfie
                        </button>
                        <button onClick={() => fileInputRef.current?.click()} className="h-10 px-4 rounded-full bg-surface-high hover:bg-surface-highest text-sm font-medium">Upload</button>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {searching && (
                <div className="mt-4" aria-live="polite">
                  <div className="h-1 w-full bg-surface-high rounded-full overflow-hidden">
                    <div className="h-full w-1/3 bg-brand-primary rounded-full animate-indeterminate" />
                  </div>
                  <p className="mt-2 text-xs text-fg-subtle">{stage}…</p>
                </div>
              )}
            </section>
          )}

          {error && (
            <div className="rounded-2xl p-3 input-error flex items-start gap-2" role="alert">
              <AlertCircle className="h-4 w-4 text-brand-error mt-0.5 flex-shrink-0" />
              <p className="text-sm text-brand-error">{error}</p>
            </div>
          )}
        </div>

        <div ref={resultsRef} className="scroll-mt-24" />

        {results && results.length > 0 && (
          <section className="mt-14 animate-fade-up" aria-label="Your photos">
            <div className="flex items-end justify-between gap-4 mb-6">
              <h2 className="font-heading font-bold text-3xl sm:text-4xl tracking-tighter">
                {results.length} <span className="text-gradient">{results.length === 1 ? "moment" : "moments"}</span> with you
              </h2>
              <span className="text-sm text-fg-subtle truncate max-w-[40%] text-right">{event?.name || searchedCode}</span>
            </div>

            {/* Masonry: photos keep their real shape instead of being cropped to tiles. */}
            <div className="columns-2 md:columns-3 lg:columns-4 gap-3 sm:gap-4">
              {results.map((photo, index) => {
                const isSelected = selected.has(index);
                return (
                  <figure key={photo.url} className="group relative mb-3 sm:mb-4 break-inside-avoid rounded-2xl overflow-hidden bg-surface-high">
                    <button onClick={() => setLightboxIndex(index)} className="block w-full" aria-label={`View ${photo.filename}`}>
                      <img
                        src={photo.url}
                        alt={photo.filename}
                        loading="lazy"
                        decoding="async"
                        className={`w-full h-auto block transition duration-300 ${isSelected ? "scale-[0.94] rounded-xl" : "group-hover:scale-[1.02]"}`}
                      />
                    </button>
                    <button
                      onClick={() => toggleSelect(index)}
                      aria-pressed={isSelected}
                      aria-label={isSelected ? `Deselect ${photo.filename}` : `Select ${photo.filename}`}
                      className={`absolute top-2.5 left-2.5 h-7 w-7 rounded-full flex items-center justify-center transition ${isSelected ? "bg-brand-primary text-white opacity-100" : "bg-black/40 text-white/0 border border-white/80 opacity-100 sm:opacity-0 group-hover:opacity-100 hover:text-white/80"}`}
                    >
                      <Check className="h-4 w-4" strokeWidth={3} />
                    </button>
                    <a
                      href={photo.url}
                      download={photo.filename}
                      aria-label={`Download ${photo.filename}`}
                      className="absolute bottom-2.5 right-2.5 h-9 w-9 rounded-full bg-white/90 text-black flex items-center justify-center opacity-100 sm:opacity-0 group-hover:opacity-100 transition hover:bg-white"
                    >
                      <Download className="h-4 w-4" />
                    </a>
                  </figure>
                );
              })}
            </div>
          </section>
        )}

        {results && results.length === 0 && (
          <div className="mt-14 text-center py-16" role="status">
            <p className="font-serif-accent text-5xl text-fg-faint mb-4">Nothing yet.</p>
            <p className="text-sm text-fg-muted max-w-sm mx-auto">
              We didn&apos;t find you in <span className="font-semibold text-fg">{event?.name || searchedCode}</span>. Try a clearer, front-facing selfie in good light — or the organiser may still be uploading photos.
            </p>
          </div>
        )}
      </main>

      {/* Sticky action bar: everything you can do with the results, always in reach. */}
      {results && results.length > 0 && (
        <div className="fixed bottom-0 inset-x-0 z-40 p-3 sm:p-5 pointer-events-none" style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}>
          <div className="pointer-events-auto mx-auto max-w-3xl rounded-full bg-fg text-surface shadow-2xl pl-5 pr-2 h-16 flex items-center gap-2 sm:gap-3">
            {zip ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin flex-shrink-0" />
                <span className="text-sm flex-1 truncate">
                  {zip.stage === "fetching" ? "Collecting photos" : "Packing ZIP"} · {zip.percent}%
                </span>
                <button onClick={() => zipAbort.current?.abort()} className="h-11 px-4 rounded-full text-sm font-medium hover:bg-surface/10">Cancel</button>
              </>
            ) : (
              <>
                <span className="text-sm flex-1 truncate">
                  {notice || (selected.size ? `${selected.size} selected` : "Photos are delivered once — save them now")}
                </span>
                {selected.size > 0 && (
                  <>
                    <button onClick={() => setSelected(new Set())} className="h-11 px-3 rounded-full text-sm font-medium hover:bg-surface/10 hidden sm:block">Clear</button>
                    <button onClick={() => downloadZip(true)} className="h-11 px-4 rounded-full bg-surface/15 hover:bg-surface/25 text-sm font-semibold whitespace-nowrap">
                      Save {selected.size}
                    </button>
                  </>
                )}
                <button onClick={() => downloadZip(false)} data-testid="download-zip" className="h-12 px-5 rounded-full bg-surface text-fg text-sm font-semibold flex items-center gap-2 whitespace-nowrap hover:opacity-90">
                  <Download className="h-4 w-4" /> <span>All <span className="hidden sm:inline">as ZIP</span></span>
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {lightboxIndex !== null && results?.[lightboxIndex] && (
        <Lightbox
          photos={results}
          index={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
          onNavigate={navigateLightbox}
          selected={selected}
          onToggle={toggleSelect}
        />
      )}
    </div>
  );
}
