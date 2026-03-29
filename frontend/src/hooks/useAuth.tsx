import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from "react";
import { auth as authApi, User } from "../api/client";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: { email: string; password: string; displayName: string; paymentInfo?: string }) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const me = await authApi.me();
      setUser(me);
    } catch {
      localStorage.removeItem("veltrix_token");
      setUser(null);
    }
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("veltrix_token");
    if (token) {
      refreshUser().finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [refreshUser]);

  const login = async (email: string, password: string) => {
    const res = await authApi.login(email, password);
    localStorage.setItem("veltrix_token", res.token);
    setUser(res.user);
  };

  const register = async (data: { email: string; password: string; displayName: string; paymentInfo?: string }) => {
    const res = await authApi.register(data);
    localStorage.setItem("veltrix_token", res.token);
    setUser(res.user);
  };

  const logout = () => {
    localStorage.removeItem("veltrix_token");
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
