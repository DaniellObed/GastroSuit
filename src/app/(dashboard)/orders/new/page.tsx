"use client";

import { useState, useEffect, useCallback } from "react";
import Topbar from "@/components/layout/Topbar";
import { AppRole } from "@/domain/enums";
import { Plus, Minus, Trash2, Send, ShoppingCart, Utensils, Coffee, Beer, IceCream, Pizza, X, ChevronDown, ChevronUp } from "lucide-react";
import clsx from "clsx";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Ingredient {
  id: number;
  producto_id: number;
  nombre: string;
  cantidad: number;
  unidad: string;
  es_opcional: boolean;
}

interface Product {
  id: number;
  nombre: string;
  producto_precios: { precio_venta: number }[];
}

interface Category {
  id: number;
  nombre: string;
  productos: Product[];
}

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

// Cada ítem en el carrito representa UNA unidad del producto con su propia configuración
interface CartItem {
  instanceId: string; // UUID único por instancia
  productId: number;
  name: string;
  price: number;
  // Ingredientes excluidos (los que el cliente NO quiere)
  excludedIngredients: string[]; // nombres de ingredientes excluídos
  freeNote: string; // nota libre adicional
  hasRecipe: boolean;
}

const USER_ROLES = [AppRole.ADMIN, AppRole.WAITER];

const CATEGORY_ICONS: Record<string, any> = {
  "comida": <Utensils size={20} />,
  "bebidas": <Beer size={20} />,
  "postres": <IceCream size={20} />,
  "café": <Coffee size={20} />,
  "default": <Pizza size={20} />
};

// Genera un ID único para cada instancia del carrito
const generateId = () => Math.random().toString(36).slice(2, 9);

// ─── Component ────────────────────────────────────────────────────────────────

export default function NewOrderPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [tables, setTables] = useState<Table[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [mesaId, setMesaId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [loadingTables, setLoadingTables] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [isTableModalOpen, setIsTableModalOpen] = useState(false);
  const [notification, setNotification] = useState<{ msg: string; type: "success" | "error" } | null>(null);

  // Modal de personalización de ingredientes
  const [ingredientModal, setIngredientModal] = useState<{
    open: boolean;
    product: Product | null;
    ingredients: Ingredient[];
    loadingRecipe: boolean;
    // Estado temporal de toggles: key = nombre del ingrediente, value = true si incluido
    toggles: Record<string, boolean>;
    freeNote: string;
  }>({
    open: false,
    product: null,
    ingredients: [],
    loadingRecipe: false,
    toggles: {},
    freeNote: ""
  });

  // ─── Data Fetching ─────────────────────────────────────────────────────────

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [menuRes, tablesRes] = await Promise.all([
          fetch("/api/menu"),
          fetch("/api/tables")
        ]);
        const menuData = await menuRes.json();
        const tablesData = await tablesRes.json();

        setCategories(menuData.data || []);
        setTables(tablesData.data || []);

        if (menuData.data?.length > 0) {
          setSelectedCategoryId(menuData.data[0].id);
        }
      } catch (err) {
        console.error("Error fetching data:", err);
      } finally {
        setLoading(false);
        setLoadingTables(false);
      }
    };
    fetchData();
  }, []);

  // ─── Ingredient Modal ──────────────────────────────────────────────────────

  const handleProductClick = useCallback(async (product: Product) => {
    // Abrir el modal y cargar la receta en paralelo
    setIngredientModal({
      open: true,
      product,
      ingredients: [],
      loadingRecipe: true,
      toggles: {},
      freeNote: ""
    });

    try {
      const res = await fetch(`/api/menu/product-recipe/${product.id}`);
      const data = await res.json();

      if (data.hasRecipe && data.data?.ingredientes?.length > 0) {
        // Por defecto TODOS los ingredientes están activados
        const toggles: Record<string, boolean> = {};
        for (const ing of data.data.ingredientes) {
          toggles[ing.nombre] = true;
        }
        setIngredientModal(prev => ({
          ...prev,
          ingredients: data.data.ingredientes,
          toggles,
          loadingRecipe: false
        }));
      } else {
        // Sin receta → agregar directo sin modal de ingredientes
        setIngredientModal(prev => ({
          ...prev,
          open: false,
          loadingRecipe: false
        }));
        addToCartDirect(product, [], "");
      }
    } catch {
      // Error cargando receta → agregar sin personalización
      setIngredientModal(prev => ({ ...prev, open: false, loadingRecipe: false }));
      addToCartDirect(product, [], "");
    }
  }, []);

  const addToCartDirect = (product: Product, excludedIngredients: string[], freeNote: string) => {
    const price = Number(product.producto_precios[0]?.precio_venta || 0);
    setCart(prev => [...prev, {
      instanceId: generateId(),
      productId: product.id,
      name: product.nombre,
      price,
      excludedIngredients,
      freeNote,
      hasRecipe: false
    }]);
  };

  const confirmIngredientModal = () => {
    if (!ingredientModal.product) return;
    const price = Number(ingredientModal.product.producto_precios[0]?.precio_venta || 0);

    // Calcular exclusiones: ingredientes desactivados
    const excluded = ingredientModal.ingredients
      .filter(ing => ingredientModal.toggles[ing.nombre] === false)
      .map(ing => ing.nombre);

    setCart(prev => [...prev, {
      instanceId: generateId(),
      productId: ingredientModal.product!.id,
      name: ingredientModal.product!.nombre,
      price,
      excludedIngredients: excluded,
      freeNote: ingredientModal.freeNote,
      hasRecipe: ingredientModal.ingredients.length > 0
    }]);

    setIngredientModal(prev => ({ ...prev, open: false }));
  };

  const removeFromCart = (instanceId: string) => {
    setCart(prev => prev.filter(i => i.instanceId !== instanceId));
  };

  const updateNote = (instanceId: string, note: string) => {
    setCart(prev => prev.map(i => i.instanceId === instanceId ? { ...i, freeNote: note } : i));
  };

  // ─── Cart Summary ──────────────────────────────────────────────────────────

  const total = cart.reduce((sum, i) => sum + i.price, 0);
  const tax = total * 0.16;
  const grandTotal = total + tax;

  // ─── Submit Order ──────────────────────────────────────────────────────────

  const handleSend = async () => {
    if (cart.length === 0 || !mesaId) {
      setNotification({ msg: "⚠️ Selecciona una mesa y al menos un producto", type: "error" });
      return;
    }

    setSubmitting(true);
    try {
      // Construir las notas de cocina para cada ítem
      // Formato: "Sin: Cebolla, Tomate" o la nota libre si no hay receta
      const items = cart.map(item => {
        let notas = "";
        if (item.excludedIngredients.length > 0) {
          notas = `Sin: ${item.excludedIngredients.join(", ")}`;
          if (item.freeNote.trim()) notas += ` | ${item.freeNote.trim()}`;
        } else if (item.freeNote.trim()) {
          notas = item.freeNote.trim();
        }

        return {
          producto_id: item.productId,
          cantidad: 1, // Siempre 1 por instancia
          precio: item.price,
          notas: notas || undefined
        };
      });

      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cliente_id: 1,
          mesa_id: Number(mesaId),
          items
        })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.message || "Error al crear la orden");
      }

      setCart([]);
      setMesaId("");
      setNotification({ msg: "✅ Comanda enviada a cocina — mesa marcada como ocupada", type: "success" });
      setTimeout(() => setNotification(null), 5000);

      // Refrescar mesas para reflejar el nuevo estado
      const tablesRes = await fetch("/api/tables");
      const tablesData = await tablesRes.json();
      setTables(tablesData.data || []);

    } catch (err: any) {
      setNotification({ msg: `❌ ${err.message || "Error al enviar la orden"}`, type: "error" });
    } finally {
      setSubmitting(false);
    }
  };

  // ─── Derived State ─────────────────────────────────────────────────────────

  const activeCategory = categories.find(c => c.id === selectedCategoryId);
  const products = activeCategory?.productos || [];
  const selectedTable = tables.find(t => t.id.toString() === mesaId);

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-white">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-500 font-medium">Cargando módulos interactivos...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <Topbar title="Nueva Orden" roles={USER_ROLES} />

      <div className="flex-1 p-6 max-w-7xl mx-auto w-full space-y-6 gs-fade-in">
        {notification && (
          <div className={clsx(
            "gs-card text-center py-4 gs-slide-up font-bold text-sm",
            notification.type === "success" ? "bg-emerald-50 text-emerald-700 border-emerald-100" : "bg-rose-50 text-rose-700 border-rose-100"
          )}>
            {notification.msg}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">

          {/* ── Left: Menu ── */}
          <div className="lg:col-span-2 space-y-6">

            {/* Table Selector */}
            <div className="gs-card">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900 tracking-tight">Selección de Consumo</h2>
                  <p className="text-xs text-slate-500 font-medium">Gestiona el pedido de la mesa asignada</p>
                </div>
                <button
                  onClick={() => setIsTableModalOpen(true)}
                  className={clsx(
                    "px-5 py-3 rounded-2xl font-black text-xs uppercase tracking-widest transition-all",
                    selectedTable
                      ? "bg-indigo-50 border border-indigo-100 text-indigo-700 hover:bg-indigo-100"
                      : "bg-slate-900 text-white shadow-xl shadow-slate-200 hover:bg-black"
                  )}
                >
                  {selectedTable ? `Mesa ${selectedTable.numero.replace(/^Mesa\s*/i, "")} (Nivel ${selectedTable.piso})` : "🗺️ Asignar Mesa"}
                </button>
              </div>
            </div>

            {/* Categories */}
            <div className="gs-card">
              <div className="flex items-center gap-2 mb-4">
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Categorías</p>
                <div className="h-px bg-slate-100 flex-1" />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {categories.map((cat) => {
                  const Icon = CATEGORY_ICONS[cat.nombre.toLowerCase()] || CATEGORY_ICONS.default;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => setSelectedCategoryId(cat.id)}
                      className={clsx(
                        "flex items-center gap-3 p-4 rounded-2xl border transition-all duration-300 group",
                        selectedCategoryId === cat.id
                          ? "bg-indigo-600 border-indigo-600 shadow-lg shadow-indigo-100 text-white"
                          : "bg-white border-slate-100 text-slate-600 hover:border-indigo-200 hover:bg-slate-50"
                      )}
                    >
                      <span className={clsx("transition-transform group-hover:scale-110", selectedCategoryId === cat.id ? "text-white" : "text-indigo-500")}>
                        {Icon}
                      </span>
                      <span className="text-sm font-bold">{cat.nombre}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Products */}
            <div className="gs-card">
              <div className="flex items-center gap-2 mb-6">
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Items Disponibles</p>
                <div className="h-px bg-slate-100 flex-1" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {products.map((product) => (
                  <button
                    key={product.id}
                    onClick={() => handleProductClick(product)}
                    className="flex flex-col items-start gap-1 p-4 rounded-2xl bg-white border border-slate-100 hover:border-indigo-500 hover:shadow-xl hover:shadow-indigo-50/50 transition-all duration-300 group text-left relative overflow-hidden"
                  >
                    <div className="absolute top-0 right-0 p-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Plus size={16} className="text-indigo-600" />
                    </div>
                    <span className="text-sm font-bold text-slate-800 group-hover:text-indigo-600 transition-colors uppercase tracking-tight">{product.nombre}</span>
                    <span className="text-lg font-extrabold text-slate-900">${Number(product.producto_precios[0]?.precio_venta || 0).toFixed(2)}</span>
                    <div className="mt-2 text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">DISPONIBLE</div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* ── Right: Cart ── */}
          <div className="lg:col-span-1 sticky top-24">
            <div className="gs-card flex flex-col h-[70vh] shadow-2xl shadow-slate-200/50">
              <div className="flex items-center gap-2 pb-4 border-b border-slate-100">
                <ShoppingCart size={20} className="text-indigo-600" />
                <h3 className="text-lg font-extrabold text-slate-900 tracking-tight">Comanda Actual</h3>
                {cart.length > 0 && (
                  <span className="ml-auto bg-indigo-600 text-white text-xs font-black px-2 py-0.5 rounded-full">{cart.length}</span>
                )}
              </div>

              <div className="flex-1 overflow-y-auto py-3 space-y-2 custom-scrollbar">
                {cart.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center p-6 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                    <Utensils size={32} className="text-slate-200 mb-2" />
                    <p className="text-sm font-bold text-slate-400">Tu carrito está vacío</p>
                    <p className="text-[10px] text-slate-400">Toca un producto para agregar</p>
                  </div>
                ) : (
                  cart.map((item, idx) => (
                    <CartItemCard
                      key={item.instanceId}
                      item={item}
                      index={idx + 1}
                      onRemove={() => removeFromCart(item.instanceId)}
                      onNoteChange={(note) => updateNote(item.instanceId, note)}
                    />
                  ))
                )}
              </div>

              <div className="pt-4 border-t border-slate-100 space-y-3">
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-bold text-slate-500">
                    <span>SUBTOTAL ({cart.length} items)</span>
                    <span>${total.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-xs font-bold text-slate-500">
                    <span>IVA (16%)</span>
                    <span>${tax.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-base font-black text-slate-900 pt-2">
                    <span>TOTAL</span>
                    <span className="text-indigo-600">${grandTotal.toFixed(2)}</span>
                  </div>
                </div>

                <div className="flex gap-2 h-14">
                  <button
                    onClick={() => setCart([])}
                    className="gs-btn-secondary flex-1 rounded-xl !bg-slate-50"
                    disabled={cart.length === 0}
                  >
                    <Trash2 size={16} />
                  </button>
                  <button
                    onClick={handleSend}
                    className="gs-btn-primary flex-[3] rounded-2xl"
                    disabled={cart.length === 0 || submitting || !mesaId}
                  >
                    {submitting ? (
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <>
                        <Send size={18} />
                        <span className="font-extrabold tracking-tight">ENVIAR COMANDA</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Modal: Ingredientes ── */}
      {ingredientModal.open && (
        <div className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm"
            onClick={() => !ingredientModal.loadingRecipe && setIngredientModal(p => ({ ...p, open: false }))}
          />
          <div className="relative w-full max-w-md bg-white rounded-[2.5rem] shadow-2xl animate-in slide-in-from-bottom-4 duration-300 overflow-hidden">
            {/* Header */}
            <div className="bg-slate-900 px-6 py-5 flex items-start justify-between">
              <div>
                <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Personalizar</p>
                <h3 className="text-xl font-black text-white tracking-tight">{ingredientModal.product?.nombre}</h3>
              </div>
              <button
                onClick={() => setIngredientModal(p => ({ ...p, open: false }))}
                className="w-8 h-8 bg-white/10 rounded-full flex items-center justify-center text-white hover:bg-white/20 transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 space-y-5 max-h-[60vh] overflow-y-auto custom-scrollbar">
              {ingredientModal.loadingRecipe ? (
                <div className="py-8 flex flex-col items-center gap-3">
                  <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
                  <p className="text-sm font-bold text-slate-400">Cargando receta...</p>
                </div>
              ) : (
                <>
                  <div>
                    <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-3">Ingredientes</p>
                    <p className="text-xs text-slate-500 mb-4">Desactiva los ingredientes que no quieres</p>
                    <div className="space-y-2">
                      {ingredientModal.ingredients.map(ing => {
                        const isIncluded = ingredientModal.toggles[ing.nombre] !== false;
                        return (
                          <button
                            key={ing.id}
                            onClick={() => setIngredientModal(prev => ({
                              ...prev,
                              toggles: {
                                ...prev.toggles,
                                [ing.nombre]: !isIncluded
                              }
                            }))}
                            className={clsx(
                              "w-full flex items-center justify-between px-4 py-3 rounded-2xl border-2 transition-all",
                              isIncluded
                                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                                : "bg-slate-50 border-slate-200 text-slate-400 line-through"
                            )}
                          >
                            <span className="font-bold text-sm">{ing.nombre}</span>
                            <div className={clsx(
                              "w-6 h-6 rounded-full flex items-center justify-center text-xs font-black transition-all",
                              isIncluded ? "bg-emerald-500 text-white" : "bg-slate-200 text-slate-400"
                            )}>
                              {isIncluded ? "✓" : "✗"}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-2">Nota adicional (opcional)</p>
                    <input
                      type="text"
                      placeholder="Ej: bien cocida, extra salsa..."
                      value={ingredientModal.freeNote}
                      onChange={e => setIngredientModal(prev => ({ ...prev, freeNote: e.target.value }))}
                      className="w-full bg-slate-50 border-2 border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50 outline-none transition-all"
                    />
                  </div>
                </>
              )}
            </div>

            {/* Footer */}
            {!ingredientModal.loadingRecipe && (
              <div className="px-6 pb-6 pt-2 flex gap-3">
                <button
                  onClick={() => setIngredientModal(p => ({ ...p, open: false }))}
                  className="flex-1 h-12 bg-slate-100 text-slate-600 rounded-2xl font-bold text-sm hover:bg-slate-200 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  onClick={confirmIngredientModal}
                  className="flex-[2] h-12 bg-indigo-600 text-white rounded-2xl font-black text-sm hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-100 flex items-center justify-center gap-2"
                >
                  <Plus size={18} />
                  Agregar al Carrito
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Modal: Selección de Mesa ── */}
      {isTableModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-md" onClick={() => setIsTableModalOpen(false)} />
          <div className="relative bg-slate-50 w-full max-w-5xl h-[85vh] rounded-[3rem] shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-300 flex flex-col">
            <div className="p-8 border-b border-slate-200 bg-white flex justify-between items-center">
              <div>
                <h3 className="text-3xl font-black text-slate-900 tracking-tight">Mesas</h3>
                <p className="text-slate-500 font-medium mt-1 text-sm">Selecciona una mesa disponible para crear la comanda</p>
              </div>
              <button onClick={() => setIsTableModalOpen(false)} className="w-12 h-12 bg-slate-100 text-slate-500 rounded-full flex items-center justify-center hover:bg-slate-200 transition-colors">
                <Minus size={20} className="rotate-45" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
              {loadingTables ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  {[1,2,3,4,5,6,7,8].map(i => (
                    <div key={i} className="h-64 bg-white border border-slate-100 rounded-[2.5rem] p-6 space-y-4 animate-pulse">
                      <div className="w-20 h-6 bg-slate-100 rounded-full" />
                      <div className="h-10 w-1/2 bg-slate-100 rounded-xl mt-auto" />
                      <div className="h-4 w-3/4 bg-slate-100 rounded-lg" />
                    </div>
                  ))}
                </div>
              ) : tables.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-16">
                  <p className="text-slate-400 font-bold uppercase tracking-widest text-sm">No hay mesas configuradas</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  {tables.map(table => {
                    const isOccupied = table.estado === "ocupada";
                    const isUnavailable = table.estado === "mantenimiento" || table.estado === "bloqueada";
                    const activeReservation = table.reservaciones && table.reservaciones.length > 0 ? table.reservaciones[0] : null;
                    const isReservedArrivedReady = table.estado === "reservada" && activeReservation?.estado === "en_curso";
                    const isReservedPending = table.estado === "reservada" && (!activeReservation || activeReservation.estado !== "en_curso");
                    const isDisabled = isOccupied || isUnavailable || isReservedPending;

                    let statusColor = "emerald";
                    let statusText = "Libre";
                    if (isUnavailable) { statusColor = "slate"; statusText = "No Disponible"; }
                    else if (isOccupied) { statusColor = "rose"; statusText = "Ocupada (Orden Abierta)"; }
                    else if (isReservedArrivedReady) { statusColor = "blue"; statusText = "Listos (Clientes Llegaron)"; }
                    else if (isReservedPending) { statusColor = "amber"; statusText = "Reservada (Pendiente)"; }

                    const imageMap: Record<string, string> = {
                      "Barra": "/images/tables/table_barra.png",
                      "VIP": "/images/tables/table_vip.png",
                      "Terraza": "/images/tables/table_terraza.png",
                      "Mesa Estándar": "/images/tables/table_estandar.png"
                    };
                    const bgImage = imageMap[table.tipo] || imageMap["Mesa Estándar"];

                    return (
                      <button
                        key={table.id}
                        disabled={isDisabled}
                        onClick={() => { setMesaId(table.id.toString()); setIsTableModalOpen(false); }}
                        className={`text-left group relative h-64 overflow-hidden bg-white border-4 rounded-[2.5rem] flex flex-col transition-all duration-300 ${
                          isDisabled ? 'border-rose-100 opacity-60 cursor-not-allowed grayscale-[50%]'
                           : isReservedArrivedReady ? 'border-blue-400 hover:-translate-y-2 hover:shadow-2xl hover:shadow-blue-200 cursor-pointer ring-2 ring-blue-100 ring-offset-2'
                           : 'border-emerald-100 hover:border-emerald-400 hover:-translate-y-2 hover:shadow-2xl hover:shadow-emerald-200'
                        }`}
                      >
                        <div className="absolute inset-0 bg-cover bg-center opacity-20" style={{ backgroundImage: `url('${bgImage}')` }} />
                        <div className="relative p-6 flex flex-col justify-between h-full bg-gradient-to-t from-white via-white/95 to-white/70 z-10">
                          <div className={`self-start px-3 py-1.5 rounded-full flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest ${
                            statusColor === 'rose' ? 'bg-rose-100 text-rose-700'
                            : statusColor === 'amber' ? 'bg-amber-100 text-amber-700'
                            : statusColor === 'blue' ? 'bg-blue-100 text-blue-700'
                            : statusColor === 'slate' ? 'bg-slate-100 text-slate-600'
                            : 'bg-emerald-100 text-emerald-700'
                          }`}>
                            <div className={`w-2 h-2 rounded-full bg-${statusColor}-500 ${statusColor === 'emerald' && 'animate-pulse'}`} />
                            {statusText}
                          </div>
                          <div className="space-y-1">
                            <h3 className="text-4xl font-black text-slate-900 tracking-tighter">{table.numero.replace(/^Mesa\s*/i, "")}</h3>
                            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Nivel {table.piso} • {table.capacidad} Pers.</p>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// ─── Cart Item Card Component ─────────────────────────────────────────────────

function CartItemCard({
  item,
  index,
  onRemove,
  onNoteChange
}: {
  item: CartItem;
  index: number;
  onRemove: () => void;
  onNoteChange: (note: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);

  const inclusionSummary = item.excludedIngredients.length > 0
    ? `Sin: ${item.excludedIngredients.join(", ")}`
    : item.hasRecipe ? "Con todo" : null;

  return (
    <div className="bg-white border border-slate-100 rounded-2xl overflow-hidden shadow-sm group">
      {/* Row principal */}
      <div className="flex items-center gap-3 px-3 py-2.5">
        <div className="w-7 h-7 bg-slate-900 text-white rounded-lg flex items-center justify-center text-xs font-black flex-shrink-0">
          {index}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-bold text-slate-800 uppercase truncate">{item.name}</p>
          {inclusionSummary && (
            <p className={clsx(
              "text-[10px] font-bold truncate",
              item.excludedIngredients.length > 0 ? "text-rose-500" : "text-emerald-600"
            )}>
              {inclusionSummary}
            </p>
          )}
        </div>
        <p className="text-sm font-black text-indigo-600 flex-shrink-0">${item.price.toFixed(2)}</p>
        <button
          onClick={() => setExpanded(p => !p)}
          className="w-7 h-7 flex items-center justify-center text-slate-300 hover:text-slate-600 transition-colors flex-shrink-0"
        >
          {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>
        <button
          onClick={onRemove}
          className="w-7 h-7 flex items-center justify-center text-slate-200 hover:text-rose-500 transition-colors flex-shrink-0"
        >
          <Trash2 size={14} />
        </button>
      </div>

      {/* Expandible: nota libre */}
      {expanded && (
        <div className="px-3 pb-3 border-t border-slate-50 pt-2">
          <input
            type="text"
            placeholder="Nota adicional para cocina..."
            value={item.freeNote}
            onChange={e => onNoteChange(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold focus:border-indigo-400 outline-none transition-all"
          />
        </div>
      )}
    </div>
  );
}
