"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Global crash:", error);
  }, [error]);

  return (
    <html>
      <body className="bg-[#0d0f14] text-white flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">Algo salió mal</h2>
          <p className="text-slate-400 mb-6">{error.message || "Error interno de la aplicación."}</p>
          <button
            onClick={() => reset()}
            className="px-4 py-2 bg-indigo-600 rounded-lg hover:bg-indigo-500 transition-colors"
          >
            Intentar de nuevo
          </button>
        </div>
      </body>
    </html>
  );
}
