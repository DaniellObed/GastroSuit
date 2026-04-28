"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { UtensilsCrossed, Eye, EyeOff, Loader2 } from "lucide-react";

export default function RegisterPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    restaurantName: "",
    userName: "",
    email: "",
    password: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Error al crear la cuenta");
      }

      // Cuenta creada, redirigir a login
      router.push("/login?registered=true");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0d0f14] flex items-center justify-center p-4">
      {/* Background glow */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 right-1/4 w-96 h-96 bg-purple-600/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 left-1/4 w-64 h-64 bg-indigo-600/08 rounded-full blur-3xl" />
      </div>

      <div className="w-full max-w-md relative z-10 gs-slide-up my-8">
        {/* Logo */}
        <div className="text-center mb-6">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center mx-auto mb-3 shadow-xl shadow-indigo-500/30">
            <UtensilsCrossed size={24} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white">Únete a GastroSuite</h1>
          <p className="text-slate-500 text-sm mt-1">Crea la cuenta de tu restaurante</p>
        </div>

        {/* Form card */}
        <div className="gs-card-glass p-7">
          {error && (
            <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm text-center gs-fade-in">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="input-resto-name" className="block text-xs font-medium text-slate-400 mb-1.5">
                Nombre de tu Restaurante
              </label>
              <input
                id="input-resto-name"
                type="text"
                value={formData.restaurantName}
                onChange={(e) => setFormData({ ...formData, restaurantName: e.target.value })}
                placeholder="Ej. Tacos El Pastor"
                className="gs-input"
                required
              />
            </div>
            
            <div>
              <label htmlFor="input-user-name" className="block text-xs font-medium text-slate-400 mb-1.5">
                Tu Nombre Completo
              </label>
              <input
                id="input-user-name"
                type="text"
                value={formData.userName}
                onChange={(e) => setFormData({ ...formData, userName: e.target.value })}
                placeholder="Juan Pérez"
                className="gs-input"
                required
              />
            </div>

            <div>
              <label htmlFor="input-email" className="block text-xs font-medium text-slate-400 mb-1.5">
                Email
              </label>
              <input
                id="input-email"
                type="email"
                autoComplete="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="juan@restaurante.com"
                className="gs-input"
                required
              />
            </div>
            
            <div>
              <label htmlFor="input-password" className="block text-xs font-medium text-slate-400 mb-1.5">
                Contraseña
              </label>
              <div className="relative">
                <input
                  id="input-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  placeholder="••••••••"
                  className="gs-input pr-10"
                  minLength={6}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              id="btn-register"
              type="submit"
              disabled={loading}
              className="gs-btn-primary w-full py-3 mt-2"
            >
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Creando cuenta...
                </>
              ) : (
                "Comenzar prueba gratis"
              )}
            </button>
          </form>

          <div className="mt-6 text-center text-sm text-slate-400">
            ¿Ya tienes una cuenta?{" "}
            <Link href="/login" className="text-indigo-400 hover:underline font-medium">
              Inicia sesión aquí
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
