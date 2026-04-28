
"use client";

import { useState, useEffect } from "react";
import { Plus, LayoutGrid, Layers, Trash2, Edit2, MapPin, Hash, CheckCircle2, Clock, ChevronDown, Users, AlertTriangle, Loader2, X } from "lucide-react";
import Topbar from "@/components/layout/Topbar";
import { AppRole } from "@/domain/enums";
import { useSession } from "next-auth/react";

interface Table {
  id: number;
  numero: string;
  piso: string;
  tipo: string;
  capacidad: number;
  sucursal_id: number;
  is_active: boolean;
  estado: string;
  pedidos?: any[];
  reservaciones?: any[];
}

interface Branch {
  id: number;
  nombre: string;
}

export default function TablesPage() {
  const { data: session } = useSession();
  const [tables, setTables] = useState<Table[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [selectedBranchId, setSelectedBranchId] = useState<number | null>(null);
  const [selectedFloor, setSelectedFloor] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // States for Edit and Delete Custom Modals
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [tableToEdit, setTableToEdit] = useState<Table | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [tableToDelete, setTableToDelete] = useState<Table | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  
  // Data for New Table
  const [newTable, setNewTable] = useState({
    numero: "",
    piso: "1",
    tipo: "Mesa Estándar",
    capacidad: 4,
    sucursal_id: 0
  });

  const roles = (session?.user as any)?.roles || [];

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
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

      const branchId = ctxData.sucursal_id || (branchData.data.length > 0 ? branchData.data[0].id : null);
      setSelectedBranchId(branchId);
      
      if (branchId) {
        fetchTables(branchId);
        setNewTable(prev => ({ ...prev, sucursal_id: branchId }));
      } else {
        setLoading(false);
      }
    } catch (err) {
      console.error("[TablesPage] Error fetching initial data:", err);
      setLoading(false);
    }
  };

  const fetchTables = async (branchId: number) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/tables?sucursal_id=${branchId}`);
      const data = await res.json();
      if (data.success) {
        setTables(data.data);
      }
    } catch (err) {
      console.error("[TablesPage] Error fetching tables:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddTable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBranchId) {
      alert("Por favor selecciona una sucursal primero.");
      return;
    }

    try {
      const res = await fetch("/api/tables", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...newTable, sucursal_id: selectedBranchId })
      });
      const data = await res.json();
      if (data.success) {
        setIsModalOpen(false);
        setNewTable({ ...newTable, numero: "" });
        fetchTables(selectedBranchId);
      } else {
        alert(data.message || "Error al agregar mesa");
      }
    } catch (err) {
      console.error("[TablesPage] Error adding table:", err);
    }
  };

  const handleDeleteTable = async () => {
    if (!tableToDelete) return;
    
    setActionLoading(true);
    try {
      const res = await fetch(`/api/tables/${tableToDelete.id}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        setIsDeleteModalOpen(false);
        setTableToDelete(null);
        if (selectedBranchId) fetchTables(selectedBranchId);
      } else {
        alert(data.message || "Error al eliminar mesa");
      }
    } catch (err) {
      console.error("[TablesPage] Error deleting table:", err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateTable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tableToEdit) return;

    setActionLoading(true);
    try {
      const res = await fetch(`/api/tables/${tableToEdit.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          numero: tableToEdit.numero,
          piso: tableToEdit.piso,
          tipo: tableToEdit.tipo,
          capacidad: tableToEdit.capacidad,
          is_active: tableToEdit.is_active
        })
      });
      const data = await res.json();
      if (data.success) {
        setIsEditModalOpen(false);
        setTableToEdit(null);
        if (selectedBranchId) fetchTables(selectedBranchId);
      } else {
        alert(data.message || "Error al actualizar mesa");
      }
    } catch (err) {
      console.error("[TablesPage] Error updating table:", err);
    } finally {
      setActionLoading(false);
    }
  };

  const floors = Array.from(new Set(tables.map(t => t.piso))).sort((a, b) => a - b);
  const filteredTables = selectedFloor 
    ? tables.filter(t => t.piso === selectedFloor)
    : tables;

  const currentBranchName = branches.find(b => b.id === selectedBranchId)?.nombre || "Selecciona una sucursal";

  return (
    <div className="min-h-screen bg-[#fafbfc]">
      <Topbar title="Gestión de Mesas" roles={roles} />
      
      <main className="p-6 max-w-7xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-indigo-50 border border-indigo-100 rounded-full text-indigo-600 font-bold text-xs uppercase tracking-widest leading-none">
              <MapPin size={12} />
              <span>{currentBranchName}</span>
            </div>
            <h2 className="text-4xl font-black text-slate-900 tracking-tight leading-none">Configuración de Salón</h2>
            <p className="text-slate-500 font-medium max-w-lg">
              Organiza tu espacio de trabajo definiendo mesas, barras y zonas VIP distribuidas por niveles para un servicio más eficiente.
            </p>
          </div>

          <button
            onClick={() => setIsModalOpen(true)}
            disabled={!selectedBranchId}
            className="group flex items-center gap-3 px-6 py-4 bg-indigo-600 text-white rounded-[2rem] font-black shadow-2xl shadow-indigo-200 hover:bg-indigo-700 hover:shadow-indigo-300 transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center group-hover:rotate-90 transition-transform">
              <Plus size={20} />
            </div>
            Agregar Mesa
          </button>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { label: "Total Mesas", value: tables.length, icon: Hash, color: "indigo" },
            { label: "Pisos / Zonas", value: floors.length || (tables.length > 0 ? 1 : 0), icon: Layers, color: "emerald" },
            { label: "Capacidad Est.", value: tables.reduce((acc, t) => acc + t.capacidad, 0), icon: Users, color: "amber" },
          ].map((stat, idx) => (
            <div key={idx} className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm hover:shadow-md transition-shadow flex items-center gap-6 group">
              <div className={`w-16 h-16 bg-${stat.color}-50 text-${stat.color}-600 rounded-[1.5rem] flex items-center justify-center group-hover:scale-110 transition-transform`}>
                <stat.icon size={32} />
              </div>
              <div className="space-y-1">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">{stat.label}</p>
                <p className="text-3xl font-black text-slate-900 leading-none">{stat.value}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Filters & Content Section */}
        <div className="space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSelectedFloor(null)}
                className={`px-6 py-3 rounded-2xl text-xs font-black uppercase tracking-widest transition-all ${
                  selectedFloor === null 
                  ? 'bg-slate-900 text-white shadow-xl shadow-slate-200' 
                  : 'bg-white text-slate-500 hover:bg-slate-50 border border-slate-100'
                }`}
              >
                Todos
              </button>
              {floors.map(floor => (
                <button
                  key={floor}
                  onClick={() => setSelectedFloor(floor)}
                  className={`px-6 py-3 rounded-2xl text-xs font-black uppercase tracking-widest transition-all ${
                    selectedFloor === floor 
                    ? 'bg-indigo-600 text-white shadow-xl shadow-indigo-100' 
                    : 'bg-white text-slate-500 hover:bg-slate-50 border border-slate-100'
                  }`}
                >
                  Piso {floor}
                </button>
              ))}
            </div>
            <div className="text-xs font-bold text-slate-400">
               Mostrando {filteredTables.length} elementos
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {[1,2,3,4,5,6,7,8].map(i => (
                <div key={i} className="aspect-video bg-white/50 backdrop-blur border border-slate-100 rounded-[2.5rem] p-6 space-y-4">
                  <div className="w-12 h-12 bg-slate-100 rounded-2xl animate-pulse" />
                  <div className="h-6 w-1/2 bg-slate-100 rounded-lg animate-pulse" />
                  <div className="h-4 w-3/4 bg-slate-100 rounded-lg animate-pulse" />
                </div>
              ))}
            </div>
          ) : tables.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 px-6 bg-white border border-dashed border-slate-200 rounded-[3rem] text-center space-y-4">
              <div className="w-24 h-24 bg-slate-50 text-slate-300 rounded-full flex items-center justify-center">
                <LayoutGrid size={48} />
              </div>
              <div className="space-y-1">
                <h3 className="text-xl font-black text-slate-800 tracking-tight">No hay mesas registradas</h3>
                <p className="text-slate-500 text-sm max-w-xs mx-auto">Comienza agregando tu primera mesa para organizar el salón de esta sucursal.</p>
              </div>
              <button 
                onClick={() => setIsModalOpen(true)}
                className="px-6 py-3 bg-slate-900 text-white rounded-2xl font-bold text-sm"
              >
                Configurar Salón
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {filteredTables.map((table) => {
                const isOccupied = table.estado === "ocupada";
                const isReservedArrived = table.estado === "reservada";
                const isReservedToday = table.reservaciones && table.reservaciones.some((r: any) => new Date(r.fecha_hora).toDateString() === new Date().toDateString());
                
                let statusColor = "emerald";
                let statusText = "Libre";
                if (table.estado === "mantenimiento" || table.estado === "bloqueada") { statusColor = "slate"; statusText = "No Disponible"; }
                else if (isOccupied) { statusColor = "rose"; statusText = "Ocupada"; }
                else if (isReservedArrived) { statusColor = "blue"; statusText = "En Servicio (Reserva)"; }
                else if (isReservedToday) { statusColor = "amber"; statusText = "Reservada"; }

                const imageMap: Record<string, string> = {
                  "Barra": "/images/tables/table_barra.png",
                  "VIP": "/images/tables/table_vip.png",
                  "Terraza": "/images/tables/table_terraza.png",
                  "Mesa Estándar": "/images/tables/table_estandar.png"
                };
                const bgImage = imageMap[table.tipo] || imageMap["Mesa Estándar"];

                return (
                  <div 
                    key={table.id}
                    className={`group relative overflow-hidden bg-white border-2 rounded-[2.5rem] flex flex-col hover:shadow-2xl transition-all duration-500 animate-in fade-in zoom-in-95 ${
                      isOccupied ? 'border-rose-100 hover:shadow-rose-100' : isReservedArrived ? 'border-blue-100 hover:shadow-blue-100' : isReservedToday ? 'border-amber-100 hover:shadow-amber-100' : 'border-emerald-100 hover:shadow-emerald-100'
                    }`}
                  >
                    <div className="absolute inset-0 bg-cover bg-center opacity-10" style={{ backgroundImage: `url('${bgImage}')` }} />
                    <div className="relative p-6 flex flex-col justify-between h-full bg-gradient-to-t from-white via-white/95 to-white/80 z-10">
                      
                      <div className="flex justify-between items-start mb-6">
                        <div className={`px-3 py-1.5 rounded-full flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest ${
                          statusColor === 'rose' ? 'bg-rose-100 text-rose-700' : statusColor === 'amber' ? 'bg-amber-100 text-amber-700' : statusColor === 'blue' ? 'bg-blue-100 text-blue-700' : 'bg-emerald-100 text-emerald-700'
                        }`}>
                          <div className={`w-2 h-2 rounded-full bg-${statusColor}-500 ${statusColor === 'emerald' && 'animate-pulse'}`} />
                          {statusText}
                        </div>
                        <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button onClick={() => { setTableToEdit(table); setIsEditModalOpen(true); }} className="w-8 h-8 flex items-center justify-center bg-white text-indigo-600 rounded-full shadow-lg border border-slate-100 hover:bg-indigo-600 hover:text-white transition-all"><Edit2 size={14} /></button>
                          <button onClick={() => { setTableToDelete(table); setIsDeleteModalOpen(true); }} className="w-8 h-8 flex items-center justify-center bg-white text-rose-500 rounded-full shadow-lg border border-slate-100 hover:bg-rose-500 hover:text-white transition-all"><Trash2 size={14} /></button>
                        </div>
                      </div>

                      <div className="space-y-1 mb-6">
                        <h3 className="text-4xl font-black text-slate-900 tracking-tighter">{table.numero.replace(/^Mesa\s*/i, "")}</h3>
                        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">{table.tipo}</p>
                      </div>

                      <div className="flex items-center justify-between mt-auto">
                        <div className="flex items-center gap-1.5 px-3 py-2 bg-slate-50 rounded-xl">
                          <Layers size={14} className="text-slate-400" />
                          <span className="text-[10px] font-black text-slate-600">NIVEL {table.piso}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-slate-400">
                          <Users size={14} />
                          <span className="text-xs font-black">x{table.capacidad}</span>
                        </div>
                      </div>
                      
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>

      {/* Modal Premium for New Table */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-md" onClick={() => setIsModalOpen(false)} />
          <div className="relative bg-white w-full max-w-md rounded-[3rem] shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 slide-in-from-bottom-8 duration-300">
            <div className="p-10 space-y-8">
              <div className="space-y-2">
                <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-[1.5rem] flex items-center justify-center mb-6">
                  <Plus size={32} />
                </div>
                <h3 className="text-3xl font-black text-slate-900 tracking-tight leading-none">Nueva Mesa</h3>
                <p className="text-slate-500 font-medium text-sm">Asigna un número y un piso para agilizar la toma de comandas.</p>
              </div>

              <form onSubmit={handleAddTable} className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Identificador</label>
                    <input 
                      type="text" 
                      required
                      placeholder="Ej: 01"
                      className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-[1.2rem] focus:ring-2 focus:ring-indigo-600 focus:bg-white transition-all outline-none text-lg font-black"
                      value={newTable.numero}
                      onChange={(e) => setNewTable({ ...newTable, numero: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Nivel / Piso</label>
                    <input 
                      type="text" 
                      required
                      placeholder="Ej: 1"
                      className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-[1.2rem] focus:ring-2 focus:ring-indigo-600 focus:bg-white transition-all outline-none text-lg font-black"
                      value={newTable.piso}
                      onChange={(e) => setNewTable({ ...newTable, piso: e.target.value })}
                    />
                  </div>
                </div>

                <div className="space-y-2 text-indigo-900">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Categoría / Tipo</label>
                  <div className="grid grid-cols-2 gap-2">
                    {["Mesa Estándar", "Barra", "VIP", "Terraza"].map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setNewTable({ ...newTable, tipo: type })}
                        className={`py-3 px-4 rounded-2xl text-[11px] font-black uppercase tracking-tight transition-all border-2 ${
                          newTable.tipo === type 
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-lg shadow-indigo-100' 
                          : 'bg-white text-slate-500 border-slate-100 hover:border-indigo-100'
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between items-center px-4">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Capacidad</label>
                    <span className="text-xl font-black text-indigo-600">{newTable.capacidad} pers.</span>
                  </div>
                  <input 
                    type="range" 
                    min="1" 
                    max="20"
                    className="w-full h-2 bg-slate-100 rounded-full appearance-none cursor-pointer accent-indigo-600"
                    value={newTable.capacidad}
                    onChange={(e) => setNewTable({ ...newTable, capacidad: parseInt(e.target.value) })}
                  />
                </div>

                <div className="pt-6 flex gap-4">
                  <button 
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="flex-1 py-4 text-slate-400 font-black uppercase tracking-widest text-xs hover:text-slate-600 transition-colors"
                  >
                    Cerrar
                  </button>
                  <button 
                    type="submit"
                    className="flex-[2] py-5 bg-slate-900 text-white rounded-[1.5rem] font-black uppercase tracking-[0.2em] text-xs shadow-2xl shadow-slate-200 hover:bg-black transition-all active:scale-95"
                  >
                    Crear Mesa
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Modal for Editing Table */}
      {isEditModalOpen && tableToEdit && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-md" onClick={() => setIsEditModalOpen(false)} />
          <div className="relative bg-white w-full max-w-md rounded-[3rem] shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-300">
            <div className="p-10 space-y-8">
              <div className="space-y-2">
                <div className="w-16 h-16 bg-amber-50 text-amber-600 rounded-[1.5rem] flex items-center justify-center mb-6">
                  <Edit2 size={32} />
                </div>
                <h3 className="text-3xl font-black text-slate-900 tracking-tight leading-none">Editar Mesa</h3>
                <p className="text-slate-500 font-medium text-sm">Modifica los detalles de la mesa {tableToEdit.numero}.</p>
              </div>

              <form onSubmit={handleUpdateTable} className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Identificador</label>
                    <input 
                      type="text" 
                      required
                      className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-[1.2rem] focus:ring-2 focus:ring-amber-500 focus:bg-white transition-all outline-none text-lg font-black"
                      value={tableToEdit.numero}
                      onChange={(e) => setTableToEdit({ ...tableToEdit, numero: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Nivel / Piso</label>
                    <input 
                      type="text" 
                      required
                      className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-[1.2rem] focus:ring-2 focus:ring-amber-500 focus:bg-white transition-all outline-none text-lg font-black"
                      value={tableToEdit.piso}
                      onChange={(e) => setTableToEdit({ ...tableToEdit, piso: e.target.value })}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between items-center px-4">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Capacidad</label>
                    <span className="text-xl font-black text-amber-600">{tableToEdit.capacidad} pers.</span>
                  </div>
                  <input 
                    type="range" 
                    min="1" 
                    max="20"
                    className="w-full h-2 bg-slate-100 rounded-full appearance-none cursor-pointer accent-amber-500"
                    value={tableToEdit.capacidad}
                    onChange={(e) => setTableToEdit({ ...tableToEdit, capacidad: parseInt(e.target.value) })}
                  />
                </div>

                <div className="pt-6 flex gap-4">
                  <button 
                    type="button"
                    onClick={() => setIsEditModalOpen(false)}
                    className="flex-1 py-4 text-slate-400 font-black uppercase tracking-widest text-xs hover:text-slate-600 transition-colors"
                  >
                    Cancelar
                  </button>
                  <button 
                    type="submit"
                    disabled={actionLoading}
                    className="flex-[2] py-5 bg-amber-600 text-white rounded-[1.5rem] font-black uppercase tracking-[0.2em] text-xs shadow-2xl shadow-amber-100 hover:bg-amber-700 transition-all active:scale-95 disabled:opacity-50"
                  >
                    {actionLoading ? <Loader2 className="animate-spin mx-auto" size={18} /> : "Guardar Cambios"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Modal for Custom Delete Confirmation */}
      {isDeleteModalOpen && tableToDelete && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={() => setIsDeleteModalOpen(false)} />
          <div className="relative bg-white w-full max-w-sm rounded-[3rem] shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-300">
            <div className="p-10 text-center space-y-6">
              <div className="w-20 h-20 bg-rose-50 text-rose-500 rounded-full flex items-center justify-center mx-auto mb-4">
                <AlertTriangle size={40} />
              </div>
              <div className="space-y-2">
                <h3 className="text-2xl font-black text-slate-900 tracking-tight">¿Eliminar {tableToDelete.numero}?</h3>
              </div>
              <div className="pt-4 flex flex-col gap-3">
                <button 
                  onClick={handleDeleteTable}
                  disabled={actionLoading}
                  className="w-full py-5 bg-rose-500 text-white rounded-2xl font-black uppercase tracking-widest text-xs shadow-xl shadow-rose-100 hover:bg-rose-600 transition-all active:scale-95 disabled:opacity-50"
                >
                  {actionLoading ? <Loader2 className="animate-spin mx-auto" size={18} /> : "Sí, ELIMINAR MESA"}
                </button>
                <button 
                  onClick={() => setIsDeleteModalOpen(false)}
                  className="w-full py-4 text-slate-400 font-black uppercase tracking-widest text-[10px] hover:text-slate-600 transition-colors"
                >
                  No, mantener mesa
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
