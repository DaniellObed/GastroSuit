"use client";

import { useState, useEffect } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { UtensilsCrossed, Eye, EyeOff, Loader2 } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Evitar hydration mismatch y leer parámetros después de montar
  useEffect(() => {
    if (typeof window !== "undefined") {
      const qs = new URLSearchParams(window.location.search);
      if (qs.get("registered") === "true") {
        setSuccessMsg("¡Cuenta creada! Por favor inicia sesión.");
      }
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const result = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });

    setLoading(false);

    if (result?.error) {
      setError("Credenciales inválidas. Verifica tu email y contraseña.");
    } else {
      router.push("/");
      router.refresh();
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      {/* Background glow — softer for light mode */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-indigo-500/5 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 left-1/3 w-64 h-64 bg-indigo-500/5 rounded-full blur-3xl" />
      </div>

      <div className="w-full max-w-sm relative z-10 gs-slide-up">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-indigo-600 flex items-center justify-center mx-auto mb-4 shadow-xl shadow-indigo-100 transition-transform hover:scale-110 duration-500">
            <UtensilsCrossed size={28} className="text-white" />
          </div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tighter">GastroSuite</h1>
          <p className="text-slate-400 text-[10px] font-bold uppercase tracking-[0.2em] mt-1 italic">Premium Restaurant Engine</p>
        </div>

        <div className="gs-card !p-8 shadow-2xl shadow-slate-200/60 bg-white/80 backdrop-blur-xl border-slate-100">
          <h2 className="text-lg font-black text-slate-900 mb-6 text-center tracking-tight">
            INICIAR SESIÓN
          </h2>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-100 text-rose-600 text-[11px] font-bold text-center gs-fade-in uppercase tracking-wide">
              {error}
            </div>
          )}

          {/* Muestra mensaje de éxito si viene de /register */}
          {successMsg && !error && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 text-[11px] font-bold text-center gs-fade-in uppercase tracking-wide">
              {successMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="input-email" className="block text-[10px] font-black text-slate-400 mb-2 uppercase tracking-widest">
                Email Corporativo
              </label>
              <input
                id="input-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ejemplo@restaurante.com"
                className="gs-input !bg-slate-50/50 border-slate-100"
                required
              />
            </div>
            <div>
              <label htmlFor="input-password" className="block text-[10px] font-black text-slate-400 mb-2 uppercase tracking-widest">
                Contraseña
              </label>
              <div className="relative">
                <input
                  id="input-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="gs-input !bg-slate-50/50 border-slate-100 pr-10"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-indigo-600 transition-colors"
                  tabIndex={-1}
                  aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <button
                id="btn-login"
                type="submit"
                disabled={loading}
                className="gs-btn-primary w-full py-4 rounded-2xl font-black uppercase tracking-widest text-[11px] shadow-xl shadow-indigo-100 hover:shadow-indigo-200 active:scale-95 transition-all"
              >
                {loading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    PROCESANDO...
                  </>
                ) : (
                  "ACCEDER AL PANEL"
                )}
              </button>
              
              <div className="text-right">
                <a 
                  href="/forgot-password" 
                  className="text-[10px] font-black text-indigo-500 hover:text-indigo-700 uppercase tracking-widest transition-colors duration-200"
                >
                  ¿Olvidaste tu contraseña?
                </a>
              </div>
            </div>
          </form>
          
          <div className="mt-8 text-center text-[11px] font-bold text-slate-400 uppercase tracking-widest">
            ¿NUEVO AQUÍ?{" "}
            <a href="/register" className="text-indigo-600 hover:text-indigo-800 transition-colors underline-offset-4 decoration-indigo-200">
              SOLICITAR ACCESO
            </a>
          </div>
        </div>

        <p className="text-center text-[10px] font-black text-slate-300 uppercase tracking-[0.3em] mt-8">
          GastroSuite Cloud — v2.5.0
        </p>
      </div>
    </div>
  );
}
