"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import Topbar from "@/components/layout/Topbar";
import { AppRole } from "@/domain/enums";
import { Plus, Package, Edit2, Trash2, Search, Filter, DollarSign, Barcode, X } from "lucide-react";
import { toast } from "sonner";
import clsx from "clsx";

interface IngredientItem {
  producto_id: number;
  nombre: string;
  cantidad: number;
  es_opcional: boolean;
}

interface Product {
  id: number;
  nombre: string;
  codigo: string;
  categoria_id: number;
  categorias: { nombre: string };
  producto_precios: { precio_venta: number }[];
  is_active: boolean;
  recetas?: {
    id: number;
    receta_ingredientes: {
      producto_id: number;
      cantidad: number;
      es_opcional: boolean;
      productos: { nombre: string };
    }[];
  };
}

interface Category {
  id: number;
  nombre: string;
}

export default function ProductsPage() {
  const { data: session } = useSession();
  const userRoles = (session?.user as any)?.roles || [];

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  const [activeTab, setActiveTab] = useState<"general" | "recipe">("general");
  const [ingredientSearch, setIngredientSearch] = useState("");

  const [formData, setFormData] = useState<{
    nombre: string;
    codigo: string;
    categoria_id: string;
    precio_venta: string;
    unidad_medida_id: number;
    recipeIngredients: IngredientItem[];
  }>({
    nombre: "",
    codigo: "",
    categoria_id: "",
    precio_venta: "",
    unidad_medida_id: 1, // Default Pieza
    recipeIngredients: []
  });

  const fetchData = async () => {
    try {
      const [prodRes, catRes] = await Promise.all([
        fetch("/api/products"),
        fetch("/api/categories")
      ]);
      const prodData = await prodRes.json();
      const catData = await catRes.json();

      if (prodData.success) setProducts(prodData.data);
      if (catData.success) setCategories(catData.data);
    } catch (err) {
      console.error("Error fetching data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const openNewModal = () => {
    setEditingProduct(null);
    setFormData({ 
      nombre: "", codigo: "", categoria_id: "", precio_venta: "", unidad_medida_id: 1, recipeIngredients: [] 
    });
    setActiveTab("general");
    setIngredientSearch("");
    setIsModalOpen(true);
  };

  const handleEdit = (product: Product) => {
    setEditingProduct(product);
    
    // Cargar receta si existe
    const mappedIngredients: IngredientItem[] = [];
    if (product.recetas?.receta_ingredientes) {
      product.recetas.receta_ingredientes.forEach(ri => {
        mappedIngredients.push({
          producto_id: ri.producto_id,
          nombre: ri.productos.nombre,
          cantidad: Number(ri.cantidad),
          es_opcional: ri.es_opcional
        });
      });
    }

    setFormData({
      nombre: product.nombre,
      codigo: product.codigo,
      categoria_id: product.categoria_id.toString(),
      precio_venta: product.producto_precios[0]?.precio_venta.toString() || "0",
      unidad_medida_id: 1,
      recipeIngredients: mappedIngredients
    });
    setActiveTab("general");
    setIngredientSearch("");
    setIsModalOpen(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("¿Deseas eliminar este producto?")) return;
    try {
      const res = await fetch(`/api/products/${id}`, { method: "DELETE" });
      if (res.ok) {
        fetchData();
        toast.success("Producto eliminado");
      }
    } catch (err) {
      toast.error("No se pudo eliminar");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const method = editingProduct ? "PATCH" : "POST";
    const url = editingProduct ? `/api/products/${editingProduct.id}` : "/api/products";

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          categoria_id: Number(formData.categoria_id),
          precio_venta: Number(formData.precio_venta),
        }),
      });
      const data = await res.json();

      if (data.success) {
        setIsModalOpen(false);
        fetchData();
        toast.success(editingProduct ? "Producto actualizado" : "Producto creado");
      } else {
        toast.error("Error: " + (data.message || "Ocurrió un problema"));
      }
    } catch (err) {
      toast.error("Hubo un fallo en la conexión");
    }
  };

  const addIngredient = (prod: Product) => {
    if (formData.recipeIngredients.some(i => i.producto_id === prod.id)) {
      toast.error("El componente ya está en la receta");
      return;
    }
    setFormData(prev => ({
      ...prev,
      recipeIngredients: [
        ...prev.recipeIngredients,
        { producto_id: prod.id, nombre: prod.nombre, cantidad: 1, es_opcional: false }
      ]
    }));
    setIngredientSearch("");
  };

  const removeIngredient = (id: number) => {
    setFormData(prev => ({
      ...prev,
      recipeIngredients: prev.recipeIngredients.filter(i => i.producto_id !== id)
    }));
  };

  const updateIngredient = (id: number, field: keyof IngredientItem, value: any) => {
    setFormData(prev => ({
      ...prev,
      recipeIngredients: prev.recipeIngredients.map(i => i.producto_id === id ? { ...i, [field]: value } : i)
    }));
  };

  const filteredProducts = products.filter(p => {
    const matchesSearch = p.nombre.toLowerCase().includes(searchTerm.toLowerCase()) || p.codigo.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === "all" || p.categoria_id.toString() === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const ingredientSearchResults = ingredientSearch.trim() === "" 
    ? [] 
    : products.filter(p => 
        p.id !== editingProduct?.id && // no puede ser ingrediente de sí mismo
        (p.nombre.toLowerCase().includes(ingredientSearch.toLowerCase()) || p.codigo.toLowerCase().includes(ingredientSearch.toLowerCase()))
      ).slice(0, 5); // top 5

  return (
    <>
      <Topbar title="Catálogo de Productos" roles={userRoles} />
      <div className="p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">Menú de Productos</h2>
            <p className="text-slate-500 mt-1">Administra tus platillos, bebidas y suministros.</p>
          </div>
          <button
            onClick={openNewModal}
            className="flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-2xl font-bold shadow-lg shadow-indigo-100 transition-all duration-300 hover:scale-[1.02] active:scale-[0.98]"
          >
            <Plus size={20} />
            Nuevo Producto
          </button>
        </div>

        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1 group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-500 transition-colors" size={18} />
            <input 
              type="text"
              placeholder="Buscar por nombre o código..."
              className="w-full pl-12 pr-4 py-3.5 bg-white border border-slate-100 rounded-2xl shadow-sm focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="relative w-full md:w-64">
            <Filter className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <select 
              className="w-full pl-12 pr-4 py-3.5 bg-white border border-slate-100 rounded-2xl shadow-sm focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all appearance-none font-medium text-slate-600 cursor-pointer"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
            >
              <option value="all">Todas las categorías</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1,2,3,4].map(i => <div key={i} className="h-48 bg-slate-50 animate-pulse rounded-3xl border border-slate-100" />)}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {filteredProducts.map((product) => (
              <div key={product.id} className="group bg-white border border-slate-100 rounded-[2rem] p-5 shadow-sm hover:shadow-xl hover:shadow-indigo-500/5 transition-all duration-500 relative">
                <div className="flex items-start justify-between mb-4">
                  <div className="p-3 bg-slate-50 text-slate-400 rounded-2xl group-hover:bg-indigo-50 group-hover:text-indigo-600 transition-colors duration-500">
                    <Package size={24} />
                  </div>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => handleEdit(product)} className="p-2 hover:bg-slate-50 rounded-xl text-slate-400 hover:text-indigo-600 transition-colors"><Edit2 size={16} /></button>
                    <button onClick={() => handleDelete(product.id)} className="p-2 hover:bg-slate-50 rounded-xl text-slate-400 hover:text-rose-600 transition-colors"><Trash2 size={16} /></button>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{product.categorias?.nombre}</div>
                  <h3 className="text-lg font-extrabold text-slate-900 line-clamp-1">{product.nombre}</h3>
                  <div className="flex items-center gap-1.5 text-xs text-slate-400">
                    <Barcode size={12} /> {product.codigo}
                  </div>
                </div>

                <div className="mt-6 flex items-center justify-between">
                  <div className="text-xl font-black text-indigo-600">
                    ${Number(product.producto_precios[0]?.precio_venta || 0).toFixed(2)}
                  </div>
                  <div className="text-[10px] bg-slate-100 text-slate-500 px-2 py-0.5 rounded-lg font-bold">PZA</div>
                </div>

                {/* Recipe Badge */}
                {product.recetas?.receta_ingredientes && product.recetas.receta_ingredientes.length > 0 && (
                  <div className="absolute top-6 right-5 text-[9px] bg-amber-100 text-amber-700 font-black px-2 py-1 rounded-full uppercase tracking-wider">
                     {product.recetas.receta_ingredientes.length} ITEMS RECETA
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Product & Recipe Modal */}
        {isModalOpen && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
            <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300" onClick={() => setIsModalOpen(false)} />
            <div className="relative w-full max-w-2xl bg-white rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300 flex flex-col max-h-[90vh]">
              
              <div className="px-10 pt-10 pb-4 border-b border-slate-100">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-2xl font-black text-slate-900">{editingProduct ? 'Editar Producto' : 'Nuevo Producto'}</h3>
                  <button onClick={() => setIsModalOpen(false)} className="w-10 h-10 bg-slate-100 text-slate-500 rounded-full flex items-center justify-center hover:bg-slate-200 transition-colors">
                    <X size={18} />
                  </button>
                </div>

                {/* Tabs */}
                <div className="flex space-x-1 bg-slate-100/50 p-1 rounded-2xl w-full">
                  <button
                    type="button"
                    onClick={() => setActiveTab("general")}
                    className={clsx(
                      "flex-1 py-2.5 text-sm font-bold rounded-xl transition-all",
                      activeTab === "general" ? "bg-white text-indigo-600 shadow-sm" : "text-slate-500 hover:text-slate-800"
                    )}
                  >
                    Info General
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("recipe")}
                    className={clsx(
                      "flex-1 py-2.5 text-sm font-bold rounded-xl transition-all flex items-center justify-center gap-2",
                      activeTab === "recipe" ? "bg-white text-indigo-600 shadow-sm" : "text-slate-500 hover:text-slate-800"
                    )}
                  >
                    Receta / Extras
                    {formData.recipeIngredients.length > 0 && (
                      <span className="bg-indigo-100 text-indigo-700 text-[10px] px-2 py-0.5 rounded-full">{formData.recipeIngredients.length}</span>
                    )}
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto px-10 py-6 custom-scrollbar">
                <form id="productForm" onSubmit={handleSubmit} className="space-y-6">
                  
                  {activeTab === "general" && (
                    <div className="space-y-6 animate-in slide-in-from-left-4 duration-300">
                      <div className="space-y-2">
                        <label className="text-xs font-black text-slate-500 uppercase tracking-widest ml-1">Nombre</label>
                        <input required className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all placeholder:text-slate-300" placeholder="Ej: Hamburguesa BBQ" value={formData.nombre} onChange={e => setFormData({...formData, nombre: e.target.value})} />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="text-xs font-black text-slate-500 uppercase tracking-widest ml-1">Código</label>
                          <input required className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all" value={formData.codigo} onChange={e => setFormData({...formData, codigo: e.target.value})} />
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs font-black text-slate-500 uppercase tracking-widest ml-1">Precio Venta</label>
                          <div className="relative">
                            <DollarSign size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input type="number" step="0.01" required className="w-full pl-9 pr-5 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all" value={formData.precio_venta} onChange={e => setFormData({...formData, precio_venta: e.target.value})} />
                          </div>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-black text-slate-500 uppercase tracking-widest ml-1">Categoría</label>
                        <select required className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all cursor-pointer" value={formData.categoria_id} onChange={e => setFormData({...formData, categoria_id: e.target.value})}>
                          <option value="">Selecciona una categoría</option>
                          {categories.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
                        </select>
                      </div>
                    </div>
                  )}

                  {activeTab === "recipe" && (
                    <div className="space-y-6 animate-in slide-in-from-right-4 duration-300">
                      <div className="bg-blue-50/50 border border-blue-100 rounded-2xl p-4 text-sm text-blue-700">
                        <strong>Componentes y Modificadores:</strong> Agrega los ingredientes que componen este producto. Automáticamente el mesero podrá desactivar los ingredientes opcionales al crear una nueva orden.
                      </div>

                      {/* Buscador de Ingredientes */}
                      <div className="relative z-10 w-full group">
                        <label className="text-xs font-black text-slate-500 uppercase tracking-widest ml-1 block mb-2">Buscar Componente</label>
                        <div className="relative">
                           <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                           <input 
                             type="text"
                             placeholder="Escribe para buscar ingredientes o insumos..."
                             className="w-full pl-12 pr-4 py-3 bg-white border border-slate-200 rounded-2xl outline-none focus:border-indigo-500 transition-all shadow-sm"
                             value={ingredientSearch}
                             onChange={(e) => setIngredientSearch(e.target.value)}
                           />
                        </div>
                        
                        {/* Resultados de búsqueda */}
                        {ingredientSearchResults.length > 0 && (
                          <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden">
                            {ingredientSearchResults.map(prod => (
                              <button
                                key={prod.id}
                                type="button"
                                onClick={() => addIngredient(prod)}
                                className="w-full text-left px-5 py-3 hover:bg-slate-50 font-bold text-sm text-slate-700 border-b border-slate-50 last:border-0 flex items-center justify-between group/btn"
                              >
                                {prod.nombre}
                                <Plus size={16} className="text-indigo-600 opacity-0 group-hover/btn:opacity-100" />
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Lista de ingredientes */}
                      <div className="space-y-3">
                         <label className="text-xs font-black text-slate-500 uppercase tracking-widest ml-1">Componentes Actuales ({formData.recipeIngredients.length})</label>
                         
                         {formData.recipeIngredients.length === 0 ? (
                            <div className="text-center p-8 border-2 border-dashed border-slate-200 rounded-3xl bg-slate-50">
                                <Package className="mx-auto text-slate-300 mb-2" size={32} />
                                <p className="text-sm font-bold text-slate-500">Este producto no tiene ingredientes personalizables</p>
                                <p className="text-xs text-slate-400">Busca uno arriba para agregarlo</p>
                            </div>
                         ) : (
                           <div className="space-y-2">
                             {formData.recipeIngredients.map((ing) => (
                               <div key={ing.producto_id} className="flex items-center gap-3 p-3 bg-white border border-slate-200 rounded-2xl shadow-sm">
                                  <div className="flex-1 min-w-0">
                                     <p className="text-sm font-bold text-slate-800 truncate">{ing.nombre}</p>
                                  </div>
                                  <div className="flex items-center gap-3">
                                     {/* Input Cantidad */}
                                     <div className="w-20">
                                        <input 
                                           type="number" step="0.1"
                                           className="w-full text-center px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold"
                                           value={ing.cantidad}
                                           onChange={(e) => updateIngredient(ing.producto_id, "cantidad", Number(e.target.value))}
                                        />
                                     </div>
                                     {/* Toggle Opcional (Toggle UI) */}
                                     <button
                                        type="button"
                                        onClick={() => updateIngredient(ing.producto_id, "es_opcional", !ing.es_opcional)}
                                        className={clsx(
                                           "relative inline-flex h-7 w-12 items-center rounded-full transition-colors",
                                           ing.es_opcional ? "bg-amber-400" : "bg-slate-200"
                                        )}
                                        title={ing.es_opcional ? "Ingrediente extraible/opcional" : "Ingrediente obligatorio"}
                                     >
                                        <span className={clsx("inline-block h-5 w-5 transform rounded-full bg-white transition-transform", ing.es_opcional ? "translate-x-6 shadow-sm shadow-amber-600/20" : "translate-x-1 shadow-sm")} />
                                     </button>
                                     <span className="text-[10px] w-14 font-black uppercase text-slate-400">
                                        {ing.es_opcional ? "Puede Quitarse" : "Obligatorio"}
                                     </span>
                                     <button
                                        type="button"
                                        onClick={() => removeIngredient(ing.producto_id)}
                                        className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-300 hover:text-rose-500 hover:bg-rose-50 transition-colors"
                                     >
                                        <X size={16} />
                                     </button>
                                  </div>
                               </div>
                             ))}
                           </div>
                         )}
                      </div>

                    </div>
                  )}

                </form>
              </div>
              
              {/* Footer con los botones (siempre fijos fuera del scroll) */}
              <div className="px-10 py-5 bg-slate-50 border-t border-slate-100 flex gap-4">
                <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 py-4 bg-white border border-slate-200 hover:bg-slate-100 text-slate-500 font-bold rounded-2xl transition-all shadow-sm">
                   Descartar
                </button>
                <button type="submit" form="productForm" className="flex-1 py-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-2xl shadow-xl shadow-indigo-100 transition-all flex items-center justify-center gap-2">
                   Publicar Producto
                </button>
              </div>

            </div>
          </div>
        )}

      </div>
    </>
  );
}
