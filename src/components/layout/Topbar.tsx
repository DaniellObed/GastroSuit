"use client";

import { Bell, MoreHorizontal, Search, Check, Trash2, Clock } from "lucide-react";
import { AppRole } from "@/domain/enums";
import CompanySelector from "../auth/CompanySelector";
import BranchSelector from "../auth/BranchSelector";
import { useState, useEffect, useRef } from "react";
import clsx from "clsx";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";

const ROLE_CONFIG = {
// ... (omitting ROLE_CONFIG)
};

interface TopbarProps {
  title: string;
  roles: AppRole[];
}

export default function Topbar({ title, roles }: TopbarProps) {
  const isAdminOrSuper = roles.includes(AppRole.SUPER_ADMIN) || roles.includes(AppRole.ADMIN);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const fetchNotifications = async () => {
    try {
      const res = await fetch("/api/notifications");
      const data = await res.json();
      if (data.data) {
        setNotifications(data.data);
      }
    } catch (err) {
      // Ignorar errores en el polling
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const markAsRead = async (id: number) => {
    try {
      await fetch(`/api/notifications/${id}`, { method: "PATCH" });
      setNotifications(prev => prev.filter(n => n.id !== id));
    } catch (err) {
      console.error("Error marking notification as read:", err);
    }
  };

  const markAllAsRead = async () => {
    try {
      await fetch("/api/notifications", { method: "PATCH" });
      setNotifications([]);
    } catch (err) {
      console.error("Error marking all as read:", err);
    }
  };

  const hasUnread = notifications.length > 0;

  return (
    <header className="sticky top-0 z-40 flex items-center justify-between px-6 py-4 bg-white/70 backdrop-blur-xl border-b border-slate-100">
      <div className="flex items-center gap-4">
        {/* Title — with left margin on mobile for hamburger */}
        <h1 className="text-xl font-extrabold text-slate-900 ml-14 md:ml-0 tracking-tight">{title}</h1>
        
        {/* Global Selectors */}
        <div className="hidden md:flex items-center gap-3">
          {roles.includes(AppRole.SUPER_ADMIN) && <CompanySelector />}
          {isAdminOrSuper && <BranchSelector />}
        </div>
      </div>

      <div className="flex items-center gap-4">
        {/* Quick Search — Desktop only */}
        <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 bg-slate-50 border border-slate-100 rounded-xl text-slate-400">
          <Search size={16} />
          <span className="text-xs font-medium">Buscar...</span>
          <kbd className="text-[10px] font-bold bg-white px-1.5 py-0.5 rounded border border-slate-200 text-slate-400">⌘K</kbd>
        </div>

        {/* Role badges — visible on tablet+ */}
        <div className="hidden sm:flex items-center gap-2">
          {roles.map((role) => {
            const config = ROLE_CONFIG[role];
            if (!config) return null;
            return (
              <span
                key={role}
                className={`${config.color} text-[10px]`}
              >
                {config.emoji} {config.label}
              </span>
            );
          })}
        </div>

        {/* Vertical Divider */}
        <div className="h-6 w-px bg-slate-100 hidden sm:block" />

        {/* Actions */}
        <div className="flex items-center gap-2 relative">
          <div ref={dropdownRef}>
            <button
              id="btn-notifications"
              onClick={() => setShowDropdown(!showDropdown)}
              className={clsx(
                "w-10 h-10 rounded-xl border flex items-center justify-center transition-all duration-300 relative group",
                showDropdown ? "bg-indigo-50 border-indigo-200 text-indigo-600" : "bg-slate-50 border-slate-100 text-slate-500 hover:text-indigo-600 hover:border-indigo-100"
              )}
              aria-label="Notificaciones"
            >
              <Bell size={18} className={clsx("transition-transform", showDropdown ? "scale-110" : "group-hover:scale-110")} />
              {hasUnread && (
                <span className="absolute top-2.5 right-2.5 w-2 h-2 bg-rose-500 rounded-full border-2 border-white shadow-sm animate-pulse" />
              )}
            </button>

            {showDropdown && (
              <div className="absolute right-0 mt-3 w-80 bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden gs-fade-in z-50">
                <div className="p-4 border-b border-slate-50 flex items-center justify-between bg-slate-50/50">
                  <h4 className="text-xs font-black text-slate-900 uppercase tracking-widest">Notificaciones</h4>
                  {hasUnread && (
                    <button 
                      onClick={markAllAsRead}
                      className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 transition-colors"
                    >
                      Marcar todo como leído
                    </button>
                  )}
                </div>
                
                <div className="max-h-96 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div className="p-10 text-center">
                      <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-3">
                         <Bell size={20} className="text-slate-300" />
                      </div>
                      <p className="text-sm font-bold text-slate-400">Sin notificaciones</p>
                      <p className="text-[10px] text-slate-300 uppercase tracking-widest mt-1">Todo al día por ahora</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-50">
                      {notifications.map((n) => (
                        <div key={n.id} className="p-4 hover:bg-slate-50 transition-colors group relative">
                          <div className="flex gap-3">
                            <div className={clsx(
                              "w-2 h-2 rounded-full mt-1.5 shrink-0",
                              n.tipo === "success" ? "bg-emerald-500" : "bg-indigo-500"
                            )} />
                            <div className="flex-1">
                              <p className="text-[11px] font-black text-slate-900 leading-tight mb-1">{n.titulo}</p>
                              <p className="text-[10px] font-medium text-slate-500 leading-relaxed">{n.mensaje}</p>
                              <div className="flex items-center gap-1.5 mt-2 text-[9px] font-bold text-slate-400">
                                <Clock size={10} />
                                {formatDistanceToNow(new Date(n.created_at), { addSuffix: true, locale: es })}
                              </div>
                            </div>
                            <button 
                              onClick={() => markAsRead(n.id)}
                              className="opacity-0 group-hover:opacity-100 w-6 h-6 rounded-lg bg-white border border-slate-100 flex items-center justify-center text-slate-400 hover:text-emerald-600 hover:border-emerald-100 transition-all shadow-sm"
                            >
                              <Check size={12} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
          <button
            id="btn-more-options"
            className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-500 hover:text-indigo-600 hover:border-indigo-100 transition-all duration-300"
            aria-label="Más opciones"
          >
            <MoreHorizontal size={18} />
          </button>
        </div>
      </div>
    </header>
  );
}
