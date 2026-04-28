"use client";

import { useState, useEffect } from "react";
import Topbar from "@/components/layout/Topbar";
import { AppRole } from "@/domain/enums";
import { Calendar, Clock, Users, User, Phone, CheckCircle, XCircle, Search, Loader2 } from "lucide-react";
import { format, isToday, isTomorrow, isPast, isFuture, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import clsx from "clsx";
import { toast } from "sonner";
import Button from "@/components/ui/Button";

const USER_ROLES = [AppRole.ADMIN, AppRole.MANAGER, AppRole.WAITER];

export default function ReservationsPage() {
  const [reservations, setReservations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("todas");
  const [searchTerm, setSearchTerm] = useState("");
  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [mesas, setMesas] = useState<any[]>([]);
  const [formData, setFormData] = useState({
    nombre_contacto: "",
    telefono: "",
    fecha_hora: "",
    num_personas: 2 as number | "",
    notas: "",
    mesa_id: "" as string | number
  });

  // Loading states
  const [loadingActionId, setLoadingActionId] = useState<number | null>(null); // ID de la reserva en proceso
  const [creatingReservation, setCreatingReservation] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/reservations");
      const data = await res.json();
      if (data.success) {
        setReservations(data.data.reservations);
      }
    } catch (err) {
      toast.error("Error cargando reservaciones");
    } finally {
      setLoading(false);
    }
  };

  const fetchMesas = async () => {
    try {
      const res = await fetch("/api/tables");
      const data = await res.json();
      if (data.success) {
        setMesas(data.data.tables || data.data || []);
      }
    } catch (e) {}
  };

  useEffect(() => {
    fetchData();
    fetchMesas();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingReservation(true);
    try {
      const dt = new Date(formData.fecha_hora);
      const res = await fetch("/api/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          fecha_hora: dt.toISOString(),
          num_personas: Number(formData.num_personas),
          mesa_id: formData.mesa_id ? Number(formData.mesa_id) : undefined
        })
      });
      const result = await res.json();
      if (res.ok && result.success) {
        toast.success("Reservación creada exitosamente");
        setIsModalOpen(false);
        setFormData({ nombre_contacto: "", telefono: "", fecha_hora: "", num_personas: 2, notas: "", mesa_id: "" });
        fetchData();
        fetchMesas();
      } else {
        const errorMsg = result.errors
          ? Object.values(result.errors).flat().join(", ")
          : result.message || "Esta mesa ya cuenta con una reservación o está ocupada.";
        toast.error(errorMsg);
      }
    } catch (err) {
      toast.error("Error al crear reservación");
    } finally {
      setCreatingReservation(false);
    }
  };

  const updateStatus = async (id: number, nuevoEstado: string) => {
    setLoadingActionId(id);
    try {
      const res = await fetch(`/api/reservations/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ estado: nuevoEstado })
      });
      const result = await res.json();
      if (res.ok) {
        const estadoLabels: Record<string, string> = {
          confirmada: "Reservación confirmada ✅",
          en_curso: "Llegada marcada — Mesa lista para tomar orden 🟢",
          completada: "Reservación finalizada",
          cancelada: "Reservación cancelada",
        };
        toast.success(estadoLabels[nuevoEstado] || `Reservación actualizada`);
        fetchData();
        fetchMesas();
      } else {
        const errorMsg = result.errors
          ? Object.values(result.errors).flat().join(", ")
          : result.message || "Error al actualizar la reservación.";
        toast.error(errorMsg);
      }
    } catch (err) {
      toast.error("Error de conexión al actualizar");
    } finally {
      setLoadingActionId(null);
    }
  };

  const getStatusBadge = (estado: string) => {
    const states: Record<string, string> = {
      "pendiente": "bg-amber-100 text-amber-700 border-amber-200",
      "confirmada": "bg-indigo-100 text-indigo-700 border-indigo-200",
      "en_curso": "bg-emerald-100 text-emerald-700 border-emerald-200",
      "completada": "bg-slate-100 text-slate-600 border-slate-200",
      "cancelada": "bg-rose-100 text-rose-700 border-rose-200",
      "no_show": "bg-slate-800 text-slate-300 border-slate-700"
    };
    return states[estado] || "bg-slate-100 text-slate-700";
  };

  const isFormValid = formData.nombre_contacto.trim() !== "" &&
                      formData.telefono.trim() !== "" &&
                      formData.fecha_hora !== "" &&
                      formData.num_personas !== "" &&
                      Number(formData.num_personas) > 0 &&
                      formData.mesa_id !== "";

  const FILTER_ORDER: Record<string, number> = {
    "pendiente": 1,
    "confirmada": 2,
    "en_curso": 3,
    "completada": 4,
    "cancelada": 5,
    "no_show": 6,
  };

  const filteredReservations = reservations.filter(r => {
    const matchesSearch = r.nombre_contacto.toLowerCase().includes(searchTerm.toLowerCase());
    if (!matchesSearch) return false;

    const rDate = new Date(r.fecha_hora);
    if (filter === "today" && !isToday(rDate)) return false;
    if (filter === "tomorrow" && !isTomorrow(rDate)) return false;
    if (filter === "past" && (!isPast(rDate) || isToday(rDate))) return false;

    if (statusFilter !== "todas" && r.estado !== statusFilter) return false;

    return true;
  }).sort((a, b) => {
    const statusDiff = FILTER_ORDER[a.estado] - FILTER_ORDER[b.estado];
    if (statusDiff !== 0) return statusDiff;
    return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
  });

  return (
    <>
      <Topbar title="Control de Reservaciones" roles={USER_ROLES} />

      <div className="p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500">

        {/* Header and filters */}
        <div className="flex flex-col md:flex-row justify-between items-center gap-6">
          <div>
            <h2 className="text-3xl font-black text-slate-900 tracking-tight">Agenda de Reserva</h2>
            <p className="text-sm font-medium text-slate-500">Administra reservaciones de clientes y asignación</p>
          </div>

          <div className="flex gap-3">
            <div className="relative group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-500 transition-colors" size={18} />
              <input
                type="text"
                placeholder="Buscar nombre..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full md:w-64 pl-12 pr-4 py-3 bg-white border border-slate-200 rounded-2xl focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all shadow-sm"
              />
            </div>

            <button
              onClick={() => {
                setFormData({ nombre_contacto: "", telefono: "", fecha_hora: "", num_personas: 2, notas: "", mesa_id: "" });
                setIsModalOpen(true);
              }}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-6 py-3 rounded-2xl shadow-lg shadow-indigo-200 transition-all active:scale-95"
            >
              Nueva Reserva
            </button>
          </div>
        </div>

        {/* Tab Filters */}
        <div className="flex flex-col md:flex-row justify-between gap-4 border-b border-slate-200 pb-2">
          <div className="flex gap-4 overflow-x-auto pb-2 md:pb-0 hide-scrollbar">
            <button onClick={() => setFilter("all")} className={clsx("whitespace-nowrap pb-3 px-2 text-sm font-bold uppercase tracking-widest transition-all border-b-2", filter === "all" ? "text-indigo-600 border-indigo-600" : "text-slate-400 border-transparent hover:text-slate-600")}>Todos los días</button>
            <button onClick={() => setFilter("today")} className={clsx("whitespace-nowrap pb-3 px-2 text-sm font-bold uppercase tracking-widest transition-all border-b-2", filter === "today" ? "text-indigo-600 border-indigo-600" : "text-slate-400 border-transparent hover:text-slate-600")}>Hoy</button>
            <button onClick={() => setFilter("tomorrow")} className={clsx("whitespace-nowrap pb-3 px-2 text-sm font-bold uppercase tracking-widest transition-all border-b-2", filter === "tomorrow" ? "text-indigo-600 border-indigo-600" : "text-slate-400 border-transparent hover:text-slate-600")}>Mañana</button>
          </div>

          <div className="flex gap-2 overflow-x-auto pb-2 md:pb-0 hide-scrollbar">
            {[
              { id: "todas", label: "Todas" },
              { id: "pendiente", label: "Pendientes" },
              { id: "confirmada", label: "Confirmadas" },
              { id: "en_curso", label: "Llegaron (En curso)" },
              { id: "completada", label: "Completadas" },
              { id: "cancelada", label: "Canceladas" }
            ].map(s => (
              <button
                key={s.id}
                onClick={() => setStatusFilter(s.id)}
                className={clsx(
                  "px-3 py-1.5 rounded-xl text-xs font-bold uppercase tracking-widest transition-all whitespace-nowrap",
                  statusFilter === s.id
                    ? "bg-slate-800 text-white shadow-md shadow-slate-300"
                    : "bg-white text-slate-500 border border-slate-200 hover:bg-slate-50"
                )}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map(i => <div key={i} className="h-24 bg-slate-100 animate-pulse rounded-3xl" />)}
          </div>
        ) : filteredReservations.length === 0 ? (
          <div className="py-24 text-center bg-slate-50 border border-slate-200 border-dashed rounded-[2rem]">
            <Calendar size={48} className="mx-auto text-slate-300 mb-4" />
            <p className="text-slate-500 font-bold uppercase tracking-widest">No hay reservaciones en este filtro</p>
          </div>
        ) : (
          <div className="grid gap-6">
            {filteredReservations.map(res => {
              const dt = new Date(res.fecha_hora);
              const isThisLoading = loadingActionId === res.id;

              return (
                <div key={res.id} className="bg-white border border-slate-100 rounded-[2rem] p-6 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all flex flex-col md:flex-row items-center justify-between gap-6">

                  {/* Info Left */}
                  <div className="flex items-center gap-6 w-full md:w-auto">
                    <div className="bg-slate-50 p-4 rounded-2xl text-center min-w-[100px] border border-slate-200">
                      <p className="text-xs font-black text-slate-400 uppercase">{format(dt, "MMM")}</p>
                      <p className="text-3xl font-black text-indigo-600">{format(dt, "dd")}</p>
                      <p className="text-sm font-bold text-slate-700">{format(dt, "hh:mm a")}</p>
                    </div>
                    <div>
                      <div className="flex items-center gap-3 mb-1">
                        <h3 className="text-xl font-black text-slate-900">{res.nombre_contacto}</h3>
                        <div className="flex items-center">
                          <span className={clsx("text-xs font-black uppercase tracking-widest px-3 py-1 rounded-lg border shadow-sm", getStatusBadge(res.estado))}>
                            {res.estado.replace("_", " ")}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-6 text-sm font-medium text-slate-500">
                        <span className="flex items-center gap-1.5"><Users size={16} className="text-slate-400" /> {res.num_personas} Personas</span>
                        {res.telefono && <span className="flex items-center gap-1.5"><Phone size={16} className="text-slate-400" /> {res.telefono}</span>}
                        {res.mesas && <span className="flex items-center gap-1.5 font-bold text-indigo-600"> Mesa {res.mesas.numero.replace(/^Mesa\s*/i, "")}</span>}
                      </div>
                      {res.notas && <p className="text-xs text-amber-600 bg-amber-50 px-3 py-1.5 rounded-lg mt-3 font-bold border border-amber-100 flex items-center gap-2">💬 Notas: {res.notas}</p>}
                    </div>
                  </div>

                  {/* Actions Right */}
                  <div className="flex gap-2 w-full md:w-auto overflow-x-auto pb-2 md:pb-0">
                    {res.estado === "pendiente" && (
                      <Button
                        onClick={() => updateStatus(res.id, "confirmada")}
                        variant="secondary"
                        className="border-indigo-200 text-indigo-600 hover:bg-indigo-50"
                        disabled={isThisLoading}
                        leftIcon={isThisLoading ? <Loader2 size={16} className="animate-spin" /> : undefined}
                      >
                        {isThisLoading ? "Procesando..." : "Confirmar"}
                      </Button>
                    )}
                    {res.estado === "confirmada" && (
                      <Button
                        onClick={() => updateStatus(res.id, "en_curso")}
                        variant="success"
                        leftIcon={isThisLoading ? <Loader2 size={18} className="animate-spin" /> : <CheckCircle size={18} />}
                        disabled={isThisLoading}
                      >
                        {isThisLoading ? "Marcando..." : "Marcar Llegada"}
                      </Button>
                    )}
                    {res.estado === "en_curso" && (
                      <Button
                        onClick={() => updateStatus(res.id, "completada")}
                        variant="secondary"
                        className="bg-slate-800 text-white hover:bg-slate-900 shadow-md"
                        disabled={isThisLoading}
                        leftIcon={isThisLoading ? <Loader2 size={16} className="animate-spin" /> : undefined}
                      >
                        {isThisLoading ? "Cerrando..." : "Finalizar Reserva"}
                      </Button>
                    )}
                    {["pendiente", "confirmada"].includes(res.estado) && (
                      <Button
                        onClick={() => updateStatus(res.id, "cancelada")}
                        variant="danger"
                        leftIcon={isThisLoading ? <Loader2 size={18} className="animate-spin" /> : <XCircle size={18} />}
                        disabled={isThisLoading}
                      >
                        {isThisLoading ? "Cancelando..." : "Cancelar"}
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal Creación */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300" onClick={() => !creatingReservation && setIsModalOpen(false)} />
          <div className="relative w-full max-w-lg bg-white rounded-[2.5rem] shadow-2xl p-10 animate-in zoom-in-95 duration-300">
            <div className="flex items-center gap-4 mb-8">
              <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600">
                <Calendar />
              </div>
              <div>
                <h3 className="text-2xl font-black text-slate-900 tracking-tight">Nueva Reserva</h3>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Ingresa los datos del cliente</p>
              </div>
            </div>

            <form onSubmit={handleCreate} className="space-y-5">
              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase text-slate-500 tracking-widest pl-1">A nombre de</label>
                <input required value={formData.nombre_contacto} onChange={e => setFormData({ ...formData, nombre_contacto: e.target.value })} className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl font-bold focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none" placeholder="Ej. Juan Pérez" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-500 tracking-widest pl-1">Teléfono</label>
                  <input value={formData.telefono} onChange={e => setFormData({ ...formData, telefono: e.target.value })} className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl font-bold focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none" placeholder="10 dígitos" />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-500 tracking-widest pl-1">Personas</label>
                  <input type="number" min="1" required value={formData.num_personas}
                    onChange={e => {
                      const val = e.target.value;
                      setFormData({ ...formData, num_personas: val === "" ? "" : Math.max(1, parseInt(val, 10) || 1) });
                    }}
                    className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl font-bold focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-500 tracking-widest pl-1">Fecha y Hora</label>
                  <input type="datetime-local" required value={formData.fecha_hora} onChange={e => setFormData({ ...formData, fecha_hora: e.target.value })} className="w-full bg-slate-50 border border-slate-200 px-3 py-4 rounded-2xl font-bold focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none" />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-500 tracking-widest pl-1 flex justify-between">
                    <span>Asignar Mesa (Obligatorio)</span>
                    {!formData.fecha_hora && <span className="text-rose-400">Selecciona fecha primero</span>}
                  </label>
                  <select
                    value={formData.mesa_id}
                    onChange={e => setFormData({ ...formData, mesa_id: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl font-bold focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none"
                    disabled={!formData.fecha_hora}
                  >
                    <option value="" disabled>Seleccione una mesa...</option>
                    {mesas.map(m => {
                      const selectedDateStr = formData.fecha_hora ? new Date(formData.fecha_hora).toDateString() : null;
                      const isSameDayReservation = selectedDateStr === new Date().toDateString();

                      if (m.estado === "mantenimiento" || m.estado === "bloqueada") return null;
                      if (isSameDayReservation && m.estado === "ocupada") return null;

                      const reservaEseDia = selectedDateStr ? (m.reservaciones || []).find((r: any) => new Date(r.fecha_hora).toDateString() === selectedDateStr && ["pendiente", "confirmada", "en_curso"].includes(r.estado)) : null;

                      if (!!reservaEseDia) return null;

                      return (
                        <option key={m.id} value={m.id}>
                          Mesa {m.numero.replace(/^Mesa\s*/i, "")} - Capacidad {m.capacidad}
                        </option>
                      );
                    })}
                  </select>
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase text-slate-500 tracking-widest pl-1">Notas u observaciones</label>
                <textarea rows={2} value={formData.notas} onChange={e => setFormData({ ...formData, notas: e.target.value })} className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl font-bold focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none" placeholder="Alergias, celebraciones..." />
              </div>

              <div className="flex gap-4 pt-4">
                <Button type="button" onClick={() => setIsModalOpen(false)} variant="secondary" className="flex-1 h-14" disabled={creatingReservation}>
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  className="flex-1 h-14"
                  disabled={!isFormValid || creatingReservation}
                  leftIcon={creatingReservation ? <Loader2 size={18} className="animate-spin" /> : undefined}
                >
                  {creatingReservation ? "Agendando..." : "Agendar Reserva"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
