import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ChevronDown, LogOut, Mail, Phone, CalendarHeart } from "lucide-react";
import { useAuth } from "../context/AuthContext";

function Avatar({ user, size = "h-9 w-9", text = "text-sm" }) {
  const initial = (user?.firstName?.[0] || user?.email?.[0] || "?").toUpperCase();
  return user?.profilePhoto ? (
    <img src={user.profilePhoto} alt="" className={`${size} rounded-full object-cover`} />
  ) : (
    <span className={`${size} ${text} rounded-full bg-surface-highest text-fg font-semibold flex items-center justify-center`}>{initial}</span>
  );
}

export default function ProfileMenu() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const fullName = [user?.firstName, user?.lastName].filter(Boolean).join(" ") || "Your account";

  const onLogout = async () => {
    setOpen(false);
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
        data-testid="profile-menu-button"
        className="h-10 pl-1 pr-2 rounded-full hover:bg-surface-high transition-colors flex items-center gap-1.5"
      >
        <Avatar user={user} />
        <ChevronDown className={`h-3.5 w-3.5 text-fg-subtle transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div role="menu" className="absolute right-0 mt-2 w-72 rounded-2xl bg-surface-container shadow-card p-2 z-50 animate-fade-up" style={{ animationDuration: "0.18s" }}>
          <div className="flex items-center gap-3 p-3">
            <Avatar user={user} size="h-12 w-12" text="text-lg" />
            <div className="min-w-0">
              <p className="font-semibold truncate">{fullName}</p>
              <p className="text-xs text-fg-subtle">Event photo finder</p>
            </div>
          </div>

          <dl className="px-3 pb-3 space-y-2 text-sm">
            <div className="flex items-center gap-2.5 text-fg-muted">
              <Mail className="h-4 w-4 text-fg-faint flex-shrink-0" />
              <dd className="truncate" title={user?.email}>{user?.email}</dd>
            </div>
            {user?.phone && (
              <div className="flex items-center gap-2.5 text-fg-muted">
                <Phone className="h-4 w-4 text-fg-faint flex-shrink-0" />
                <dd className="truncate">{user.phone}</dd>
              </div>
            )}
          </dl>

          <div className="border-t border-line pt-2 space-y-0.5">
            <Link to="/events" onClick={() => setOpen(false)} role="menuitem" className="w-full h-10 px-3 rounded-xl text-sm flex items-center gap-2.5 text-fg hover:bg-surface-high transition-colors">
              <CalendarHeart className="h-4 w-4 text-fg-subtle" /> Your events
            </Link>
            <button onClick={onLogout} role="menuitem" data-testid="logout-button" className="w-full h-10 px-3 rounded-xl text-sm flex items-center gap-2.5 text-brand-error hover:bg-brand-error/10 transition-colors">
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
