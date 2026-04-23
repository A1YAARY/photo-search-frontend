import { useState, useRef, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { useNavigate, Link } from "react-router-dom";
import { LogOut, Sparkles, Camera, Upload, Search, Download, ImageIcon, Plus, Users } from "lucide-react";
import GradientButton from "../components/GradientButton";
import { api, formatApiErrorDetail } from "../lib/api";

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

 

  const [searching, setSearching] = useState(false);
  const [eventCode, setEventCode] = useState("");
  const [searchPhoto, setSearchPhoto] = useState(null);
  const [results, setResults] = useState(null);
  const [cameraActive, setCameraActive] = useState(false);

  const videoRef = useRef(null);
  const fileInputRef = useRef(null);

  const onLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => setSearchPhoto(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const uploadToS3 = async (url, file) => {
    await fetch(url, {
      method: "PUT",
      headers: {
        "Content-Type": file.type,
      },
      body: file,
    });
  };

  const base64ToFile = async (base64) => {
    const res = await fetch(base64);
    const blob = await res.blob();
    return new File([blob], "selfie.jpg", { type: blob.type });
  };

  const getUploadUrl = async (file) => {
    try {
      const { data } = await api.post("/photos/get-screenshots", {
        files: [
          {
            name: file.name,
            type: file.type,
          },
        ],
        eventCode,
      });

      return data.urls[0]; // { key, url }
    } catch (err) {
      console.error("Error getting upload URL:", err);
      throw err;
    }
  };


  const startCamera = async () => {
    setCameraActive(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) videoRef.current.srcObject = stream;
    } catch (err) {
      console.error("Camera error:", err);
      setCameraActive(false);
    }
  };

  const capturePhoto = () => {
    const canvas = document.createElement("canvas");
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    canvas.getContext("2d").drawImage(videoRef.current, 0, 0);
    setSearchPhoto(canvas.toDataURL("image/jpeg"));

    // Stop camera
    const stream = videoRef.current.srcObject;
    stream.getTracks().forEach(track => track.stop());
    setCameraActive(false);
  };

  const onSearch = async () => {
    if (!searchPhoto || !eventCode) return;

    setSearching(true);
    setResults(null);

    try {
      // 1. Convert base64 → file
      const file = await base64ToFile(searchPhoto);

      // 2. Get presigned URL
      const { key, url } = await getUploadUrl(file);

      // 3. Upload to S3
      await uploadToS3(url, file);

      // 4. Call Lambda
      const response = await fetch(
        `https://wes6s7ltvgo3chsoticyuvjox40bnsps.lambda-url.ap-south-1.on.aws/?event_code=${user.email}-${eventCode}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            event: {
              bucket: "photo-search-image",
              name: key,
            },
          }),
        }
      );

      const raw = await response.json();
      const parsed = JSON.parse(raw.body);

      setResults(parsed.urls);

    } catch (err) {
      console.error("Search error:", err);
    } finally {
      setSearching(false);
    }

    
  };


  return (
    <div className="relative min-h-screen bg-surface overflow-hidden" data-testid="dashboard-page">
      <div className="absolute -top-40 right-10 w-[500px] h-[500px] rounded-full bg-gradient-cta blob" />

      <nav className="relative z-20 glass-card sticky top-0 px-6 lg:px-12 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="h-8 w-8 rounded-xl bg-gradient-cta flex items-center justify-center">
            <span className="h-2.5 w-2.5 rounded-sm bg-surface" />
          </span>
          <span className="font-heading font-extrabold text-lg tracking-tight">Eventpix</span>
        </div>
        <div className="flex items-center gap-4">
          <Link to="/events" className="hidden sm:flex items-center gap-2 h-10 px-4 rounded-full bg-surface-high text-xs font-bold text-brand-primary border border-brand-primary/20 hover:bg-brand-primary/10 transition-colors">
            <Plus className="h-3.5 w-3.5" /> Event Manager
          </Link>
          <div className="flex items-center gap-3">
            {user?.profilePhoto ? (
              <img src={user.profilePhoto} alt="" className="h-9 w-9 rounded-full object-cover" />
            ) : (
              <div className="h-9 w-9 rounded-full bg-gradient-cta flex items-center justify-center text-[#0a0081] font-heading font-bold text-sm">
                {(user?.firstName?.[0] || user?.email?.[0] || "?")}
              </div>
            )}
            <span className="text-sm font-body text-[#c7cae6] hidden sm:block">
              {user?.firstName} {user?.lastName}
            </span>
          </div>
          <button onClick={onLogout} className="flex items-center gap-2 h-10 px-4 rounded-full bg-surface-highest text-sm text-white hover:bg-[#1f2b4d] transition-colors">
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </nav>

      <main className="relative z-10 max-w-6xl mx-auto px-6 lg:px-12 py-16 animate-fade-up">
        <div className="max-w-2xl">
          <p className=" tracking-[0.28em] text-xs font-semibold text-brand-tertiary mb-4 flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5" /> AI-Powered Search
          </p>
          <h1 className="font-heading font-extrabold text-4xl sm:text-5xl lg:text-6xl tracking-tighter leading-[1.05]">
            Find yourself in <span className="text-gradient">every moment.</span>
          </h1>
          <p className="mt-6 text-[#a7aac9] font-body">
            Upload a selfie and enter an event code to instantly discover all photos of you.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 bg-surface-container rounded-[1.5rem] p-8 space-y-8">
            {/* Search Photo Input */}
            <div className="space-y-4">
              <label className="text-sm font-heading font-bold">1. Upload your selfie</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="h-40 rounded-2xl bg-surface-high border-2 border-dashed border-[#1f2b4d] hover:border-brand-primary transition-colors flex flex-col items-center justify-center gap-3 cursor-pointer overflow-hidden relative"
                >
                  {searchPhoto ? (
                    <img src={searchPhoto} alt="preview" className="h-full w-full object-cover" />
                  ) : (
                    <>
                      <Upload className="h-6 w-6 text-brand-primary" />
                      <span className="text-xs text-[#8a8fb4] font-body">Drag & drop or browse</span>
                    </>
                  )}
                  <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleFileUpload} />
                </div>

                <div className="h-40 rounded-2xl bg-surface-high flex flex-col items-center justify-center gap-3 overflow-hidden relative">
                  {cameraActive ? (
                    <>
                      <video ref={videoRef} autoPlay playsInline className="absolute inset-0 h-full w-full object-cover" />
                      <button
                        onClick={capturePhoto}
                        className="absolute bottom-3 left-1/2 -translate-x-1/2 h-10 w-10 rounded-full bg-white flex items-center justify-center shadow-lg active:scale-95 transition"
                      >
                        <div className="h-8 w-8 rounded-full border-2 border-surface" />
                      </button>
                    </>
                  ) : (
                    <>
                      <Camera className="h-6 w-6 text-brand-primary" />
                      <button onClick={startCamera} className="text-xs text-brand-primary font-bold hover:underline">Use Camera</button>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Event Code Input */}
            <div className="space-y-4">
              <label className="text-sm font-heading font-bold">2. Enter event code</label>
              <input
                value={eventCode}
                onChange={(e) => setEventCode(e.target.value)}
                placeholder="E.g. WEDDING2024"
                className="w-full h-14 px-6 rounded-2xl font-body text-base input-surface tracking-widest  font-bold"
              />
            </div>

            <GradientButton onClick={onSearch} loading={searching} disabled={!searchPhoto || !eventCode}>
              <Search className="h-5 w-5" /> Search Photos
            </GradientButton>

            {searching && (
              <div className="h-1 w-full bg-surface-high rounded-full overflow-hidden mt-4">
                <div className="h-full bg-gradient-cta animate-shimmer" style={{ width: '50%', backgroundSize: '200% 100%' }} />
              </div>
            )}
          </div>

          <div className="lg:col-span-5 space-y-6">
            <div className="bg-surface-container rounded-[1.5rem] p-8">
              <h3 className="font-heading font-bold text-lg mb-4">How it works</h3>
              <ul className="space-y-4 text-sm text-[#a7aac9] font-body">
                <li className="flex gap-3">
                  <span className="h-6 w-6 rounded-full bg-surface-highest flex items-center justify-center flex-shrink-0 text-white font-bold text-[10px]">1</span>
                  <span>We extract a unique facial signature from your selfie.</span>
                </li>
                <li className="flex gap-3">
                  <span className="h-6 w-6 rounded-full bg-surface-highest flex items-center justify-center flex-shrink-0 text-white font-bold text-[10px]">2</span>
                  <span>Our AI compares it against thousands of event photos instantly.</span>
                </li>
                <li className="flex gap-3">
                  <span className="h-6 w-6 rounded-full bg-surface-highest flex items-center justify-center flex-shrink-0 text-white font-bold text-[10px]">3</span>
                  <span>Only photos matching you are displayed for download.</span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Results Gallery */}
        {results && (
          <div className="mt-16 space-y-8 animate-fade-up">
            <div className="flex items-center justify-between">
              <h2 className="font-heading font-extrabold text-3xl tracking-tight">
                Found <span className="text-gradient">{results.length} photos</span>
              </h2>
              <div className="px-4 py-2 rounded-full bg-[#141f38] text-brand-secondary text-xs font-bold border border-brand-secondary/20">
                Event: {eventCode}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {results.map((url,index) => (
                <div key={index} className="group relative rounded-2xl overflow-hidden bg-surface-container aspect-[4/5]">
                  <img src={url} alt="" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0a0081]/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-6">
                    <button className="h-12 w-full rounded-full bg-white text-surface font-bold text-sm flex items-center justify-center gap-2 active:scale-95 transition">
                      <Download className="h-4 w-4" /> Download Original
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {!results && !searching && (
          <div className="mt-24 flex flex-col items-center text-center py-20 border-2 border-dashed border-[#1f2b4d] rounded-[2rem]">
            <div className="h-20 w-20 rounded-full bg-surface-high flex items-center justify-center mb-6">
              <ImageIcon className="h-8 w-8 text-[#3c4a75]" />
            </div>
            <h3 className="font-heading font-bold text-xl mb-2 text-[#6b739a]">No results yet</h3>
            <p className="text-sm text-[#4d5781] max-w-xs font-body">Upload your selfie and enter an event code to start searching for your moments.</p>
          </div>
        )}
      </main>
    </div>
  );
}
