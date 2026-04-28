"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { UtensilsCrossed, Loader2, CheckCircle2, Lock, Eye, EyeOff } from "lucide-react";
import Link from "next/link";

function ResetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      setError("Token de recuperación no encontrado o inválido.");
    }
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password.length < 6) {
      setError("La contraseña debe tener al menos 6 caracteres.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Las contraseñas no coinciden.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ token, password }),
        headers: { "Content-Type": "application/json" },
      });

      const data = await res.json();

      if (data.success) {
        setSuccess(true);
        setTimeout(() => {
          router.push("/login");
        }, 3000);
      } else {
        setError(data.message || "No se pudo actualizar la contraseña.");
      }
    } catch (err) {
      setError("Error de conexión con el servidor.");
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="text-center py-8">
        <div className="w-20 h-20 rounded-full bg-emerald-50 flex items-center justify-center mx-auto mb-6 gs-fade-in shadow-inner">
          <CheckCircle2 size={40} className="text-emerald-500" />
        </div>
        <h2 className="text-xl font-black text-slate-900 mb-2 tracking-tight uppercase">
          ¡LISTO!
        </h2>
        <p className="text-slate-400 text-[10px] mb-8 font-bold uppercase tracking-widest leading-relaxed">
          Tu contraseña ha sido actualizada. <br/> Redirigiendo al login...
        </p>
      </div>
    );
  }

  return (
    <>
      <h2 className="text-lg font-black text-slate-900 mb-2 text-center tracking-tight uppercase">
        NUEVA CONTRASEÑA
      </h2>
      <p className="text-slate-400 text-[10px] text-center mb-8 font-bold uppercase tracking-wider leading-relaxed">
        Establece una contraseña segura para tu acceso corporativo.
      </p>

      {error && (
        <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-100 text-rose-600 text-[11px] font-bold text-center uppercase tracking-wide gs-fade-in">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label className="block text-[10px] font-black text-slate-400 mb-2 uppercase tracking-widest">
            Nueva Contraseña
          </label>
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="gs-input !bg-slate-50/50 border-slate-100"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-indigo-600 transition-colors"
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <div>
          <label className="block text-[10px] font-black text-slate-400 mb-2 uppercase tracking-widest">
            Confirmar Contraseña
          </label>
          <input
            type={showPassword ? "text" : "password"}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="••••••••"
            className="gs-input !bg-slate-50/50 border-slate-100"
            required
          />
        </div>

        <button
          type="submit"
          disabled={loading || !token}
          className="gs-btn-primary w-full py-4 rounded-2xl font-black uppercase tracking-widest text-[11px] shadow-xl shadow-indigo-100 hover:shadow-indigo-200 active:scale-95 transition-all inline-flex items-center justify-center gap-3"
        >
          {loading ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              GUARDANDO...
            </>
          ) : (
            <>
              <Lock size={16} />
              ACTUALIZAR CREDENCIALES
            </>
          )}
        </button>
      </form>
    </>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      {/* Background glow */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-indigo-500/5 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 left-1/3 w-64 h-64 bg-indigo-500/5 rounded-full blur-3xl" />
      </div>

      <div className="w-full max-w-sm relative z-10 gs-slide-up">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-indigo-600 flex items-center justify-center mx-auto mb-4 shadow-xl">
            <UtensilsCrossed size={28} className="text-white" />
          </div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tighter">GastroSuite</h1>
          <p className="text-slate-400 text-[10px] font-bold uppercase tracking-[0.2em] mt-1 italic">Identity Protection</p>
        </div>

        <div className="gs-card !p-8 shadow-2xl shadow-slate-200/60 bg-white/80 backdrop-blur-xl border-slate-100">
          <Suspense fallback={<div className="flex justify-center p-12"><Loader2 className="animate-spin text-indigo-600" /></div>}>
            <ResetPasswordContent />
          </Suspense>

          <div className="mt-8 text-center">
            <Link
              href="/login"
              className="text-[10px] font-black text-slate-400 hover:text-indigo-600 uppercase tracking-widest transition-colors duration-200"
            >
              Cancelar y volver
            </Link>
          </div>
        </div>

        <p className="text-center text-[10px] font-black text-slate-300 uppercase tracking-[0.3em] mt-8">
          Encryption Standard AES-256
        </p>
      </div>
    </div>
  );
}
