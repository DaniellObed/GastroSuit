"use client";

import { useState } from "react";
import { UtensilsCrossed, ArrowLeft, Loader2, MailCheck } from "lucide-react";
import Link from "next/link";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
        const res = await fetch("/api/auth/forgot-password", {
            method: "POST",
            body: JSON.stringify({ email }),
            headers: { "Content-Type": "application/json" }
        });
        
        const data = await res.json();
        
        if (data.success) {
            setSent(true);
        } else {
            setError(data.message || "No se pudo procesar la solicitud.");
        }
    } catch (err) {
        setError("Error de conexión con el servidor.");
    } finally {
        setLoading(false);
    }
  };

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
          <div className="w-16 h-16 rounded-2xl bg-indigo-600 flex items-center justify-center mx-auto mb-4 shadow-xl shadow-indigo-100">
            <UtensilsCrossed size={28} className="text-white" />
          </div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tighter">GastroSuite</h1>
          <p className="text-slate-400 text-[10px] font-bold uppercase tracking-[0.2em] mt-1 italic">Security Protocol</p>
        </div>

        <div className="gs-card !p-8 shadow-2xl shadow-slate-200/60 bg-white/80 backdrop-blur-xl border-slate-100">
          {!sent ? (
            <>
              <h2 className="text-lg font-black text-slate-900 mb-2 text-center tracking-tight uppercase">
                RECUPERAR ACCESO
              </h2>
              <p className="text-slate-400 text-[10px] text-center mb-6 font-bold uppercase tracking-wider leading-relaxed">
                Ingresa tu email corporativo para recibir las instrucciones de recuperación.
              </p>

              {error && (
                <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-100 text-rose-600 text-[11px] font-bold text-center uppercase tracking-wide">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <label htmlFor="reset-email" className="block text-[10px] font-black text-slate-400 mb-2 uppercase tracking-widest">
                    Email de Usuario
                  </label>
                  <input
                    id="reset-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ejemplo@restaurante.com"
                    className="gs-input !bg-slate-50/50 border-slate-100"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="gs-btn-primary w-full py-4 rounded-2xl font-black uppercase tracking-widest text-[11px] shadow-xl shadow-indigo-100 hover:shadow-indigo-200 active:scale-95 transition-all"
                >
                  {loading ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      ENVIANDO...
                    </>
                  ) : (
                    "ENVIAR INSTRUCCIONES"
                  )}
                </button>
              </form>
            </>
          ) : (
            <div className="text-center py-4">
              <div className="w-20 h-20 rounded-full bg-emerald-50 flex items-center justify-center mx-auto mb-6 gs-fade-in">
                <MailCheck size={40} className="text-emerald-500" />
              </div>
              <h2 className="text-lg font-black text-slate-900 mb-2 tracking-tight uppercase">
                EMAIL ENVIADO
              </h2>
              <p className="text-slate-400 text-[10px] mb-8 font-bold uppercase tracking-wider leading-relaxed">
                Si existe una cuenta asociada a <span className="text-indigo-600">{email}</span>, recibirás un enlace para resetear tu contraseña en unos minutos.
              </p>
              
              <Link
                href="/login"
                className="gs-btn-secondary w-full py-4 rounded-2xl font-black uppercase tracking-widest text-[10px] inline-flex items-center justify-center gap-2"
              >
                VOLVER AL LOGIN
              </Link>
            </div>
          )}

          {!sent && (
            <div className="mt-8 text-center">
              <Link
                href="/login"
                className="inline-flex items-center gap-2 text-[10px] font-black text-slate-400 hover:text-indigo-600 uppercase tracking-widest transition-colors duration-200"
              >
                <ArrowLeft size={12} />
                VOLVER al inicio
              </Link>
            </div>
          )}
        </div>

        <p className="text-center text-[10px] font-black text-slate-300 uppercase tracking-[0.3em] mt-8">
          GastroSuite Cloud — Security Hub
        </p>
      </div>
    </div>
  );
}
