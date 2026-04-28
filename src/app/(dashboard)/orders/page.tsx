"use client";

import { useState, useEffect, useCallback } from "react";
import Topbar from "@/components/layout/Topbar";
import { AppRole } from "@/domain/enums";
import Link from "next/link";
import { Plus, Search, Filter, History, RefreshCw, AlertCircle } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import clsx from "clsx";

interface Order {
  id: number;
  folio: string;
  total: number;
  estado: string;
  created_at: string;
  mesas: { numero: string };
  usuarios: { nombre: string };
}

const STATUS_PRIORITY: Record<string, number> = {
  pendiente: 1,
  completado: 2,
  cancelado: 3,
};

const STATUS_LABELS: Record<string, { label: string; cls: string }> = {
  completado: { label: "Completada", cls: "gs-badge-paid" },
  pendiente:  { label: "Pendiente",  cls: "gs-badge-pending" },
  cancelado:  { label: "Cancelada",  cls: "gs-badge-cancelled" },
};

const USER_ROLES = [AppRole.ADMIN, AppRole.WAITER];

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [filter, setFilter] = useState("Todas");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [search, setSearch] = useState("");

  const fetchOrders = useCallback(async (showRefreshSpinner = false) => {
    try {
      if (showRefreshSpinner) setRefreshing(true);
      else setLoading(true);

      let url = "/api/orders?limit=100";
      if (filter === "Pendientes") url += "&status=pendiente";
      if (filter === "Completadas") url += "&status=completado";
      if (filter === "Canceladas") url += "&status=cancelado";

      const res = await fetch(url);
      const data = await res.json();
      let fetched: Order[] = data.data?.orders || [];

      // Cuando el filtro es "Todas", pendientes siempre primero
      if (filter === "Todas") {
        fetched = fetched.sort((a, b) => {
          const pDiff = (STATUS_PRIORITY[a.estado] ?? 9) - (STATUS_PRIORITY[b.estado] ?? 9);
          if (pDiff !== 0) return pDiff;
          // Dentro del mismo estado: más reciente primero
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        });
      }

      setOrders(fetched);
      setLastUpdated(new Date());
    } catch (err) {
      console.error("Error fetching orders:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filter]);

  useEffect(() => {
    fetchOrders();
    // Auto-refresh cada 15 segundos para sincronizar con cocina
    const interval = setInterval(() => fetchOrders(), 15000);
    return () => clearInterval(interval);
  }, [fetchOrders]);

  // Filtro de búsqueda local
  const filteredOrders = orders.filter(o => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      o.folio.toLowerCase().includes(q) ||
      o.mesas?.numero?.toLowerCase().includes(q) ||
      o.id.toString().includes(q)
    );
  });

  const pendingCount = orders.filter(o => o.estado === "pendiente").length;

  return (
    <>
      <Topbar title="Listado de Órdenes" roles={USER_ROLES} />

      <div className="flex-1 p-6 max-w-7xl mx-auto w-full space-y-6 gs-fade-in">

        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <History size={16} className="text-indigo-600" />
              <p className="text-[10px] font-bold uppercase tracking-widest text-indigo-600">Gestión de Comandas</p>
            </div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">Registro de Ventas</h2>
            <p className="text-sm text-slate-500 font-medium">Visualiza y filtra el historial de órdenes recientes.</p>
          </div>

          <div className="flex items-center gap-3">
            {/* Indicador EN VIVO */}
            <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-100 rounded-2xl px-4 py-2">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[10px] font-black text-emerald-600 uppercase tracking-widest">EN VIVO</span>
              <span className="text-[10px] text-emerald-500 font-bold">
                {lastUpdated.toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
              </span>
            </div>

            {/* Botón Refrescar */}
            <button
              onClick={() => fetchOrders(true)}
              disabled={refreshing}
              className="w-10 h-10 bg-white border border-slate-200 rounded-2xl flex items-center justify-center text-slate-500 hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-200 transition-all disabled:opacity-50"
              title="Refrescar"
            >
              <RefreshCw size={16} className={clsx(refreshing && "animate-spin")} />
            </button>

            <Link
              href="/orders/new"
              className="gs-btn-primary gap-3 px-6 h-12 rounded-2xl shadow-xl shadow-indigo-100 transition-all hover:-translate-y-1"
            >
              <Plus size={20} />
              <span className="font-bold tracking-tight">NUEVA ORDEN</span>
            </Link>
          </div>
        </div>

        {/* Filtros + Búsqueda */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 py-2">
          <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-2xl border border-slate-200/50">
            {["Todas", "Pendientes", "Completadas", "Canceladas"].map((tab) => (
              <button
                key={tab}
                onClick={() => setFilter(tab)}
                className={clsx(
                  "px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wide transition-all duration-300 relative",
                  filter === tab
                    ? "bg-white text-indigo-600 shadow-sm"
                    : "text-slate-500 hover:text-slate-800"
                )}
              >
                {tab}
                {tab === "Todas" && pendingCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-amber-500 text-white text-[8px] font-black rounded-full flex items-center justify-center">
                    {pendingCount}
                  </span>
                )}
              </button>
            ))}
          </div>

          <div className="relative group">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar folio o mesa..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="gs-input !py-2 !pl-10 !w-64 bg-slate-50 border-slate-200"
            />
          </div>
        </div>

        {/* Tabla */}
        <div className="gs-card !p-0 overflow-hidden shadow-2xl shadow-slate-200/40">
          <div className="overflow-x-auto">
            <table className="gs-table">
              <thead className="bg-slate-50/50">
                <tr>
                  <th className="!text-slate-900 !font-black">Folio</th>
                  <th className="!text-slate-900 !font-black text-center">Mesa</th>
                  <th className="!text-slate-900 !font-black">Atendido por</th>
                  <th className="!text-slate-900 !font-black">Estado</th>
                  <th className="!text-slate-900 !font-black">Hora</th>
                  <th className="text-right !text-slate-900 !font-black">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i} className="animate-pulse">
                      <td colSpan={6} className="py-5">
                        <div className="h-4 bg-slate-100 rounded-full w-3/4 mx-auto" />
                      </td>
                    </tr>
                  ))
                ) : filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-20 text-center">
                      <div className="flex flex-col items-center gap-2">
                        <Filter size={32} className="text-slate-200" />
                        <p className="text-sm font-bold text-slate-400">No se encontraron órdenes</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map((order) => {
                    const statusConfig = STATUS_LABELS[order.estado] || STATUS_LABELS.pendiente;
                    const isPending = order.estado === "pendiente";

                    return (
                      <tr
                        key={order.id}
                        className={clsx(
                          "transition-colors group",
                          isPending
                            ? "bg-amber-50/30 hover:bg-amber-50/60"
                            : "hover:bg-indigo-50/30"
                        )}
                      >
                        <td className="font-bold text-slate-900">
                          {isPending && (
                            <span className="inline-block w-2 h-2 rounded-full bg-amber-500 animate-pulse mr-2 align-middle" />
                          )}
                          <span className="bg-slate-100 px-2 py-1 rounded text-[10px] mr-2">#{order.id}</span>
                          {order.folio}
                        </td>
                        <td className="text-center">
                          <span className="font-extrabold text-indigo-600 bg-indigo-50 px-3 py-1 rounded-xl border border-indigo-100">
                            {order.mesas?.numero || "N/A"}
                          </span>
                        </td>
                        <td className="font-bold text-slate-700 uppercase text-[11px] tracking-wider">
                          {order.usuarios?.nombre || "Sistema"}
                        </td>
                        <td>
                          <span className={clsx(statusConfig.cls, "!text-[10px] !font-black uppercase")}>
                            {statusConfig.label}
                          </span>
                        </td>
                        <td className="text-slate-400 text-[11px] font-bold">
                          {formatDistanceToNow(new Date(order.created_at), { addSuffix: true, locale: es })}
                        </td>
                        <td className="text-right font-black text-slate-900 text-base">
                          ${Number(order.total || 0).toFixed(2)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="bg-slate-50 px-6 py-4 flex items-center justify-between border-t border-slate-100">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              {filteredOrders.length} resultado{filteredOrders.length !== 1 ? "s" : ""}
              {pendingCount > 0 && (
                <span className="ml-3 text-amber-500">• {pendingCount} pendiente{pendingCount !== 1 ? "s" : ""} en cocina</span>
              )}
            </p>
            <div className="flex items-center gap-1">
              <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
              <span className="text-[10px] font-bold text-slate-500">SYNC AUTO c/15s</span>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
