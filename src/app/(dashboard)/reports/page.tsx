"use client";

import { useState, useEffect } from "react";
import Topbar from "@/components/layout/Topbar";
import { AppRole } from "@/domain/enums";
import { 
  BarChart3, 
  DollarSign, 
  CreditCard, 
  Smartphone, 
  Printer, 
  TrendingUp, 
  Calendar,
  Wallet,
  CheckCircle,
  AlertCircle
} from "lucide-react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import clsx from "clsx";

export default function ReportsPage() {
  const { data: session, status: authStatus } = useSession();
  const router = useRouter();
  const [stats, setStats] = useState<any>(null);
  const [activeShift, setActiveShift] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [modalType, setModalType] = useState<"open" | "close" | null>(null);
  const [monto, setMonto] = useState("");
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    if (authStatus === "unauthenticated") router.push("/login");
  }, [authStatus, router]);

  const fetchData = async () => {
    try {
      const [statsRes, shiftRes] = await Promise.all([
        fetch("/api/reports?period=today"),
        fetch("/api/cash-closures")
      ]);
      const statsData = await statsRes.json();
      const shiftData = await shiftRes.json();
      
      setStats(statsData.data);
      setActiveShift(shiftData.data);
    } catch (err) {
      console.error("Error fetching report data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleAction = async () => {
    setProcessing(true);
    try {
      const res = await fetch("/api/cash-closures", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: modalType,
          id: activeShift?.id,
          monto_apertura: modalType === "open" ? Number(monto) : undefined,
          monto_cierre: modalType === "close" ? Number(monto) : undefined,
        })
      });
      if (res.ok) {
        setModalType(null);
        setMonto("");
        fetchData();
      }
    } catch (err) {
      console.error("Action error:", err);
    } finally {
      setProcessing(false);
    }
  };

  if (authStatus === "loading" || loading || !stats) return <div className="p-12 text-center animate-pulse font-black text-slate-300 uppercase tracking-widest">Cargando Reportes...</div>;
  if (!session) return null;

  const paymentDistribution = stats?.paymentDistribution ? [
    { method: "Efectivo", icon: <DollarSign size={14} />, amount: stats.paymentDistribution.efectivo, count: stats.paymentDistribution.efectivoCount, color: "bg-emerald-500" },
    { method: "Tarjeta", icon: <CreditCard size={14} />, amount: stats.paymentDistribution.tarjeta, count: stats.paymentDistribution.tarjetaCount, color: "bg-sky-500" },
    { method: "Digital", icon: <Smartphone size={14} />, amount: stats.paymentDistribution.digital, count: stats.paymentDistribution.digitalCount, color: "bg-indigo-500" },
  ] : [];

  return (
    <>
      <Topbar title="Reportes Operativos" roles={[AppRole.ADMIN]} />
      
      <div className="flex-1 p-6 max-w-7xl mx-auto w-full space-y-8 gs-fade-in">
        
        {/* Period Header */}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
             <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600 border border-indigo-100">
                <BarChart3 size={24} />
             </div>
             <div>
                <h2 className="text-xl font-black text-slate-900 tracking-tight">Corte de Caja</h2>
                <p className="text-xs text-slate-500 font-bold uppercase tracking-widest flex items-center gap-2">
                   <Calendar size={12} className="text-indigo-400" />
                   Hoy, {new Date().toLocaleDateString("es-MX", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
                </p>
             </div>
          </div>
          <div className="flex bg-slate-100 p-1.5 rounded-2xl gap-1">
            {["Dia", "Semana", "Mes"].map((p) => (
              <button
                key={p}
                className={clsx(
                  "px-4 py-2 text-[10px] font-black uppercase tracking-widest rounded-xl transition-all",
                  p === "Dia" ? "bg-white text-indigo-600 shadow-sm" : "text-slate-500 hover:text-slate-700"
                )}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        {/* Financial Distribution Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {paymentDistribution.map((item) => (
            <div key={item.method} className="gs-card !p-6 flex flex-col justify-between group">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                   <div className={clsx("w-8 h-8 rounded-lg flex items-center justify-center text-white", item.color)}>
                      {item.icon}
                   </div>
                   <span className="text-xs font-black text-slate-900 uppercase tracking-widest">{item.method}</span>
                </div>
                <span className="text-[10px] font-bold text-slate-400">{item.count} TRANS.</span>
              </div>
              <p className="text-3xl font-black text-slate-900 mb-4 tracking-tighter">${item.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
              
              <div className="space-y-2">
                 <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                   <div
                     className={clsx("h-full transition-all duration-1000", item.color)}
                     style={{ width: `${(item.amount / stats.revenue) * 100 || 0}%` }}
                   />
                 </div>
                 <div className="flex justify-between items-center text-[10px] font-bold text-slate-400">
                    <span>PARTICIPACIÓN</span>
                    <span>{Math.round((item.amount / stats.revenue) * 100) || 0}%</span>
                 </div>
              </div>
            </div>
          ))}
        </div>

        {/* Comparative Stats Row */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
           
           {/* Revenue Breakdown */}
           <div className="lg:col-span-8 space-y-4">
              <div className="flex items-center gap-2 px-2">
                 <TrendingUp size={16} className="text-indigo-600" />
                 <h3 className="text-xs font-black text-slate-400 uppercase tracking-[0.2em]">Rendimiento del Turno</h3>
              </div>
              
              <div className="gs-card !p-8 bg-gradient-to-br from-indigo-600 to-indigo-800 text-white border-none shadow-2xl shadow-indigo-200">
                 <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 divide-y sm:divide-y-0 sm:divide-x divide-indigo-500/30">
                    <div className="space-y-2">
                       <p className="text-indigo-200 text-[11px] font-black uppercase tracking-widest">Ingresos Totales (Bruto)</p>
                       <p className="text-5xl font-black tracking-tighter">${stats.revenue.toLocaleString()}</p>
                       <p className="text-indigo-300 text-xs font-medium">Sincronizado hace 1 min</p>
                    </div>
                    <div className="sm:pl-8 space-y-4">
                       <div className="flex justify-between items-end">
                          <div>
                             <p className="text-indigo-200 text-[10px] font-black uppercase tracking-widest">Ticket Promedio</p>
                             <p className="text-2xl font-black">${Number(stats.avgTicket || 0).toFixed(2)}</p>
                          </div>
                          <div className="text-emerald-400 flex items-center text-xs font-bold">
                             <TrendingUp size={14} className="mr-1" /> +12%
                          </div>
                       </div>
                       <div className="flex justify-between items-end">
                          <div>
                             <p className="text-indigo-200 text-[10px] font-black uppercase tracking-widest">Órdenes Liquidadas</p>
                             <p className="text-2xl font-black">{stats.totalTransactions}</p>
                          </div>
                          <p className="text-indigo-300 text-[10px] font-bold uppercase">Meta: 50</p>
                       </div>
                    </div>
                 </div>
              </div>
           </div>

           {/* Quick Actions / Status */}
           <div className="lg:col-span-4 space-y-4">
              <h3 className="text-xs font-black text-slate-400 uppercase tracking-[0.2em] px-2">Estado de Operación</h3>
              <div className="gs-card flex flex-col gap-3 !p-6">
                 
                 <button 
                   onClick={() => window.print()}
                   className="w-full h-14 bg-white border-2 border-slate-100 hover:border-indigo-600 rounded-2xl flex items-center justify-center gap-3 transition-all group shadow-sm print:hidden"
                 >
                    <Printer size={20} className="text-slate-400 group-hover:text-indigo-600" />
                    <span className="text-sm font-black text-slate-900 uppercase">Imprimir Registro X</span>
                 </button>

                 <div className="pt-4 mt-2 border-t border-slate-50 text-center">
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-2">
                       Operador: <span className="text-slate-900">{session.user?.name}</span>
                    </p>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">
                       Estado: <span className={activeShift ? "text-emerald-500" : "text-rose-500"}>{activeShift ? "Turno Activo" : "Sin Turno Abierto"}</span>
                    </p>
                    {activeShift && (
                       <p className="text-[9px] text-slate-500 mt-1 uppercase font-bold italic">Abierto desde: {new Date(activeShift.fecha_apertura).toLocaleTimeString()}</p>
                    )}
                 </div>
              </div>
           </div>
        </div>

        {/* Modales Compartidos */}
        {modalType && (
           <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4 gs-fade-in print:hidden">
              <div className="bg-white rounded-[2.5rem] w-full max-w-md p-8 shadow-2xl gs-slide-up space-y-6">
                 <div className="flex items-center gap-4">
                    <div className={clsx("w-14 h-14 rounded-2xl flex items-center justify-center", modalType === "open" ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600")}>
                       <Wallet size={28} />
                    </div>
                    <div>
                       <h3 className="text-xl font-black text-slate-900 uppercase">
                          {modalType === "open" ? "Abrir Turno" : "Cierre de Caja"}
                       </h3>
                       <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">
                          {modalType === "open" ? "Indica el monto inicial en caja" : "Confirma el monto final contado"}
                       </p>
                    </div>
                 </div>

                 <div className="space-y-4 pt-2">
                    <div className="relative">
                       <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-black">$</span>
                       <input 
                         type="number" 
                         value={monto}
                         onChange={(e) => setMonto(e.target.value)}
                         placeholder="0.00"
                         className="w-full h-16 bg-slate-50 border-none rounded-2xl pl-8 pr-4 text-2xl font-black text-slate-900 focus:ring-2 focus:ring-indigo-500 transition-all outline-none"
                         autoFocus
                       />
                    </div>
                 </div>

                 <div className="flex gap-3 pt-2">
                    <button onClick={() => setModalType(null)} className="flex-1 h-14 bg-slate-50 text-slate-500 font-black uppercase text-xs rounded-2xl hover:bg-slate-100 transition-all">Cancelar</button>
                    <button 
                       onClick={handleAction}
                       disabled={processing || !monto}
                       className={clsx(
                         "flex-[2] h-14 text-white font-black uppercase text-xs rounded-2xl shadow-xl transition-all flex items-center justify-center gap-2",
                         modalType === "open" ? "bg-emerald-600 shadow-emerald-100" : "bg-rose-600 shadow-rose-100",
                         (processing || !monto) && "opacity-50 cursor-not-allowed"
                       )}
                    >
                       {processing ? "Procesando..." : "Confirmar Acción"}
                    </button>
                 </div>
              </div>
           </div>
        )}

      </div>
    </>
  );
}
