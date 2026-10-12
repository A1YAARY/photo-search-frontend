import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  Plus, Upload, X, CheckCircle2, ChevronLeft, FolderOpen, Images, AlertCircle, RotateCcw, Ban, ArrowRight,
} from "lucide-react";
import { api, formatApiErrorDetail } from "../lib/api";
import { uploadToS3 } from "../lib/upload";
import { EVENT_LIMIT_BYTES, expiryLabel, formatBytes } from "../lib/format";
import GradientButton from "../components/GradientButton";
import ThemeToggle from "../components/ThemeToggle";
import ProfileMenu from "../components/ProfileMenu";

const BATCH_SIZE = 50; // files per signed-URL request (the server caps a request at 500)
const CONCURRENCY = 4;
const THUMBS_SHOWN = 60;

const fileKey = (f, path) => `${path}|${f.size}|${f.lastModified}`;

function Thumb({ file }) {
  const [src, setSrc] = useState(null);
  useEffect(() => {
    const url = URL.createObjectURL(file);
    setSrc(url);
    return () => URL.revokeObjectURL(url); // don't leak one blob URL per photo
  }, [file]);
  return src ? <img src={src} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" /> : null;
}

function QuotaMeter({ usedBytes, selectedBytes, limitBytes }) {
  const over = usedBytes + selectedBytes > limitBytes;
  const pct = (n) => `${Math.min(100, (n / limitBytes) * 100)}%`;
  return (
    <div data-testid="quota-meter">
      <div className="flex items-baseline justify-between text-xs mb-2">
        <span className="font-bold text-fg">Event storage</span>
        <span className={over ? "font-bold text-brand-error" : "text-fg-subtle"}>
          {formatBytes(usedBytes + selectedBytes)} of {formatBytes(limitBytes)}
        </span>
      </div>
      <div
        className="h-3 w-full rounded-full bg-surface-highest overflow-hidden flex"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={limitBytes}
        aria-valuenow={Math.min(usedBytes + selectedBytes, limitBytes)}
        aria-label="Event storage used"
      >
        <div className="h-full bg-brand-primary" style={{ width: pct(usedBytes) }} />
        <div
          className={`h-full ${over ? "bg-brand-error" : "bg-gradient-cta"}`}
          style={{ width: pct(Math.min(selectedBytes, Math.max(0, limitBytes - usedBytes))) }}
        />
      </div>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-fg-subtle">
        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-brand-primary" /> {formatBytes(usedBytes)} stored</span>
        <span className="flex items-center gap-1.5"><span className={`h-2 w-2 rounded-full ${over ? "bg-brand-error" : "bg-fg/30"}`} /> {formatBytes(selectedBytes)} selected</span>
      </div>
    </div>
  );
}

export default function EventManagerPage() {
  const [step, setStep] = useState(1); // 1: create/select, 2: upload
  const [eventName, setEventName] = useState("");
  const [eventCode, setEventCode] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [eventsList, setEventsList] = useState([]);

  const [selected, setSelected] = useState([]); // [{ id, file, path }]
  const [skipped, setSkipped] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [usage, setUsage] = useState(null); // { usedBytes, limitBytes }

  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState({ loaded: 0, total: 0, files: 0 });
  const [failed, setFailed] = useState([]);
  const [uploadedCount, setUploadedCount] = useState(0);
  const abortRef = useRef(null);

  const [photos, setPhotos] = useState(null); // photos already in the event: [{ key, name, size, url }]
  const filesInput = useRef(null);
  const folderInput = useRef(null);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get("/events");
        setEventsList(data.events || []);
      } catch {
        /* the list is optional; creating an event still works */
      }
    })();
  }, []);

  const refreshUsage = useCallback(async (code) => {
    try {
      const { data } = await api.post("/photos/usage", { eventCode: code });
      setUsage(data);
    } catch {
      setUsage(null);
    }
  }, []);

  const refreshPhotos = useCallback(async (code) => {
    try {
      const { data } = await api.post("/photos/list", { eventCode: code });
      setPhotos(data.photos || []);
    } catch {
      setPhotos([]);
    }
  }, []);

  useEffect(() => {
    if (step === 2 && eventCode) {
      refreshUsage(eventCode);
      refreshPhotos(eventCode);
    }
  }, [step, eventCode, refreshUsage, refreshPhotos]);

  const onCreateEvent = async (e) => {
    e.preventDefault();
    if (!eventName.trim() || !eventCode.trim()) return;
    if (!/^[A-Za-z0-9_-]{3,40}$/.test(eventCode.trim())) {
      setError("Use 3–40 letters, numbers, - or _ for the code (no spaces).");
      return;
    }
    setCreating(true);
    setError("");
    try {
      const { data } = await api.post("/events", { name: eventName.trim(), code: eventCode.trim() });
      setEventsList((prev) => [{ id: data.id, name: data.name, code: data.code, expiresAt: data.expiresAt }, ...prev]);
      setEventCode((c) => c.trim());
      setStep(2);
    } catch (err) {
      setError(formatApiErrorDetail(err.response?.data?.detail) || "Failed to create event");
    } finally {
      setCreating(false);
    }
  };

  const onPickExisting = (code) => {
    const ev = eventsList.find((x) => x.code === code);
    setEventCode(ev ? ev.code : "");
    setEventName(ev ? ev.name : "");
    setError("");
  };


  const addFiles = (fileList) => {
    const incoming = Array.from(fileList || []);
    const images = incoming.filter((f) => f.type.startsWith("image/"));
    setSkipped((n) => n + incoming.length - images.length);
    setSelected((prev) => {
      const seen = new Set(prev.map((p) => p.id));
      const next = [...prev];
      images.forEach((file) => {
        const path = file.webkitRelativePath || file.name;
        const id = fileKey(file, path);
        if (!seen.has(id)) {
          seen.add(id);
          next.push({ id, file, path });
        }
      });
      return next;
    });
    setFailed([]);
    setUploadedCount(0);
    setError("");
  };

  const expiresAt = eventsList.find((ev) => ev.code === eventCode)?.expiresAt;
  const selectedBytes = useMemo(() => selected.reduce((sum, p) => sum + p.file.size, 0), [selected]);
  const limitBytes = usage?.limitBytes ?? EVENT_LIMIT_BYTES;
  const usedBytes = usage?.usedBytes ?? 0;
  const overBy = usedBytes + selectedBytes - limitBytes;
  const overLimit = overBy > 0;

  const removeLargest = () => {
    // Drop the biggest files until the selection fits.
    const sorted = [...selected].sort((a, b) => b.file.size - a.file.size);
    let excess = overBy;
    const drop = new Set();
    for (const p of sorted) {
      if (excess <= 0) break;
      drop.add(p.id);
      excess -= p.file.size;
    }
    setSelected((prev) => prev.filter((p) => !drop.has(p.id)));
  };

  const uploadPhotos = async () => {
    if (!selected.length || overLimit) return;
    const controller = new AbortController();
    abortRef.current = controller;
    setUploading(true);
    setError("");
    setFailed([]);
    setUploadedCount(0);
    setProgress({ loaded: 0, total: selectedBytes, files: 0 });

    const loadedByFile = new Map();
    const counters = { done: 0 };
    const report = () => {
      let loaded = 0;
      loadedByFile.forEach((n) => { loaded += n; });
      setProgress({ loaded, total: selectedBytes, files: counters.done });
    };
    const send = (post, item) =>
      uploadToS3(post, item.file, {
        signal: controller.signal,
        onProgress: (n) => { loadedByFile.set(item.id, n); report(); },
      });

    const failures = [];
    const uploaded = new Set();

    try {
      for (let start = 0; start < selected.length; start += BATCH_SIZE) {
        const batch = selected.slice(start, start + BATCH_SIZE);
        const { data } = await api.post("/photos/get-upload-urls", {
          eventCode,
          files: batch.map((p) => ({ name: p.path, type: p.file.type, size: p.file.size })),
        });

        let cursor = 0;
        const worker = async () => {
          while (cursor < batch.length) {
            if (controller.signal.aborted) return;
            const i = cursor;
            cursor += 1;
            const item = batch[i];
            const post = data.urls[i];
            try {
              try {
                await send(post, item);
              } catch (err) {
                if (err.name === "AbortError") throw err;
                await send(post, item); // one retry for flaky networks
              }
              uploaded.add(item.id);
              counters.done += 1;
            } catch (err) {
              if (err.name === "AbortError") return;
              loadedByFile.delete(item.id);
              failures.push({ id: item.id, name: item.path, reason: err.message });
            }
            report();
          }
        };
        await Promise.all(Array.from({ length: Math.min(CONCURRENCY, batch.length) }, worker));
        if (controller.signal.aborted) break;
      }
    } catch (err) {
      // e.g. 413: the server's own message says how much space is left
      setError(formatApiErrorDetail(err.response?.data?.detail) || "Upload failed. Please try again.");
    } finally {
      setUploadedCount(uploaded.size);
      setFailed(failures);
      // keep only what still needs uploading, so "retry" is one click
      setSelected((prev) => prev.filter((p) => !uploaded.has(p.id)));
      setUploading(false);
      abortRef.current = null;
      refreshUsage(eventCode);
      refreshPhotos(eventCode);
    }
  };

  const resetForAnotherEvent = () => {
    setStep(1);
    setSelected([]);
    setFailed([]);
    setUploadedCount(0);
    setSkipped(0);
    setError("");
    setUsage(null);
    setPhotos(null);
  };

  const pct = progress.total ? Math.round((progress.loaded / progress.total) * 100) : 0;

  return (
    <div className="min-h-screen bg-surface text-fg font-body">
      <nav className="glass-card sticky top-0 z-30 px-4 sm:px-6 lg:px-12 py-3 flex items-center justify-between">
        <Link to="/dashboard" className="flex items-center gap-2 text-fg-muted hover:text-fg transition-colors text-sm">
          <ChevronLeft className="h-4 w-4" /> <span className="hidden sm:inline">Back to dashboard</span><span className="sm:hidden">Back</span>
        </Link>
        <div className="font-heading font-extrabold text-lg tracking-tight">Event Manager</div>
        <div className="flex items-center gap-1"><ThemeToggle /><ProfileMenu /></div>
      </nav>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-12 animate-fade-up">
        {step === 1 ? (
          <div className="space-y-10">
            <div className="text-center">
              <h1 className="font-heading font-extrabold text-4xl tracking-tighter">Create a <span className="text-gradient">photo vault</span></h1>
              <p className="mt-4 text-fg-muted">Set up an event code so guests can find their photos. Each event holds up to {formatBytes(EVENT_LIMIT_BYTES)} and stays available for 15 days.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <form onSubmit={onCreateEvent} className="bg-surface-container rounded-3xl p-6 sm:p-8 space-y-5 shadow-card">
                <h2 className="font-heading font-bold text-xl">New event</h2>
                <div>
                  <label htmlFor="event-name" className="text-xs text-fg-subtle uppercase tracking-widest font-bold mb-2 block">Event name</label>
                  <input id="event-name" value={eventName} onChange={(e) => setEventName(e.target.value)} placeholder="E.g. Summer Music Festival" className="w-full h-14 px-5 rounded-2xl input-surface" />
                </div>
                <div>
                  <label htmlFor="event-code" className="text-xs text-fg-subtle uppercase tracking-widest font-bold mb-2 block">Unique event code</label>
                  <input id="event-code" value={eventCode} onChange={(e) => setEventCode(e.target.value)} placeholder="E.g. FEST2024" autoComplete="off" spellCheck="false" className="w-full h-14 px-5 rounded-2xl input-surface font-bold tracking-widest" />
                  <p className="mt-2 text-xs text-fg-faint">Guests type this to find their photos. Letters, numbers, - and _.</p>
                </div>
                <GradientButton type="submit" loading={creating} disabled={!eventName.trim() || !eventCode.trim()}>
                  <Plus className="h-5 w-5" /> Create &amp; start uploading
                </GradientButton>
              </form>

              <div className="bg-surface-container rounded-3xl p-6 sm:p-8 shadow-card flex flex-col">
                <h2 className="font-heading font-bold text-xl mb-5">Your events</h2>
                {eventsList.length === 0 ? (
                  <p className="text-sm text-fg-subtle my-auto">Events you create show up here, so you can add more photos later.</p>
                ) : (
                  <ul className="space-y-2 max-h-72 overflow-y-auto scrollbar-none -mx-2 px-2">
                    {eventsList.map((ev) => (
                      <li key={ev.id}>
                        <button
                          type="button"
                          onClick={() => { onPickExisting(ev.code); setStep(2); }}
                          className="group w-full text-left rounded-2xl px-4 py-3 bg-surface-high hover:bg-surface-highest transition-colors flex items-center justify-between gap-3"
                        >
                          <span className="min-w-0">
                            <span className="block font-medium truncate">{ev.name}</span>
                            <span className="block text-xs text-fg-subtle"><span className="tracking-widest font-semibold">{ev.code}</span>{ev.expiresAt && <> · {expiryLabel(ev.expiresAt)}</>}</span>
                          </span>
                          <ArrowRight className="h-4 w-4 text-fg-faint group-hover:text-fg group-hover:translate-x-0.5 transition" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {error && (
              <div className="max-w-xl mx-auto rounded-xl p-3 input-error flex items-start gap-2" role="alert">
                <AlertCircle className="h-4 w-4 text-brand-error mt-0.5 flex-shrink-0" />
                <p className="text-sm text-brand-error">{error}</p>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-8">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <h1 className="font-heading font-extrabold text-3xl tracking-tight truncate">Upload to <span className="text-gradient">{eventCode}</span></h1>
                <p className="text-fg-muted mt-1 truncate">{eventName}{expiresAt && <span className="text-fg-subtle"> · {expiryLabel(expiresAt)}</span>}</p>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <button onClick={resetForAnotherEvent} disabled={uploading} className="h-10 px-4 rounded-full text-sm text-fg-muted hover:text-fg hover:bg-surface-high whitespace-nowrap disabled:opacity-50">
                  Change
                </button>
              </div>
            </div>

            <div className="bg-surface-container rounded-3xl p-6 sm:p-8 space-y-7 shadow-card">
              <QuotaMeter usedBytes={usedBytes} selectedBytes={selectedBytes} limitBytes={limitBytes} />

              <div
                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => { e.preventDefault(); setDragging(false); addFiles(e.dataTransfer.files); }}
                className={`rounded-2xl border-2 border-dashed transition-colors flex flex-col items-center justify-center gap-4 text-center px-6 py-10 ${dragging ? "border-brand-primary bg-brand-primary/10" : "border-line"}`}
              >
                <div className="h-16 w-16 rounded-full bg-surface-high flex items-center justify-center">
                  <Upload className="h-8 w-8 text-brand-primary" />
                </div>
                <div>
                  <p className="font-heading font-bold text-lg">Drop photos here</p>
                  <p className="text-sm text-fg-muted">JPG, PNG or WebP. Up to {formatBytes(limitBytes)} per event.</p>
                </div>
                <div className="flex flex-wrap justify-center gap-3">
                  <button onClick={() => filesInput.current?.click()} disabled={uploading} className="h-11 px-5 rounded-full bg-surface-highest text-fg font-bold text-sm flex items-center gap-2 hover:bg-line transition-colors disabled:opacity-50">
                    <Images className="h-4 w-4" /> Select photos
                  </button>
                  <button onClick={() => folderInput.current?.click()} disabled={uploading} className="h-11 px-5 rounded-full bg-surface-highest text-fg font-bold text-sm flex items-center gap-2 hover:bg-line transition-colors disabled:opacity-50">
                    <FolderOpen className="h-4 w-4" /> Select folder
                  </button>
                </div>
                <input ref={filesInput} type="file" multiple accept="image/*" className="hidden" onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
                <input ref={folderInput} type="file" multiple webkitdirectory="true" className="hidden" onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
              </div>

              {skipped > 0 && (
                <p className="text-xs text-fg-subtle">{skipped} non-image {skipped === 1 ? "file was" : "files were"} skipped.</p>
              )}

              {selected.length > 0 && (
                <div className="space-y-5">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="font-heading font-bold">{selected.length} {selected.length === 1 ? "photo" : "photos"} · {formatBytes(selectedBytes)}</h3>
                    <button onClick={() => { setSelected([]); setSkipped(0); }} disabled={uploading} className="text-xs text-brand-error hover:underline disabled:opacity-50">Clear all</button>
                  </div>

                  <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2 max-h-56 overflow-y-auto scrollbar-none p-2 bg-surface-high rounded-2xl">
                    {selected.slice(0, THUMBS_SHOWN).map((p) => (
                      <div key={p.id} className="relative aspect-square rounded-lg overflow-hidden group bg-surface-highest">
                        <Thumb file={p.file} />
                        <button
                          onClick={() => setSelected((prev) => prev.filter((x) => x.id !== p.id))}
                          disabled={uploading}
                          aria-label={`Remove ${p.path}`}
                          className="absolute top-1 right-1 h-6 w-6 bg-black/65 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
                        >
                          <X className="h-3 w-3 text-white" />
                        </button>
                      </div>
                    ))}
                    {selected.length > THUMBS_SHOWN && (
                      <div className="aspect-square rounded-lg bg-surface-highest flex items-center justify-center text-xs font-bold text-fg-muted">
                        +{selected.length - THUMBS_SHOWN}
                      </div>
                    )}
                  </div>

                  {overLimit && (
                    <div className="rounded-xl p-4 input-error flex flex-col sm:flex-row sm:items-center gap-3 justify-between" role="alert">
                      <p className="text-sm text-brand-error flex items-start gap-2">
                        <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                        <span>This selection is {formatBytes(overBy)} over the {formatBytes(limitBytes)} event limit.</span>
                      </p>
                      <button onClick={removeLargest} className="h-9 px-4 rounded-full bg-brand-error text-white text-xs font-bold whitespace-nowrap">
                        Remove largest files to fit
                      </button>
                    </div>
                  )}

                  {uploading ? (
                    <div className="space-y-3" aria-live="polite">
                      <div className="h-3 w-full bg-surface-high rounded-full overflow-hidden">
                        <div className="h-full bg-brand-primary transition-[width] duration-200" style={{ width: `${pct}%` }} />
                      </div>
                      <div className="flex items-center justify-between text-xs text-fg-subtle">
                        <span>{progress.files} of {selected.length} uploaded · {pct}%</span>
                        <button onClick={() => abortRef.current?.abort()} className="flex items-center gap-1 font-bold text-brand-error hover:underline"><Ban className="h-3.5 w-3.5" /> Cancel</button>
                      </div>
                    </div>
                  ) : (
                    <GradientButton onClick={uploadPhotos} disabled={overLimit}>
                      {failed.length ? (
                        <><RotateCcw className="h-4 w-4" /> Retry {selected.length} remaining</>
                      ) : (
                        <>Start uploading {selected.length} {selected.length === 1 ? "photo" : "photos"}</>
                      )}
                    </GradientButton>
                  )}
                </div>
              )}

              {error && (
                <div className="rounded-xl p-3 input-error flex items-start gap-2" role="alert">
                  <AlertCircle className="h-4 w-4 text-brand-error mt-0.5 flex-shrink-0" />
                  <p className="text-sm text-brand-error">{error}</p>
                </div>
              )}

              {failed.length > 0 && (
                <div className="rounded-xl p-4 bg-surface-high text-sm space-y-1" role="alert">
                  <p className="font-bold text-brand-error">{failed.length} {failed.length === 1 ? "photo" : "photos"} couldn&apos;t be uploaded</p>
                  <ul className="text-xs text-fg-subtle list-disc pl-5 max-h-24 overflow-y-auto">
                    {failed.slice(0, 8).map((f) => <li key={f.id}>{f.name}: {f.reason}</li>)}
                  </ul>
                </div>
              )}

              {uploadedCount > 0 && !uploading && (
                <div className="flex flex-col items-center gap-2 py-2 animate-fade-up" role="status">
                  <CheckCircle2 className="h-10 w-10 text-brand-success" />
                  <p className="font-heading font-bold text-lg text-brand-success">{uploadedCount} {uploadedCount === 1 ? "photo" : "photos"} uploaded</p>
                  <p className="text-sm text-fg-muted text-center">They&apos;re being processed now. Guests can search with the code <span className="font-bold">{eventCode}</span> in a few moments.</p>
                </div>
              )}
            </div>

            <div className="bg-surface-container rounded-3xl p-6 sm:p-8 space-y-5 shadow-card" data-testid="uploaded-photos">
              <h2 className="font-heading font-bold text-xl">
                Uploaded photos{photos && photos.length > 0 && <span className="text-fg-subtle font-medium"> · {photos.length}</span>}
              </h2>
              {photos === null ? (
                <p className="text-sm text-fg-subtle">Loading…</p>
              ) : photos.length === 0 ? (
                <p className="text-sm text-fg-subtle">Nothing uploaded to this event yet.</p>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
                  {photos.map((p) => (
                    <a key={p.key} href={p.url} target="_blank" rel="noreferrer" title={`${p.name} · ${formatBytes(p.size)}`} className="block aspect-square rounded-lg overflow-hidden bg-surface-highest">
                      <img src={p.url} alt={p.name} loading="lazy" decoding="async" className="h-full w-full object-cover" />
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
