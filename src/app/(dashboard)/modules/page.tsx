
"use client";

import { useState, useEffect } from "react";
import { Shield, ChevronRight, Save, Layout, Package, ShoppingCart, Users, Settings, Database, Eye } from "lucide-react";
import { toast } from "sonner";

interface Role {
  id: number;
  nombre: string;
  descripcion: string;
}

interface Module {
  id: number;
  nombre: string;
  descripcion: string;
}

interface Permission {
  modulo_id: number;
  puede_ver: boolean;
}

export default function ModulesPage() {
  const [roles, setRoles] = useState<Role[]>([]);
  const [modules, setModules] = useState<Module[]>([]);
  const [selectedRoleId, setSelectedRoleId] = useState<number | null>(null);
  const [currentPermissions, setCurrentPermissions] = useState<Record<number, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [rolesRes, modulesRes] = await Promise.all([
          fetch("/api/roles"),
          fetch("/api/modules")
        ]);
        const rolesData = await rolesRes.json();
        const modulesData = await modulesRes.json();

        if (rolesData.success) setRoles(rolesData.data);
        if (modulesData.success) setModules(modulesData.data);
        
        if (rolesData.data?.length > 0) {
          setSelectedRoleId(rolesData.data[0].id);
        }
      } catch (err) {
        console.error("Error fetching initial data:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  useEffect(() => {
    if (selectedRoleId) {
      const fetchPermissions = async () => {
        try {
          const res = await fetch(`/api/roles/${selectedRoleId}/modules`);
          const data = await res.json();
          if (data.success) {
            const mapped: Record<number, boolean> = {};
            data.data.forEach((p: any) => {
              mapped[p.modulo_id] = p.puede_ver;
            });
            setCurrentPermissions(mapped);
          }
        } catch (err) {
          console.error("Error fetching permissions:", err);
        }
      };
      fetchPermissions();
    }
  }, [selectedRoleId]);

  const handleToggle = (moduleId: number) => {
    setCurrentPermissions(prev => ({
      ...prev,
      [moduleId]: !prev[moduleId]
    }));
  };

  const handleSave = async () => {
    if (!selectedRoleId) return;
    setSaving(true);
    try {
      const payload = modules.map(m => ({
        modulo_id: m.id,
        allowed: !!currentPermissions[m.id]
      }));

      const res = await fetch(`/api/roles/${selectedRoleId}/modules`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ modules: payload })
      });

      if (res.ok) {
        toast.success("Permisos actualizados para todos los usuarios de este rol");
      } else {
        toast.error("Error al guardar cambios");
      }
    } catch (err) {
      toast.error("Fallo en la conexión");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="p-8 animate-pulse text-slate-400">Cargando configuración de permisos...</div>;

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">Módulos y Permisos</h2>
          <p className="text-slate-500 mt-1">Define el acceso global a las funcionalidades según el rol del usuario.</p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white px-8 py-3 rounded-2xl font-bold shadow-lg shadow-indigo-100 transition-all duration-300 hover:scale-[1.02] active:scale-[0.98]"
        >
          {saving ? 'Guardando...' : (
            <>
              <Save size={20} />
              Guardar Cambios
            </>
          )}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Roles Sidebar */}
        <div className="lg:col-span-4 space-y-3">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-[0.2em] mb-4 px-2">Seleccionar Rol</h3>
          {roles.map((role) => (
            <button
              key={role.id}
              onClick={() => setSelectedRoleId(role.id)}
              className={`w-full flex items-center justify-between p-4 rounded-2xl border transition-all duration-300 group ${
                selectedRoleId === role.id 
                ? 'bg-indigo-600 border-indigo-600 text-white shadow-lg shadow-indigo-100' 
                : 'bg-white border-slate-100 text-slate-900 hover:border-indigo-200'
              }`}
            >
              <div className="text-left">
                <div className="font-bold">{role.nombre}</div>
                <div className={`text-[10px] ${selectedRoleId === role.id ? 'text-indigo-100' : 'text-slate-400'}`}>ID: #{role.id}</div>
              </div>
              <ChevronRight size={18} className={`transition-transform duration-300 ${selectedRoleId === role.id ? 'translate-x-1' : 'group-hover:translate-x-1'}`} />
            </button>
          ))}
        </div>

        {/* Permissions Grid */}
        <div className="lg:col-span-8 bg-white border border-slate-100 rounded-[2.5rem] p-8 shadow-sm">
          <div className="flex items-center gap-3 mb-8">
            <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl">
              <Shield size={24} />
            </div>
            <div>
              <h4 className="text-xl font-bold text-slate-900">Accesos para {roles.find(r => r.id === selectedRoleId)?.nombre}</h4>
              <p className="text-sm text-slate-400">Marca los módulos que este rol tiene permitido ver.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {modules.map((mod) => (
              <div 
                key={mod.id} 
                className={`flex items-center justify-between p-5 rounded-3xl border transition-all duration-300 cursor-pointer group ${
                  currentPermissions[mod.id] 
                  ? 'bg-indigo-50/50 border-indigo-100' 
                  : 'bg-white border-slate-50 hover:border-slate-100'
                }`}
                onClick={() => handleToggle(mod.id)}
              >
                <div className="flex items-center gap-4">
                  <div className={`p-2 rounded-xl transition-colors ${currentPermissions[mod.id] ? 'bg-indigo-600 text-white' : 'bg-slate-50 text-slate-400 group-hover:bg-slate-100'}`}>
                    <Eye size={18} />
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 text-sm">{mod.nombre}</div>
                    <div className="text-[10px] text-slate-400 leading-tight mt-0.5">{mod.descripcion}</div>
                  </div>
                </div>
                
                <div className={`w-12 h-6 rounded-full relative transition-colors duration-300 ${currentPermissions[mod.id] ? 'bg-indigo-600' : 'bg-slate-200'}`}>
                  <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all duration-300 ${currentPermissions[mod.id] ? 'left-7' : 'left-1'}`} />
                </div>
              </div>
            ))}
          </div>
          
          <div className="mt-10 p-6 bg-slate-50 rounded-3xl border border-slate-100">
            <p className="text-xs text-slate-500 leading-relaxed italic">
              * Los cambios realizados aquí se aplicarán a todos los empleados con este rol de forma inmediata. Algunos módulos críticos (como EMPRESAS) solo deberían estar disponibles para el Súper Administrador.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
