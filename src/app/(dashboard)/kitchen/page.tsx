"use client";

import { useState, useEffect } from "react";
import Topbar from "@/components/layout/Topbar";
import { AppRole } from "@/domain/enums";
import { ChefHat, Clock, CheckCircle2, AlertCircle } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import clsx from "clsx";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";

const USER_ROLES = [AppRole.ADMIN, AppRole.KITCHEN];

interface KitchenItem {
  id: number;
  cantidad: number;
  notas?: string;
  estado: string;
  productos: { nombre: string };
}

interface KitchenOrder {
  id: number;
  folio: string;
  mesa_id: number;
  mesas: { numero: string };
  created_at: string;
  detalle_pedido: KitchenItem[];
}

// ─── Agrupar ítems por nombre + notas para mostrar la cantidad agrupada ─────
// Ejemplo: 3 ítems "Hamburguesa" con notas "Sin: Cebolla" → { key, nombre, notas, count, ids[] }
interface GroupedItem {
  key: string;
  nombre: string;
  notas: string;
  count: number;
  ids: number[];
  originalItem: KitchenItem;
}

function groupItems(items: KitchenItem[]): GroupedItem[] {
  const map = new Map<string, GroupedItem>();

  for (const item of items) {
    if (item.estado === "cancelado") continue;
    // La clave de agrupación es nombre + notas (exactamente la misma configuración)
    const key = `${item.productos.nombre}||${item.notas || ""}`;
    if (map.has(key)) {
      const existing = map.get(key)!;
      existing.count += item.cantidad;
      existing.ids.push(item.id);
    } else {
      map.set(key, {
        key,
        nombre: item.productos.nombre,
        notas: item.notas || "",
        count: item.cantidad,
        ids: [item.id],
        originalItem: item
      });
    }
  }

  return Array.from(map.values());
}

// ─────────────────────────────────────────────────────────────────────────────

export default function KitchenPage() {
  const [orders, setOrders] = useState<KitchenOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingIds, setProcessingIds] = useState<Set<number>>(new Set());
  const [refreshKey, setRefreshKey] = useState(0);
  const [confirmConfig, setConfirmConfig] = useState<{
    isOpen: boolean;
    title: string;
    description: string;
    onConfirm: () => void;
    variant?: "danger" | "warning";
  }>({
    isOpen: false,
    title: "",
    description: "",
    onConfirm: () => {},
  });

  useEffect(() => {
    const fetchPendingOrders = async () => {
      try {
        const res = await fetch("/api/orders?status=pendiente");
        const data = await res.json();
        setOrders(data.data?.orders || []);
      } catch (err) {
        console.error("Error fetching kitchen orders:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchPendingOrders();
    // Auto-refresh cada 15 segundos
    const interval = setInterval(() => setRefreshKey(k => k + 1), 15000);
    return () => clearInterval(interval);
  }, [refreshKey]);

  const handleComplete = async (id: number) => {
    setProcessingIds(prev => new Set(prev).add(id));
    try {
      const res = await fetch(`/api/orders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "completado" })
      });
      if (res.ok) {
        setOrders(prev => prev.filter(o => o.id !== id));
      }
    } catch (err) {
      // Silencio
    } finally {
      setProcessingIds(prev => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  const handleCancelOrder = async (id: number) => {
    setConfirmConfig({
      isOpen: true,
      title: "Cancelar Orden",
      description: "¿Estás seguro de que deseas cancelar TODA la orden?",
      variant: "danger",
      onConfirm: async () => {
        setConfirmConfig(prev => ({ ...prev, isOpen: false }));
        setProcessingIds(prev => new Set(prev).add(id));
        try {
          const res = await fetch(`/api/orders/${id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: "cancelado" })
          });
          if (res.ok) {
            setOrders(prev => prev.filter(o => o.id !== id));
          }
        } catch (err) {
          // Silencio
        } finally {
          setProcessingIds(prev => { const next = new Set(prev); next.delete(id); return next; });
        }
      }
    });
  };

  const handleCancelItem = async (orderId: number, itemId: number) => {
    setConfirmConfig({
      isOpen: true,
      title: "Quitar Platillo",
      description: "¿Deseas quitar este platillo de la orden?",
      variant: "warning",
      onConfirm: async () => {
        setConfirmConfig(prev => ({ ...prev, isOpen: false }));
        try {
          const res = await fetch(`/api/orders/items/${itemId}/cancel`, { method: "POST" });
          if (res.ok) {
            setOrders(prev => prev.map(o => {
              if (o.id !== orderId) return o;
              return {
                ...o,
                detalle_pedido: o.detalle_pedido.filter(i => i.id !== itemId)
              };
            }).filter(o => o.detalle_pedido.filter(i => i.estado !== "cancelado").length > 0));
          }
        } catch (err) {
          // Silencio
        }
      }
    });
  };

  return (
    <>
      <Topbar title="Comandero de Cocina" roles={USER_ROLES} />

      <div className="flex-1 p-6 max-w-7xl mx-auto w-full space-y-6 gs-fade-in">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">Órdenes para Cocinar</h2>
            <p className="text-sm text-slate-500 font-medium">Gestión en tiempo real de la producción culinaria.</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="bg-white border border-slate-100 rounded-2xl px-4 py-2 shadow-sm flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></div>
              <span className="text-xs font-bold text-slate-600">{orders.length} PENDIENTES</span>
            </div>
            <button
              onClick={() => setRefreshKey(k => k + 1)}
              className="gs-btn-secondary !p-2 rounded-xl"
              title="Refrescar"
            >
              <Clock size={18} />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : orders.length === 0 ? (
          <div className="gs-card flex flex-col items-center justify-center py-24 text-center bg-slate-50 border-dashed">
            <ChefHat size={48} className="text-slate-200 mb-4" />
            <p className="text-lg font-bold text-slate-400">Cocina despejada</p>
            <p className="text-xs text-slate-400 uppercase tracking-widest font-bold mt-1">Esperando nuevas comandas...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
            {orders.map((order) => {
              const activeItems = order.detalle_pedido.filter(i => i.estado !== "cancelado");
              const grouped = groupItems(activeItems);

              return (
                <div
                  key={order.id}
                  className="gs-card border-none bg-white shadow-xl shadow-slate-200/50 flex flex-col overflow-hidden relative group translate-y-0 hover:-translate-y-1 transition-all"
                >
                  {/* Visual accent */}
                  <div className="absolute top-0 left-0 right-0 h-1.5 bg-amber-400" />

                  {/* Header */}
                  <div className="p-5 border-b border-slate-100 bg-slate-50/30">
                    <div className="flex justify-between items-start mb-2">
                      <span className="text-[10px] font-black text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded uppercase tracking-wider">#{order.id}</span>
                      <div className="flex items-center gap-1.5 text-slate-400 text-[10px] font-bold">
                        <Clock size={12} />
                        {formatDistanceToNow(new Date(order.created_at), { addSuffix: true, locale: es })}
                      </div>
                    </div>
                    <h3 className="text-2xl font-black text-slate-900 tracking-tighter">MESA {order.mesas?.numero || "S/M"}</h3>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">FOLIO: {order.folio}</p>
                  </div>

                  {/* Items agrupados */}
                  <div className="flex-1 p-6 space-y-3">
                    {grouped.map(group => (
                      <div key={group.key} className="flex items-start gap-4 p-4 rounded-2xl hover:bg-slate-50 transition-colors group/item border border-slate-100">
                        {/* Cantidad */}
                        <div className="w-12 h-12 rounded-xl bg-slate-900 text-white text-xl font-black flex items-center justify-center flex-shrink-0">
                          {group.count}×
                        </div>

                        <div className="flex-1 min-w-0">
                          <span className="text-lg text-slate-800 font-extrabold leading-tight uppercase tracking-tight block">
                            {group.nombre}
                          </span>

                          {/* Instrucciones de personalización */}
                          {group.notas ? (
                            <div className="mt-2 bg-amber-50 border-l-4 border-amber-400 p-3 rounded-r-xl">
                              <span className="text-sm font-black text-amber-700 leading-tight block">
                                🔔 {group.notas}
                              </span>
                            </div>
                          ) : (
                            <span className="text-[10px] font-bold text-emerald-500 bg-emerald-50 px-2 py-1 rounded-full mt-1 inline-block">CON TODO</span>
                          )}
                        </div>

                        {/* Botón de quitar — solo muestra si hay 1 ítem en el grupo */}
                        {group.ids.length === 1 && (
                          <button
                            onClick={() => handleCancelItem(order.id, group.ids[0])}
                            className="opacity-0 group-hover/item:opacity-100 p-2 text-rose-300 hover:text-rose-600 transition-all"
                            title="Quitar platillo"
                          >
                            <AlertCircle size={20} />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Alerta si lleva más de 15 minutos */}
                  {Date.now() - new Date(order.created_at).getTime() > 900000 && (
                    <div className="px-5 py-2 bg-rose-50 flex items-center gap-2 text-rose-600">
                      <AlertCircle size={14} />
                      <span className="text-[10px] font-bold uppercase tracking-wide">Más de 15 min en espera</span>
                    </div>
                  )}

                  {/* Acciones */}
                  <div className="p-4 bg-slate-50/50 border-t border-slate-100 flex gap-3">
                    <button
                      onClick={() => handleCancelOrder(order.id)}
                      disabled={processingIds.has(order.id)}
                      className="w-14 h-14 bg-white border border-rose-100 text-rose-500 rounded-2xl flex items-center justify-center hover:bg-rose-50 transition-all active:scale-95 disabled:opacity-50"
                      title="Cancelar toda la orden"
                    >
                      <AlertCircle size={24} />
                    </button>
                    <button
                      onClick={() => handleComplete(order.id)}
                      disabled={processingIds.has(order.id)}
                      className="flex-1 h-14 gs-btn-success rounded-2xl flex items-center justify-center gap-3 text-base font-black shadow-lg shadow-emerald-100 hover:shadow-emerald-200 transition-all active:scale-95 disabled:opacity-70"
                    >
                      {processingIds.has(order.id) ? (
                        <div className="w-6 h-6 border-4 border-white/30 border-t-white rounded-full animate-spin"></div>
                      ) : (
                        <>
                          <CheckCircle2 size={24} />
                          MARCAR COMO LISTA
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ConfirmDialog
        {...confirmConfig}
        onClose={() => setConfirmConfig(prev => ({ ...prev, isOpen: false }))}
      />
    </>
  );
}
