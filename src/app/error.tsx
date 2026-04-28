"use client";

import { useEffect } from "react";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Route crash:", error);
  }, [error]);

  return (
    <div className="flex items-center justify-center min-h-screen bg-[#0d0f14] text-white p-6">
      <div className="text-center gs-card">
        <h2 className="text-2xl font-bold mb-4 text-red-400">Oops, ocurrió un problema</h2>
        <p className="text-slate-400 mb-6 max-w-md">{error.message || "Error renderizando la pantalla."}</p>
        <button
          onClick={() => reset()}
          className="px-4 py-2 bg-indigo-600 rounded-lg hover:bg-indigo-500 transition-colors"
        >
          Recargar sección
        </button>
      </div>
    </div>
  );
}
