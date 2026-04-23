import { useState, useRef,useEffect } from "react";
import { Link } from "react-router-dom";
import { Plus, Upload, X, CheckCircle, ChevronLeft, Image as ImageIcon } from "lucide-react";
import { api, formatApiErrorDetail } from "../lib/api";
import GradientButton from "../components/GradientButton";

export default function EventManagerPage() {
  const [step, setStep] = useState(1); // 1: Create/Select, 2: Upload
  const [eventName, setEventName] = useState("");
  const [eventCode, setEventCode] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [eventsList, setEventsList] = useState([]);

  const [selectedPhotos, setSelectedPhotos] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [success, setSuccess] = useState(false);

  const fileInputRef = useRef(null);

  const onCreateEvent = async (e) => {
    e.preventDefault();
    if (!eventName || !eventCode) return;
    setCreating(true);
    setError("");
    try {
      await api.post("/events", { name: eventName, code: eventCode });
      setStep(2);
    } catch (err) {
      setError(formatApiErrorDetail(err.response?.data?.detail) || "Failed to create event");
    } finally {
      setCreating(false);
    }
  };

  useEffect(() => {
  const fetchEvents = async () => {
    try {
      const { data } = await api.get("/events/");
      setEventsList(data.events);
    } catch (err) {
      console.error("Failed to fetch events");
    }
  };

  fetchEvents();
}, []);

  const onUseExisting = async (e) => {
    e.preventDefault();
    if (!eventCode) return;
    setCreating(true);
    setError("");
    try {
      const { data } = await api.get(`/events/${eventCode}`);
      setEventName(data.name);
      setStep(2);
    } catch (err) {
      setError("Event code not found. Please create it first.");
    } finally {
      setCreating(false);
    }
  };

  const onFileSelect = (e) => {
    const files = Array.from(e.target.files || []);

    const images = files
      .filter(f => f.type.startsWith("image/"))
      .map(f => ({
        file: f,
        preview: URL.createObjectURL(f),
        relativePath: f.webkitRelativePath || f.name // ✅ keeps folder structure
      }));

    setSelectedPhotos(images);
  };


  const removePhoto = (index) => {
    setSelectedPhotos(prev => prev.filter((_, i) => i !== index));
  };

  const uploadPhotos = async () => {
    if (selectedPhotos.length === 0) return;

    setUploading(true);
    setError("");
    setUploadProgress(0);

    try {
      // 1. Get presigned URLs
      const { data } = await api.post("/photos/get-upload-urls", {
        eventCode: eventCode,
        files: selectedPhotos.map(p => ({
          name: p.relativePath,
          type: p.file.type
        }))
      });

      const urls = data.urls;

      // 2. Upload with concurrency (fast)
      let completed = 0;

      const uploadSingle = async (p, i) => {
        await fetch(urls[i].url, {
          method: "PUT",
          headers: {
            "Content-Type": p.file.type
          },
          body: p.file
        });

        completed++;
        setUploadProgress(Math.round((completed / selectedPhotos.length) * 100));
      };

      // limit concurrency to 5 (important)
      const chunkSize = 5;
      for (let i = 0; i < selectedPhotos.length; i += chunkSize) {
        const chunk = selectedPhotos.slice(i, i + chunkSize);
        await Promise.all(chunk.map((p, idx) => uploadSingle(p, i + idx)));
      }

      setSuccess(true);

    } catch (err) {
      console.error(err);
      setError("Upload failed. Try again.");
    } finally {
      setUploading(false);
    }
  };


  return (
    <div className="min-h-screen bg-surface text-foreground font-body">
      <nav className="glass-card sticky top-0 z-30 px-6 lg:px-12 py-4 flex items-center justify-between">
        <Link to="/dashboard" className="flex items-center gap-2 text-[#a7aac9] hover:text-white transition-colors">
          <ChevronLeft className="h-4 w-4" /> Back to Dashboard
        </Link>
        <div className="font-heading font-extrabold text-lg tracking-tight">Event Manager</div>
        <div className="w-24" /> {/* Spacer */}
      </nav>

      <main className="max-w-4xl mx-auto px-6 py-12 animate-fade-up">
        {step === 1 ? (
          <div className="space-y-8">
            <div className="text-center">
              <h1 className="font-heading font-extrabold text-4xl tracking-tighter">Create a <span className="text-gradient">Photo Vault</span></h1>
              <p className="mt-4 text-[#a7aac9]">Set up an event code for users to find their photos.</p>
            </div>

            <form onSubmit={onCreateEvent} className="bg-surface-container rounded-3xl p-8 max-w-lg mx-auto space-y-6">
              <h2 className="font-heading font-bold text-xl">Option 1: New Event</h2>
              <div>
                <label className="text-xs text-[#8a8fb4]  tracking-widest font-bold mb-2 block">Event Name</label>
                <input
                  value={eventName}
                  onChange={e => setEventName(e.target.value)}
                  placeholder="E.g. Summer Music Festival"
                  className="w-full h-14 px-6 rounded-2xl input-surface"
                />
              </div>
              <div>
                <label className="text-xs text-[#8a8fb4]  tracking-widest font-bold mb-2 block">Unique Event Code</label>
                <input
                  value={eventCode}
                  onChange={e => setEventCode(e.target.value)}
                  placeholder="E.g. FEST2024"
                  className="w-full h-14 px-6 rounded-2xl input-surface font-bold tracking-widest "
                />
              </div>

              {error && step === 1 && <p className="text-sm text-brand-error">{error}</p>}

              <GradientButton type="submit" loading={creating} disabled={!eventName || !eventCode}>
                <Plus className="h-5 w-5" /> Create & Start Uploading
              </GradientButton>

              <div className="relative my-8 flex items-center gap-3">
                <div className="flex-1 h-px bg-surface-high" />
                <span className="text-xs text-[#6b739a] font-body  tracking-widest">OR</span>
                <div className="flex-1 h-px bg-surface-high" />
              </div>

              <h2 className="font-heading font-bold text-xl">Option 2: Existing Event</h2>
              <div>
  <label className="text-xs text-[#8a8fb4] tracking-widest font-bold mb-2 block">
    Select Event
  </label>

  <select
    value={eventCode}
    onChange={(e) => {
      const selected = eventsList.find(ev => ev.code === e.target.value);
      setEventCode(selected.code);
      setEventName(selected.name);
    }}
    className="w-full h-14 px-6 rounded-2xl input-surface font-bold"
  >
    <option value="">Select an event</option>
    {eventsList.map(ev => (
      <option key={ev.id} value={ev.code}>
        {ev.name} ({ev.code})
      </option>
    ))}
  </select>
</div>
              <button
                type="button"
                onClick={onUseExisting}
                className="w-full h-14 rounded-full bg-surface-high text-white font-heading font-bold hover:bg-[#1f2b4d] transition-colors"
              >
                Find Event & Upload
              </button>

              {uploading && (
                <div className="w-full bg-surface-high rounded-full h-3 overflow-hidden">
                  <div
                    className="h-full bg-brand-primary transition-all"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              )}

            </form>
          </div>
        ) : (
          <div className="space-y-8">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="font-heading font-extrabold text-3xl tracking-tight">Upload to <span className="text-gradient">{eventCode}</span></h1>
                <p className="text-[#a7aac9] mt-1">{eventName}</p>
              </div>
              <button
                onClick={() => setStep(1)}
                className="text-sm text-[#a7aac9] hover:text-white underline underline-offset-4"
              >
                Change Event
              </button>
            </div>

            <div className="bg-surface-container rounded-3xl p-8 space-y-8">
              <div
                onClick={() => fileInputRef.current?.click()}
                className="h-60 rounded-2xl border-2 border-dashed border-[#1f2b4d] hover:border-brand-primary transition-colors flex flex-col items-center justify-center gap-4 cursor-pointer"
              >
                <div className="h-16 w-16 rounded-full bg-surface-high flex items-center justify-center">
                  <Upload className="h-8 w-8 text-brand-primary" />
                </div>
                <div className="text-center">
                  <p className="font-heading font-bold text-lg">Click to select photos</p>
                  <p className="text-sm text-[#a7aac9]">Select your random photos to populate this vault.</p>
                </div>
                <input
                  type="file"
                  ref={fileInputRef}
                  multiple
                  webkitdirectory="true"
                  accept="image/*"
                  className="hidden"
                  onChange={onFileSelect}
                />
              </div>

              {selectedPhotos.length > 0 && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <h3 className="font-heading font-bold">{selectedPhotos.length} photos selected</h3>
                    <button onClick={() => setSelectedPhotos([])} className="text-xs text-brand-error hover:underline">Clear all</button>
                  </div>

                  <div className="grid grid-cols-4 sm:grid-cols-6 gap-3 max-h-60 overflow-y-auto scrollbar-none p-2 bg-surface-high rounded-2xl">
                    {selectedPhotos.map((p, i) => (
                      <div key={i} className="relative aspect-square rounded-lg overflow-hidden group">
                        <img src={p.preview} alt="" className="h-full w-full object-cover" />
                        <button
                          onClick={() => removePhoto(i)}
                          className="absolute top-1 right-1 h-5 w-5 bg-black/60 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <X className="h-3 w-3 text-white" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {success ? (
                    <div className="flex flex-col items-center gap-4 py-4 animate-fade-up">
                      <CheckCircle className="h-12 w-12 text-green-400" />
                      <p className="font-heading font-bold text-xl text-green-400">Upload Complete!</p>
                      <p className="text-[#a7aac9]">Your random photos are now in the vault.</p>
                    </div>
                  ) : (
                    <GradientButton onClick={uploadPhotos} loading={uploading}>
                      Start Uploading {selectedPhotos.length} Photos
                    </GradientButton>
                  )}

                  {error && <p className="text-sm text-brand-error text-center">{error}</p>}
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
