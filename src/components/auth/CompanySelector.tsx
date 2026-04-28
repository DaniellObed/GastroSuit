
"use client";

import { useState, useEffect } from "react";
import { ChevronDown, Building2, Check } from "lucide-react";

interface Company {
  id: number;
  nombre: string;
}

export default function CompanySelector() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [compRes, ctxRes] = await Promise.all([
          fetch("/api/companies"),
          fetch("/api/auth/context")
        ]);
        
        const compData = await compRes.json();
        const ctxData = await ctxRes.json();

        if (compData.success) {
          setCompanies(compData.data);
        }
        if (ctxData.empresa_id) {
          setSelectedId(ctxData.empresa_id);
        }
      } catch (err) {
        console.error("Error fetching companies:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleSelect = async (id: number) => {
    try {
      const res = await fetch("/api/auth/context", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ empresa_id: id })
      });

      if (res.ok) {
        setSelectedId(id);
        setIsOpen(false);
        // Recargar la página para que todos los Server Components usen la nueva cookie
        window.location.reload();
      }
    } catch (err) {
      console.error("Error setting context:", err);
    }
  };

  const selectedCompany = companies.find((c) => c.id === selectedId);

  if (loading) return <div className="animate-pulse h-10 w-32 bg-slate-100 rounded-xl" />;
  if (companies.length === 0) return null;

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-2 bg-indigo-50 border border-indigo-100 rounded-xl text-indigo-700 hover:bg-indigo-100 transition-all duration-300"
      >
        <Building2 size={16} />
        <span className="text-sm font-bold truncate max-w-[120px]">
          {selectedCompany?.nombre || "Seleccionar..."}
        </span>
        <ChevronDown size={14} className={`transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setIsOpen(false)} />
          <div className="absolute top-full right-0 mt-2 w-56 bg-white border border-slate-100 rounded-2xl shadow-xl z-20 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
            <div className="p-2 max-h-[300px] overflow-y-auto">
              <div className="px-3 py-2 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Cambiar de Empresa
              </div>
              {companies.map((company) => (
                <button
                  key={company.id}
                  onClick={() => handleSelect(company.id)}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-slate-50 transition-colors group"
                >
                  <span className={`text-sm ${selectedId === company.id ? 'font-bold text-indigo-600' : 'text-slate-600'}`}>
                    {company.nombre}
                  </span>
                  {selectedId === company.id && <Check size={14} className="text-indigo-600" />}
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
