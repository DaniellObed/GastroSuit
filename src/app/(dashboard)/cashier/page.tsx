"use client";

import { useState, useEffect } from "react";
import Topbar from "@/components/layout/Topbar";
import { AppRole } from "@/domain/enums";
import { CreditCard, Smartphone, DollarSign, CheckCircle, Receipt, ArrowRight, User, Wallet, AlertCircle, History } from "lucide-react";
import clsx from "clsx";
import { useSession } from "next-auth/react";
import Button from "@/components/ui/Button";
import SkeletonUI from "@/components/ui/Skeleton";

const USER_ROLES = [AppRole.ADMIN, AppRole.CASHIER];

interface OrderItem {
  cantidad: number;
  precio: number;
  productos: { nombre: string };
}

interface CashierOrder {
  id: number;
  orderNumber: number;
  folio: string;
  total: number;
  mesas: { numero: string };
  usuarios: { nombre: string };
  detalle_pedido: OrderItem[];
}

const PAYMENT_METHODS = [
  { id: 1, label: "Efectivo", icon: <DollarSign size={18} />, color: "text-emerald-600" },
  { id: 2, label: "Tarjeta", icon: <CreditCard size={18} />, color: "text-sky-600" },
  { id: 3, label: "Transferencia", icon: <Wallet size={18} />, color: "text-indigo-600" },
  { id: 4, label: "QR / Digital", icon: <Smartphone size={18} />, color: "text-amber-600" },
];

export default function CashierPage() {
  const { data: session } = useSession();
  const [orders, setOrders] = useState<CashierOrder[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<CashierOrder | null>(null);
  const [paymentMethodId, setPaymentMethodId] = useState<number>(1);
  const [loading, setLoading] = useState(true);
  const [activeShift, setActiveShift] = useState<any>(null);
  const [loadingShift, setLoadingShift] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [paidFolio, setPaidFolio] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"pending" | "paid">("pending");
  const [modalType, setModalType] = useState<"open" | "close" | null>(null);
  const [monto, setMonto] = useState("");
  const [cashReceived, setCashReceived] = useState<string>("");

  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        const shiftRes = await fetch("/api/cash-closures");
        const shiftData = await shiftRes.json();
        setActiveShift(shiftData.data);
        setLoadingShift(false);

        const status = activeTab === "pending" ? "completado" : "liquidado";
        const res = await fetch(`/api/orders?status=${status}`);
        const data = await res.json();
        setOrders(data.data?.orders || []);
      } catch (err) {
        // Silencio en errores por petición del usuario
      } finally {
        setLoading(false);
      }
    };
    fetchInitialData();
  }, [paidFolio, activeTab]);

  const handleShiftAction = async () => {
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
        const shiftData = await res.json();
        setActiveShift(modalType === "open" ? shiftData.data : null);
        setModalType(null);
        setMonto("");
      }
    } catch (err) {
      // Sin logs
    } finally {
      setProcessing(false);
    }
  };

  const handleCharge = async () => {
    if (!selectedOrder) return;
    setProcessing(true);
    try {
      const response = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: selectedOrder.id,
          method_id: paymentMethodId,
          cashReceived: paymentMethodId === 1 ? Number(cashReceived) : undefined,
        })
      });

      if (!response.ok) throw new Error("Error al procesar pago");

      setPaidFolio(selectedOrder.folio);
      setSelectedOrder(null);
      setCashReceived("");
      setTimeout(() => setPaidFolio(null), 4000);
    } catch (err) {
      // Sin logs
    } finally {
      setProcessing(false);
    }
  };

  const calculateSubtotal = (order: CashierOrder) => {
    return Number(order.total) / 1.16;
  };

  const calculateTax = (order: CashierOrder) => {
    return Number(order.total) - calculateSubtotal(order);
  };

  return (
    <>
      <Topbar title="Módulo de Caja" roles={USER_ROLES} />

      <div className="flex-1 p-6 max-w-7xl mx-auto w-full space-y-6 gs-fade-in relative">
        
        {/* Status Bar / Shift Manager */}
        <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-4 rounded-3xl border border-slate-100 shadow-sm">
           <div className="flex items-center gap-3">
              <div className={clsx("w-3 h-3 rounded-full animate-pulse", activeShift ? "bg-emerald-500" : "bg-rose-500")} />
              <div>
                <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest leading-none mb-1">Estado de Caja</p>
                <p className="text-sm font-black text-slate-900 uppercase">{activeShift ? "Turno en curso" : "Terminal Cerrada"}</p>
              </div>
           </div>

           <div className="flex items-center gap-3">
              {activeShift && (
                <div className="hidden sm:block text-right pr-4 border-r border-slate-100">
                   <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest leading-none mb-1">Cajero</p>
                   <p className="text-xs font-bold text-slate-700">{session?.user?.name || "Cargando..."}</p>
                </div>
              )}
              
              {!activeShift ? (
                <Button 
                  onClick={() => setModalType("open")} 
                  variant="success" 
                  size="sm" 
                  leftIcon={<Wallet size={16} />}
                >
                  ABRIR TURNO
                </Button>
              ) : (
                <Button 
                  onClick={() => setModalType("close")} 
                  variant="danger" 
                  size="sm" 
                  leftIcon={<AlertCircle size={16} />}
                >
                  CERRAR CAJA
                </Button>
              )}
           </div>
        </div>

        {paidFolio && (
          <div className="gs-card !bg-white border-emerald-500 shadow-2xl shadow-emerald-100 flex items-center justify-between p-6 gs-slide-up z-20">
            <div className="flex items-center gap-4">
               <div className="w-12 h-12 bg-emerald-500 rounded-full flex items-center justify-center text-white">
                  <CheckCircle size={28} />
               </div>
               <div>
                  <h3 className="text-lg font-black text-slate-900 tracking-tight">¡Venta Exitosa!</h3>
                  <p className="text-sm text-slate-500 font-medium">Orden <span className="font-bold text-slate-800">{paidFolio}</span> ha sido liquidada.</p>
               </div>
            </div>
            <button className="gs-btn-secondary !p-3 rounded-2xl" title="Reimprimir Ticket">
               <Receipt size={20} />
            </button>
          </div>
        )}

        {/* Tabs for Pending / Paid */}
        <div className="flex gap-4 border-b border-slate-200 pb-1">
           <button 
             onClick={() => { setActiveTab("pending"); setSelectedOrder(null); }}
             className={clsx(
               "pb-4 px-2 text-sm font-black uppercase tracking-[0.15em] transition-all relative",
               activeTab === "pending" ? "text-indigo-600 border-b-2 border-indigo-600" : "text-slate-400 hover:text-slate-600"
             )}
           >
             Por Cobrar
           </button>
           <button 
             onClick={() => { setActiveTab("paid"); setSelectedOrder(null); }}
             className={clsx(
               "pb-4 px-2 text-sm font-black uppercase tracking-[0.15em] transition-all relative",
               activeTab === "paid" ? "text-indigo-600 border-b-2 border-indigo-600" : "text-slate-400 hover:text-slate-600"
             )}
           >
             Cobradas Hoy
           </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Left: Orders List */}
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center justify-between px-2">
               <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">Órdenes Listas</h3>
               <span className="bg-indigo-50 text-indigo-600 text-[10px] font-black px-2 py-0.5 rounded-full border border-indigo-100">{orders.length} TOTAL</span>
            </div>
            
            <div className="space-y-3">
              {loading ? (
                Array.from({length: 4}).map((_, i) => (
                  <SkeletonUI key={i} className="h-20 w-full" />
                ))
              ) : orders.length === 0 ? (
                <div className="gs-card py-16 text-center bg-slate-50 border-dashed border-slate-200">
                  <Receipt size={40} className="text-slate-200 mx-auto mb-3" />
                  <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">Sin ventas pendientes</p>
                </div>
              ) : (
                orders.map((order) => (
                  <button
                    key={order.id}
                    onClick={() => setSelectedOrder(order)}
                    className={clsx(
                      "w-full gs-card !p-4 flex items-center justify-between transition-all duration-300 text-left group",
                      selectedOrder?.id === order.id 
                        ? "bg-slate-900 !border-slate-900 shadow-2xl shadow-slate-200 -translate-y-1" 
                        : "bg-white border-slate-100 hover:border-indigo-500/50 hover:bg-indigo-50/10"
                    )}
                  >
                    <div className="flex items-center gap-4">
                      <div className={clsx(
                        "w-12 h-12 rounded-2xl flex items-center justify-center font-black text-lg transition-colors",
                        selectedOrder?.id === order.id ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-900"
                      )}>
                        {order.mesas?.numero || "?"}
                      </div>
                      <div>
                        <p className={clsx("text-[10px] font-black uppercase tracking-widest", selectedOrder?.id === order.id ? "text-slate-400" : "text-indigo-600")}>
                          {order.folio}
                        </p>
                        <p className={clsx("text-sm font-bold", selectedOrder?.id === order.id ? "text-white" : "text-slate-900")}>
                          ${Number(order.total || 0).toFixed(2)}
                        </p>
                      </div>
                    </div>
                    <ArrowRight size={20} className={clsx("transition-transform", selectedOrder?.id === order.id ? "text-indigo-400 translate-x-1" : "text-slate-200")} />
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Right: Payment Panel */}
          <div className="lg:col-span-7 sticky top-24">
            {selectedOrder ? (
              <div className="gs-card bg-white shadow-2xl shadow-slate-300/50 !p-8 gs-slide-up space-y-6">
                
                {/* Panel Header */}
                <div className="flex items-center justify-between border-b border-slate-100 pb-6">
                  <div className="flex items-center gap-4">
                     <div className="w-14 h-14 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600 border border-indigo-100">
                        <Wallet size={28} />
                     </div>
                     <div>
                        <h2 className="text-xl font-black text-slate-900 tracking-tighter">LIQUIDAR CUENTA</h2>
                        <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">Mesa: {selectedOrder.mesas?.numero} · Atiende: {selectedOrder.usuarios?.nombre}</p>
                     </div>
                  </div>
                  <button onClick={() => setSelectedOrder(null)} className="text-slate-300 hover:text-slate-600 transition-colors bg-slate-50 p-2 rounded-xl">✕</button>
                </div>

                {/* Items Detail */}
                <div className="space-y-3">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest border-l-2 border-indigo-500 pl-2">Desglose de comanda</p>
                  <div className="space-y-2 max-h-[200px] overflow-y-auto pr-2 custom-scrollbar">
                    {selectedOrder.detalle_pedido.map((item, i) => (
                      <div key={i} className="flex items-center justify-between group">
                        <div className="flex items-center gap-3">
                          <span className="w-6 h-6 rounded bg-slate-100 text-[10px] font-black flex items-center justify-center text-slate-600">{item.cantidad}</span>
                          <span className="text-xs font-bold text-slate-700 uppercase">{item.productos.nombre}</span>
                        </div>
                         <span className="text-xs font-black text-slate-900">${Number(Number(item.precio || 0) * item.cantidad).toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-slate-50 p-6 rounded-3xl space-y-2">
                   <div className="flex justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
                    <span>Subtotal</span>
                    <span>${Number(calculateSubtotal(selectedOrder)).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
                    <span>IVA (16.0%)</span>
                    <span>${Number(calculateTax(selectedOrder)).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center pt-2 border-t border-slate-200">
                      <span className="text-sm font-black text-slate-900 uppercase">CANTIDAD A COBRAR</span>
                      <span className="text-3xl font-black text-indigo-600 tracking-tighter">${Number(selectedOrder.total || 0).toFixed(2)}</span>
                  </div>
                </div>

                <div className="space-y-4">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Método de pago</p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {PAYMENT_METHODS.map((method) => (
                      <button
                        key={method.id}
                        onClick={() => setPaymentMethodId(method.id)}
                        className={clsx(
                          "flex flex-col items-center gap-2 p-4 rounded-2xl border transition-all duration-300",
                          paymentMethodId === method.id
                            ? "bg-white border-indigo-500 shadow-xl shadow-indigo-100 -translate-y-1"
                            : "bg-slate-50 border-slate-50 text-slate-500 hover:border-slate-200"
                        )}
                      >
                        <div className={clsx("transition-transform", paymentMethodId === method.id ? method.color : "text-slate-400")}>
                           {method.icon}
                        </div>
                        <span className="text-[10px] font-black uppercase tracking-tighter">{method.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Cash Calculation Section */}
                {paymentMethodId === 1 && (
                  <div className="grid grid-cols-2 gap-4 animate-in fade-in slide-in-from-top-2 duration-300">
                    <div className="space-y-2">
                       <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Paga con</p>
                       <div className="relative">
                          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">$</span>
                          <input 
                            type="number" 
                            step="0.01"
                            min="0"
                            value={cashReceived}
                            onChange={(e) => {
                              const val = e.target.value;
                              if (Number(val) < 0) return;
                              setCashReceived(val);
                            }}
                            onWheel={(e) => e.currentTarget.blur()}
                            placeholder="0.00"
                            className="w-full h-14 bg-slate-50 border-2 border-slate-100 rounded-2xl pl-10 pr-4 text-lg font-black text-slate-900 focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500/50 transition-all outline-none"
                          />
                       </div>
                    </div>
                    <div className="space-y-2">
                       <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Cambio</p>
                       <div className={clsx(
                         "h-14 rounded-2xl flex items-center justify-center text-xl font-black transition-all",
                         Number(cashReceived) >= Number(selectedOrder.total) 
                          ? "bg-emerald-50 text-emerald-600 border-2 border-emerald-100" 
                          : "bg-slate-50 text-slate-300 border-2 border-slate-100"
                       )}>
                          ${Math.max(0, Number(cashReceived) - Number(selectedOrder.total)).toFixed(2)}
                       </div>
                    </div>
                  </div>
                )}

                <div className="pt-2">
                  {!activeShift ? (
                    <div className="w-full p-6 bg-rose-50 border-2 border-rose-100 border-dashed rounded-2xl flex flex-col items-center justify-center gap-2 text-rose-600">
                       <AlertCircle size={32} className="animate-bounce" />
                       <div className="text-center">
                          <p className="text-sm font-black uppercase">Funciones Bloqueadas</p>
                          <p className="text-[10px] font-bold uppercase opacity-70">Debes abrir el turno de caja antes de cobrar</p>
                       </div>
                    </div>
                  ) : activeTab === "pending" ? (
                    <Button
                      onClick={handleCharge}
                      isLoading={processing}
                      disabled={paymentMethodId === 1 && (!cashReceived || Number(cashReceived) < Number(selectedOrder.total))}
                      className="w-full h-16 rounded-2xl shadow-2xl shadow-indigo-200 disabled:opacity-50 disabled:shadow-none"
                      leftIcon={<CreditCard size={20} />}
                    >
                      CERRAR CUENTA Y PAGAR
                    </Button>
                  ) : (
                    <div className="w-full p-4 bg-emerald-50 border border-emerald-100 rounded-2xl flex items-center justify-center gap-2 text-emerald-700">
                       <CheckCircle size={20} />
                       <span className="text-sm font-black uppercase">Esta cuenta ya fue liquidada</span>
                    </div>
                  )}
                </div>

              </div>
            ) : (
              <div className="gs-card flex flex-col items-center justify-center py-32 text-center h-full min-h-[500px] border-dashed bg-slate-50/50">
                <div className="w-20 h-20 bg-white rounded-[2.5rem] flex items-center justify-center shadow-xl shadow-slate-200/50 mb-6 gs-slide-up">
                   <DollarSign size={32} className="text-indigo-600" />
                </div>
                <h3 className="text-xl font-black text-slate-900 tracking-tight">Panel de Ingresos</h3>
                <p className="text-slate-500 font-medium text-sm mt-2 max-w-[240px]">Selecciona una mesa a la izquierda para iniciar el proceso de cobro.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modales de Gestión de Caja */}
      {modalType && (
         <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4 gs-fade-in">
            <div className="bg-white rounded-[2.5rem] w-full max-w-md p-8 shadow-2xl gs-slide-up space-y-6">
               <div className="flex items-center gap-4">
                  <div className={clsx("w-14 h-14 rounded-2xl flex items-center justify-center", modalType === "open" ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600")}>
                     <Wallet size={28} />
                  </div>
                  <div>
                     <h3 className="text-xl font-black text-slate-900 uppercase">
                        {modalType === "open" ? "Apertura de Caja" : "Cierre de Turno"}
                     </h3>
                     <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">
                        {modalType === "open" ? "Indica el monto inicial (cambio)" : "Confirma el monto final contado"}
                     </p>
                  </div>
               </div>

               <div className="space-y-4 pt-2">
                  {modalType === "close" && activeShift?.summary && (
                    <div className="bg-slate-50 rounded-3xl p-5 space-y-3 border border-slate-100">
                       <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Resumen del Turno</p>
                       <div className="flex justify-between items-center text-sm font-bold text-slate-600">
                          <span>Fondo Inicial:</span>
                          <span>${Number(activeShift.monto_apertura).toFixed(2)}</span>
                       </div>
                       <div className="h-px bg-slate-200" />
                       <div className="grid grid-cols-2 gap-y-2 text-[11px] font-bold text-slate-500 uppercase">
                          <div className="flex items-center gap-2">
                             <div className="w-2 h-2 rounded-full bg-emerald-400" />
                             Efectivo:
                          </div>
                          <div className="text-right">${Number(activeShift.summary.efectivo).toFixed(2)}</div>
                          
                          <div className="flex items-center gap-2">
                             <div className="w-2 h-2 rounded-full bg-sky-400" />
                             Tarjeta:
                          </div>
                          <div className="text-right">${Number(activeShift.summary.tarjeta).toFixed(2)}</div>

                          <div className="flex items-center gap-2">
                             <div className="w-2 h-2 rounded-full bg-indigo-400" />
                             Transferencia:
                          </div>
                          <div className="text-right">${Number(activeShift.summary.transferencia).toFixed(2)}</div>
                       </div>
                       <div className="h-px bg-slate-200" />
                       <div className="flex justify-between items-center pt-1">
                          <span className="text-xs font-black text-slate-900 uppercase">Total Esperado:</span>
                          <span className="text-xl font-black text-indigo-600">${(Number(activeShift.monto_apertura) + Number(activeShift.summary.totalVentas)).toFixed(2)}</span>
                       </div>
                    </div>
                  )}

                  <div className="relative">
                     <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">
                        {modalType === "open" ? "Monto de Apertura" : "Monto Real en Caja"}
                     </p>
                     <span className="absolute left-6 top-[55px] -translate-y-1/2 text-slate-400 font-black text-xl">$</span>
                      <input 
                        type="number" 
                        min="0"
                        value={monto}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (Number(val) < 0) return;
                          setMonto(val);
                        }}
                        onWheel={(e) => e.currentTarget.blur()}
                        placeholder="0.00"
                        className="w-full h-20 bg-slate-50 border-none rounded-3xl pl-12 pr-6 text-3xl font-black text-slate-900 focus:ring-4 focus:ring-indigo-500/10 transition-all outline-none"
                        autoFocus
                      />
                  </div>
               </div>

               <div className="flex gap-4 pt-2">
                  <Button onClick={() => setModalType(null)} variant="secondary" className="flex-1 h-14">Cancelar</Button>
                  <Button 
                     onClick={handleShiftAction}
                     isLoading={processing}
                     disabled={!monto}
                     variant={modalType === "open" ? "success" : "danger"}
                     className="flex-[2] h-14"
                  >
                     {modalType === "open" ? "Abrir Terminal" : "Cerrar Turno"}
                  </Button>
               </div>
            </div>
         </div>
      )}
    </>
  );
}
