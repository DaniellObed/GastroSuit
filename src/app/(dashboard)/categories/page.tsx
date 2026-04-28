"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import Topbar from "@/components/layout/Topbar";
import { AppRole } from "@/domain/enums";
import { Plus, Tag, Edit2, Trash2, Search, Layers, Box } from "lucide-react";
import { toast } from "sonner";
import clsx from "clsx";

interface Category {
  id: number;
  nombre: string;
  descripcion: string;
  _count?: {
    productos: number;
  };
}

export default function CategoriesPage() {
  const { data: session } = useSession();
  const userRoles = (session?.user as any)?.roles || [];
  
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [searchTerm, setSearchTerm] = useState("");

  const [formData, setFormData] = useState({
    nombre: "",
    descripcion: "",
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/categories");
      const data = await res.json();
      if (data.success) {
        setCategories(data.data);
      } else {
        toast.error(data.message || "Error al cargar categorías");
      }
    } catch (err) {
      console.error("Error fetching categories:", err);
      toast.error("Fallo de conexión al servidor");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const method = editingCategory ? "PATCH" : "POST";
    const url = editingCategory ? `/api/categories/${editingCategory.id}` : "/api/categories";

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const data = await res.json();

      if (data.success) {
        setIsModalOpen(false);
        setEditingCategory(null);
        setFormData({ nombre: "", descripcion: "" });
        fetchData();
        toast.success(editingCategory ? "Categoría actualizada" : "Categoría creada con éxito");
      } else {
        toast.error(data.message || "Error al procesar la solicitud");
      }
    } catch (err) {
      toast.error("Error de comunicación con la API");
    }
  };

  const handleEdit = (category: Category) => {
    setEditingCategory(category);
    setFormData({
      nombre: category.nombre,
      descripcion: category.descripcion || "",
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("¿Seguro que deseas eliminar esta categoría? Los productos asociados podrían quedar sin categoría.")) return;
    
    try {
      const res = await fetch(`/api/categories/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        fetchData();
        toast.success("Categoría eliminada correctamente");
      } else {
        toast.error(data.message || "No se pudo eliminar");
      }
    } catch (err) {
      toast.error("Error al intentar eliminar");
    }
  };

  const filteredCategories = categories.filter(c => 
    c.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.descripcion?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <>
      <Topbar title="Gestión de Categorías" roles={userRoles} />
      
      <div className="flex-1 p-8 max-w-7xl mx-auto w-full space-y-8 gs-fade-in">
        
        {/* Header and Stats */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-1">
             <div className="flex items-center gap-2 text-indigo-600">
               <Layers size={18} />
               <span className="text-[10px] font-black uppercase tracking-widest">Organización del Menú</span>
             </div>
             <h2 className="text-3xl font-black text-slate-900 tracking-tight">Categorías de Productos</h2>
             <p className="text-slate-500 font-medium text-sm">Administra las secciones de tu menú digital.</p>
          </div>
          
          <button
            onClick={() => {
              setEditingCategory(null);
              setFormData({ nombre: "", descripcion: "" });
              setIsModalOpen(true);
            }}
            className="gs-btn-primary gap-3 px-8 h-14 rounded-2xl shadow-xl shadow-indigo-100 transition-all hover:-translate-y-1"
          >
            <Plus size={20} />
            <span className="font-bold tracking-tight">NUEVA CATEGORÍA</span>
          </button>
        </div>

        {/* Search Bar */}
        <div className="relative group">
          <Search size={20} className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
          <input 
            type="text" 
            placeholder="Buscar por nombre o descripción..."
            className="gs-input !pl-14 !py-4 text-lg bg-white shadow-sm border-slate-100"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        {/* Categories Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-44 bg-slate-50 animate-pulse rounded-[2rem] border border-slate-100" />
            ))}
          </div>
        ) : filteredCategories.length === 0 ? (
          <div className="gs-card py-24 text-center bg-slate-50 border-dashed border-slate-200">
             <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center mx-auto mb-6 shadow-sm">
               <Tag size={32} className="text-slate-200" />
             </div>
             <h3 className="text-lg font-black text-slate-400 uppercase tracking-widest">No hay categorías que coincidan</h3>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredCategories.map((category) => (
              <div 
                key={category.id} 
                className="gs-card group !p-6 hover:shadow-2xl hover:shadow-indigo-500/10 hover:-translate-y-1 transition-all duration-500 bg-white border-slate-100"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 bg-slate-50 text-slate-400 rounded-2xl flex items-center justify-center group-hover:bg-indigo-600 group-hover:text-white transition-all duration-500">
                    <Layers size={24} />
                  </div>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-all">
                     <button 
                       onClick={() => handleEdit(category)}
                       className="p-2 hover:bg-indigo-50 rounded-xl text-slate-400 hover:text-indigo-600 transition-colors"
                       title="Editar"
                     >
                       <Edit2 size={16} />
                     </button>
                     <button 
                       onClick={() => handleDelete(category.id)}
                       className="p-2 hover:bg-rose-50 rounded-xl text-slate-400 hover:text-rose-600 transition-colors"
                       title="Eliminar"
                     >
                       <Trash2 size={16} />
                     </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <h3 className="text-xl font-black text-slate-900 truncate">{category.nombre}</h3>
                  <p className="text-sm text-slate-500 font-medium line-clamp-2 h-10">
                    {category.descripcion || "Sin descripción adicional."}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-50 flex items-center justify-between">
                   <div className="flex items-center gap-2">
                     <Box size={14} className="text-indigo-500" />
                     <span className="text-[10px] font-black text-indigo-600 uppercase tracking-widest">
                       {category._count?.productos || 0} Productos
                     </span>
                   </div>
                   <div className="text-[10px] font-bold text-slate-300 uppercase tracking-tighter">ID: #{category.id}</div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Modal */}
        {isModalOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <div 
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-md animate-in fade-in duration-300" 
              onClick={() => setIsModalOpen(false)} 
            />
            <div className="relative w-full max-w-lg bg-white rounded-[2.5rem] shadow-2xl p-10 animate-in zoom-in-95 duration-300">
              <div className="flex flex-col items-center text-center mb-8">
                <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mb-4">
                   <Tag size={32} />
                </div>
                <h3 className="text-2xl font-black text-slate-900 tracking-tight">
                  {editingCategory ? "EDITAR CATEGORÍA" : "NUEVA CATEGORÍA"}
                </h3>
                <p className="text-sm text-slate-500 font-medium">Define el nombre y descripción para tu menú.</p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Nombre de la Categoría</label>
                  <input 
                    required 
                    className="gs-input !px-6 !py-4 bg-slate-50 border-transparent focus:bg-white focus:border-indigo-500" 
                    placeholder="Ej: Hamburguesas, Bebidas, Postres..." 
                    value={formData.nombre} 
                    onChange={e => setFormData({ ...formData, nombre: e.target.value })} 
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Descripción (Opcional)</label>
                  <textarea 
                    rows={3}
                    className="gs-input !px-6 !py-4 bg-slate-50 border-transparent focus:bg-white focus:border-indigo-500 resize-none" 
                    placeholder="Breve descripción del contenido..." 
                    value={formData.descripcion} 
                    onChange={e => setFormData({ ...formData, descripcion: e.target.value })} 
                  />
                </div>

                <div className="flex gap-4 pt-4">
                  <button 
                    type="button" 
                    onClick={() => setIsModalOpen(false)} 
                    className="flex-1 h-14 bg-slate-50 hover:bg-slate-100 text-slate-500 font-black rounded-2xl transition-all uppercase tracking-widest text-xs"
                  >
                    Descartar
                  </button>
                  <button 
                    type="submit" 
                    className="flex-1 h-14 bg-indigo-600 hover:bg-indigo-700 text-white font-black rounded-2xl shadow-xl shadow-indigo-100 transition-all uppercase tracking-widest text-xs"
                  >
                    {editingCategory ? "GUARDAR CAMBIOS" : "CREAR CATEGORÍA"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
