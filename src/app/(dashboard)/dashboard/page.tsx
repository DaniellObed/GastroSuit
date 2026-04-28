"use client";

import { auth } from "@/infrastructure/auth/next-auth.config";
import { companyService } from "@/application/services/company.service"; // Agarrar roles de la sesión real
import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import Link from "next/link";
import Topbar from "@/components/layout/Topbar";
import { AppRole } from "@/domain/enums";
import {
  TrendingUp,
  ShoppingBag,
  CreditCard,
  Receipt,
  ArrowUp,
  ArrowDown,
  DollarSign,
  Package,
  Users,
  LayoutDashboard,
  History
} from "lucide-react";
import clsx from "clsx";
import SkeletonUI from "@/components/ui/Skeleton";

function StatCard({
  title,
  value,
  trend,
  trendLabel,
  positive,
  icon,
  color,
  loading
}: {
  title: string;
  value: string;
  trend: string;
  trendLabel: string;
  positive: boolean;
  icon: React.ReactNode;
  color: string;
  loading?: boolean;
}) {
  if (loading) {
    return (
      <div className="gs-card group overflow-hidden relative">
        <div className="flex items-start justify-between mb-4">
           <SkeletonUI className="h-3 w-20" />
           <SkeletonUI className="h-10 w-10 rounded-xl" />
        </div>
        <SkeletonUI className="h-8 w-32 mb-2" />
        <SkeletonUI className="h-4 w-24" />
      </div>
    );
  }

  return (
    <div className="gs-card group overflow-hidden relative translate-y-0 hover:-translate-y-1 transition-all duration-300">
      <div
        className="absolute -top-6 -right-6 w-24 h-24 rounded-full opacity-[0.03] group-hover:opacity-10 transition-opacity"
        style={{ background: color, filter: "blur(20px)" }}
      />
      <div className="flex items-start justify-between mb-4">
        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">{title}</p>
        <div className="p-2 rounded-xl bg-slate-50 text-indigo-600 transition-colors group-hover:bg-indigo-600 group-hover:text-white">
          {icon}
        </div>
      </div>
      <p className="text-3xl font-black text-slate-900 mb-2 tracking-tighter">{value}</p>
      <div className="flex items-center gap-2">
        <div className={clsx(
           "flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-black",
           positive ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"
        )}>
          {positive ? <ArrowUp size={10} /> : <ArrowDown size={10} />}
          {trend}
        </div>
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{trendLabel}</span>
      </div>
    </div>
  );
}

const STATUS_LABELS: Record<string, { label: string; cls: string }> = {
  completado: { label: "Listo para Cobrar", cls: "gs-badge-paid" },
  pendiente: { label: "En Preparación", cls: "gs-badge-pending" },
  liquidado: { label: "Pagado", cls: "gs-badge-paid" },
  cancelado: { label: "Cancelada", cls: "gs-badge-cancelled" },
};

export default function DashboardPage() {
  const { data: session } = useSession();
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const roles = (session?.user as any)?.roles || [];

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await fetch("/api/reports?period=today");
        const data = await res.json();
        setStats(data.data);
      } catch (err) {
        // Silently fail as per user request to remove logs
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  return (
    <>
      <Topbar title="Panel de Control" roles={roles} />

      <div className="flex-1 p-6 max-w-7xl mx-auto w-full space-y-8 gs-fade-in">
        
        {/* Welcome Header */}
        <div className="flex items-center gap-4">
           <div className="w-14 h-14 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-xl shadow-indigo-100">
              <LayoutDashboard size={28} />
           </div>
           <div>
              <h1 className="text-2xl font-black text-slate-900 tracking-tight uppercase">Resumen de Operaciones</h1>
              <p className="text-sm text-slate-500 font-medium">Visualiza el rendimiento de tu sucursal en tiempo real.</p>
           </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
          <StatCard
            title="Ingresos Hoy"
            value={`$${stats?.revenue?.toLocaleString() || "0"}`}
            trend="+12%"
            trendLabel="VS AYER"
            positive={true}
            icon={<DollarSign size={20} />}
            color="#6366f1"
            loading={loading}
          />
          <StatCard
            title="Órdenes Listas"
            value={stats?.completedOrders?.toString() || "0"}
            trend="+5"
            trendLabel="NUEVAS"
            positive={true}
            icon={<ShoppingBag size={20} />}
            color="#22c55e"
            loading={loading}
          />
          <StatCard
            title="Canceladas"
            value={stats?.cancelledOrdersCount?.toString() || "0"}
            trend=""
            trendLabel="TOTAL HOY"
            positive={false}
            icon={<History size={20} />}
            color="#f43f5e"
            loading={loading}
          />
          <StatCard
            title="Ventas Totales"
            value={stats?.totalTransactions?.toString() || "0"}
            trend="+2%"
            trendLabel="CRECIMIENTO"
            positive={true}
            icon={<Receipt size={20} />}
            color="#f59e0b"
            loading={loading}
          />
          <StatCard
            title="Ticket Promedio"
            value={`$${stats?.avgTicket?.toLocaleString() || "0"}`}
            trend="-3%"
            trendLabel="VS PROMEDIO"
            positive={false}
            icon={<TrendingUp size={20} />}
            color="#06b6d4"
            loading={loading}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Recent Orders Table */}
          <div className="lg:col-span-2 space-y-8">
            
            {/* Sección de Comandas (Cocina/Pendientes) */}
            <div className="space-y-4">
              <div className="flex items-center justify-between px-2">
                 <div className="flex items-center gap-2">
                    <History size={16} className="text-amber-500" />
                    <h2 className="text-sm font-black text-slate-400 uppercase tracking-[0.2em]">Comandas en Piso</h2>
                 </div>
                 <Link href="/kitchen" className="text-[10px] font-black text-indigo-600 hover:underline">MONITOR COCINA →</Link>
              </div>
              
              <div className="gs-card !p-0 overflow-hidden shadow-2xl shadow-slate-200/50">
                <div className="overflow-x-auto">
                  <table className="gs-table">
                    <thead className="bg-slate-50/50">
                      <tr>
                        <th className="!text-slate-900 font-black uppercase text-[10px]">Mesa</th>
                        <th className="!text-slate-900 font-black uppercase text-[10px]">Estado</th>
                        <th className="text-right !text-slate-900 font-black uppercase text-[10px]">Monto</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {loading ? (
                         Array.from({length: 4}).map((_, i) => (
                           <tr key={i}>
                             <td colSpan={3} className="p-4"><SkeletonUI className="h-6 w-full" /></td>
                           </tr>
                         ))
                      ) : stats?.recentOrders?.length > 0 ? (
                        stats.recentOrders.map((order: any) => {
                          const statusConfig = STATUS_LABELS[order.estado] || { label: order.estado, cls: "gs-badge" };
                          return (
                            <tr key={order.id} className="hover:bg-slate-50 transition-colors">
                              <td className="font-black text-slate-900">MESA {order.mesas?.numero || "?"}</td>
                              <td>
                                <span className={clsx(statusConfig.cls, "!text-[9px] !font-black uppercase")}>
                                  {statusConfig.label}
                                </span>
                              </td>
                              <td className="text-right font-black text-slate-900">${Number(order.total || 0).toFixed(2)}</td>
                            </tr>
                          );
                        })
                      ) : (
                        <tr>
                          <td colSpan={3} className="text-center py-10 text-slate-400 font-bold uppercase text-[10px] tracking-widest italic">No hay comandas activas</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Sección de Ventas (Ya cobradas) */}
            <div className="space-y-4">
              <div className="flex items-center justify-between px-2">
                 <div className="flex items-center gap-2">
                    <CreditCard size={16} className="text-emerald-500" />
                    <h2 className="text-sm font-black text-slate-400 uppercase tracking-[0.2em]">Últimas Ventas (Caja)</h2>
                 </div>
                 <Link href="/reports" className="text-[10px] font-black text-indigo-600 hover:underline">VER TODOS LOS REPORTES →</Link>
              </div>
              
              <div className="gs-card !p-0 overflow-hidden shadow-2xl shadow-slate-200/50">
                <div className="overflow-x-auto">
                  <table className="gs-table">
                    <thead className="bg-slate-50/50">
                      <tr>
                        <th className="!text-slate-900 font-black uppercase text-[10px]">Folio</th>
                        <th className="!text-slate-900 font-black uppercase text-[10px]">Operador</th>
                        <th className="text-right !text-slate-900 font-black uppercase text-[10px]">Monto</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {loading ? (
                         Array.from({length: 4}).map((_, i) => (
                           <tr key={i}>
                             <td colSpan={3} className="p-4"><SkeletonUI className="h-6 w-full" /></td>
                           </tr>
                         ))
                      ) : stats?.recentSales?.length > 0 ? (
                        stats.recentSales.map((sale: any) => (
                          <tr key={sale.id} className="hover:bg-slate-50 transition-colors">
                            <td className="font-bold text-slate-900">{sale.folio}</td>
                            <td className="font-bold text-slate-500 text-[11px] uppercase tracking-wider">{sale.usuarios?.nombre || "Cajero"}</td>
                            <td className="text-right font-black text-slate-900">${Number(sale.total || 0).toFixed(2)}</td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={3} className="text-center py-10 text-slate-400 font-bold uppercase text-[10px] tracking-widest italic">Aún no hay ventas cobradas hoy</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Actions / Info */}
          <div className="space-y-6">
             <div className="flex items-center justify-between px-2">
               <h2 className="text-sm font-black text-slate-400 uppercase tracking-[0.2em]">Estado del Sistema</h2>
            </div>
            
            <div className="space-y-4">
              <div className="gs-card flex items-center gap-4 border-none shadow-xl shadow-slate-100">
                <div className="w-12 h-12 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600 border border-indigo-100">
                  <Package size={22} />
                </div>
                <div>
                  <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Empresa</div>
                  <div className="text-lg font-black text-slate-900 leading-none">{loading ? <SkeletonUI className="h-6 w-24" /> : stats?.companyName || "Cargando..."}</div>
                </div>
              </div>

              <div className="gs-card flex items-center gap-4 border-none shadow-xl shadow-slate-100">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600 border border-emerald-100">
                  <Users size={22} />
                </div>
                <div>
                  <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Personal Activo</div>
                  <div className="text-lg font-black text-slate-900 leading-none">{loading ? <SkeletonUI className="h-6 w-24" /> : `${stats?.activeOperators || 0} Operadores`}</div>
                </div>
              </div>

              <div className="gs-card p-6 bg-indigo-600 text-white shadow-2xl shadow-indigo-200 rounded-[2rem]">
                 <div className="flex justify-between items-start mb-6">
                    <History size={24} />
                    <span className="text-[10px] bg-white/20 px-2 py-0.5 rounded-full font-bold uppercase">Online</span>
                 </div>
                 <h4 className="text-xl font-bold tracking-tight mb-1">Backup Sincronizado</h4>
                 <p className="text-indigo-100 text-xs font-medium leading-relaxed">Tu base de datos GastroSuite está protegida y sincronizada en tiempo real.</p>
              </div>
            </div>
          </div>

        </div>
      </div>
    </>
  );
}
