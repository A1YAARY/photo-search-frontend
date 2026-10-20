import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { api } from "../lib/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const updateUserState = (userData) => {
    if (userData && userData.id) {
      // The session token comes back only from /auth/verify-otp; keep it out of React state.
      const { token, ...profile } = userData;
      if (token) localStorage.setItem("token", token);
      setUser(profile);
    } else {
      localStorage.removeItem("token");
      setUser(false);
    }
  };

  const checkAuth = useCallback(async () => {
    try {
      const { data } = await api.get("/auth/me");
      updateUserState(data);
    } catch {
      updateUserState(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined" && window.location.hash?.includes("session_id=")) {
      setLoading(false);
      return;
    }
    checkAuth();
  }, [checkAuth]);

  const logout = async () => {
    try {
      await api.post("/auth/logout");
    } catch {}
    updateUserState(false);
  };

  return (
    <AuthContext.Provider value={{ user, setUser: updateUserState, loading, checkAuth, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be inside AuthProvider");
  return ctx;
}
