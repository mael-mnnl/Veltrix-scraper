import { useState, FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { Music2, ArrowRight } from "lucide-react";

export default function LoginPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (isRegister) {
        await register({ email, password, displayName });
      } else {
        await login(email, password);
      }
      navigate("/");
    } catch (err: any) {
      setError(err.message || "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      {/* Background accent */}
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-[600px] h-[400px] bg-accent-lime/5 rounded-full blur-[120px] pointer-events-none" />

      <div className="w-full max-w-sm relative">
        {/* Logo */}
        <div className="flex items-center gap-3 mb-10 justify-center animate-fade-up">
          <div className="w-11 h-11 rounded-xl bg-accent-lime/20 flex items-center justify-center">
            <Music2 size={22} className="text-accent-lime" />
          </div>
          <div>
            <div className="text-lg font-bold tracking-tight">Veltrix Records</div>
            <div className="text-[10px] text-white/30 uppercase tracking-[0.2em]">Promoter Platform</div>
          </div>
        </div>

        {/* Card */}
        <div className="card p-6 animate-fade-up-delay-1">
          <h1 className="text-lg font-semibold mb-1">
            {isRegister ? "Create an account" : "Welcome back"}
          </h1>
          <p className="text-sm text-white/40 mb-6">
            {isRegister
              ? "Sign up to start promoting"
              : "Sign in to your dashboard"}
          </p>

          {error && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm px-4 py-2.5 rounded-xl mb-4">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {isRegister && (
              <div>
                <label className="label">Display Name</label>
                <input
                  type="text"
                  className="input"
                  placeholder="Your name"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  required
                />
              </div>
            )}

            <div>
              <label className="label">Email</label>
              <input
                type="email"
                className="input"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="label">Password</label>
              <input
                type="password"
                className="input"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
              />
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? "Please wait..." : isRegister ? "Create account" : "Sign in"}
              <ArrowRight size={16} />
            </button>
          </form>

          <div className="mt-5 text-center">
            <button
              type="button"
              onClick={() => {
                setIsRegister(!isRegister);
                setError("");
              }}
              className="text-sm text-white/40 hover:text-white/70 transition-colors"
            >
              {isRegister ? "Already have an account? Sign in" : "Don't have an account? Sign up"}
            </button>
          </div>
        </div>

        {/* Demo credentials hint */}
        <div className="mt-4 text-center text-[11px] text-white/20 animate-fade-up-delay-2">
          Demo: admin@veltrix.com / admin123
        </div>
      </div>
    </div>
  );
}
