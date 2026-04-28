
"use client";

import { useState, useEffect } from "react";
import { ChevronDown, MapPin, Check } from "lucide-react";

interface Branch {
  id: number;
  nombre: string;
}

export default function BranchSelector() {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [branchRes, ctxRes] = await Promise.all([
          fetch("/api/branches"),
          fetch("/api/auth/branch")
        ]);
        
        const branchData = await branchRes.json();
        const ctxData = await ctxRes.json();

        if (branchData.success) {
          setBranches(branchData.data);
        }
        if (ctxData.sucursal_id) {
          setSelectedId(ctxData.sucursal_id);
        } else if (branchData.data.length > 0) {
          // Si no hay sucursal seleccionada, pero hay disponibles, 
          // podríamos no seleccionar ninguna por defecto o pedir al usuario.
          // Por ahora dejamos null para "Todas" o "Ninguna"
        }
      } catch (err) {
        console.error("Error fetching branches:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleSelect = async (id: number | null) => {
    try {
      const res = await fetch("/api/auth/branch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sucursal_id: id })
      });

      if (res.ok) {
        setSelectedId(id);
        setIsOpen(false);
        // Recargar la página para que todos los Server Components usen la nueva cookie
        window.location.reload();
      }
    } catch (err) {
      console.error("Error setting branch context:", err);
    }
  };

  const selectedBranch = branches.find((b) => b.id === selectedId);

  if (loading) return <div className="animate-pulse h-10 w-32 bg-slate-100 rounded-xl" />;
  if (branches.length <= 1 && !selectedId) return null; // No mostrar si solo hay una sucursal y ya es la de defecto (o ninguna)

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-2 bg-emerald-50 border border-emerald-100 rounded-xl text-emerald-700 hover:bg-emerald-100 transition-all duration-300"
      >
        <MapPin size={16} />
        <span className="text-sm font-bold truncate max-w-[120px]">
          {selectedBranch?.nombre || "Sucursal..."}
        </span>
        <ChevronDown size={14} className={`transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setIsOpen(false)} />
          <div className="absolute top-full left-0 mt-2 w-56 bg-white border border-slate-100 rounded-2xl shadow-xl z-20 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
            <div className="p-2 max-h-[300px] overflow-y-auto">
              <div className="px-3 py-2 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Cambiar de Sucursal
              </div>
              
              <button
                onClick={() => handleSelect(null)}
                className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-slate-50 transition-colors group"
              >
                <span className={`text-sm ${selectedId === null ? 'font-bold text-emerald-600' : 'text-slate-600'}`}>
                  Todas las Sucursales
                </span>
                {selectedId === null && <Check size={14} className="text-emerald-600" />}
              </button>

              {branches.map((branch) => (
                <button
                  key={branch.id}
                  onClick={() => handleSelect(branch.id)}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-slate-50 transition-colors group"
                >
                  <span className={`text-sm ${selectedId === branch.id ? 'font-bold text-emerald-600' : 'text-slate-600'}`}>
                    {branch.nombre}
                  </span>
                  {selectedId === branch.id && <Check size={14} className="text-emerald-600" />}
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
