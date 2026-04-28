"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { AppRole } from "@/domain/enums";
import {
  LayoutDashboard,
  ClipboardList,
  ChefHat,
  CreditCard,
  BarChart3,
  Menu,
  Settings,
  LogOut,
  UtensilsCrossed,
  X,
  Building2,
  ShieldCheck,
  Package,
  Tag,
  LayoutGrid,
  Calendar,
} from "lucide-react";
import { useState } from "react";
import clsx from "clsx";

interface NavItem {
  href: string;
  label: string;
  icon: React.ReactNode;
  roles: AppRole[];
}

const NAV_ITEMS: NavItem[] = [
  {
    href: "/dashboard",
    label: "Dashboard",
    icon: <LayoutDashboard size={18} />,
    roles: [AppRole.SUPER_ADMIN, AppRole.ADMIN],
  },
  {
    href: "/orders",
    label: "Órdenes",
    icon: <ClipboardList size={18} />,
    roles: [AppRole.SUPER_ADMIN, AppRole.ADMIN, AppRole.WAITER, AppRole.MANAGER],
  },
  {
    href: "/reservations",
    label: "Reservas",
    icon: <Calendar size={18} />,
    roles: [AppRole.SUPER_ADMIN, AppRole.ADMIN, AppRole.MANAGER, AppRole.WAITER],
  },
  {
    href: "/orders/new",
    label: "Nueva Orden",
    icon: <UtensilsCrossed size={18} />,
    roles: [AppRole.SUPER_ADMIN, AppRole.ADMIN, AppRole.WAITER],
  },
  {
    href: "/kitchen",
    label: "Cocina",
    icon: <ChefHat size={18} />,
    roles: [AppRole.SUPER_ADMIN, AppRole.ADMIN, AppRole.KITCHEN],
  },
  {
    href: "/cashier",
    label: "Caja",
    icon: <CreditCard size={18} />,
    roles: [AppRole.SUPER_ADMIN, AppRole.ADMIN, AppRole.CASHIER],
  },
  {
    href: "/reports",
    label: "Reportes",
    icon: <BarChart3 size={18} />,
    roles: [AppRole.SUPER_ADMIN, AppRole.ADMIN],
  },
    {
    href: "/products",
    label: "Productos",
    icon: <Package size={18} />,
    roles: [AppRole.SUPER_ADMIN, AppRole.ADMIN],
  },
  {
    href: "/categories",
    label: "Categorías",
    icon: <Tag size={18} />,
    roles: [AppRole.SUPER_ADMIN, AppRole.ADMIN],
  },
  {
    href: "/tables",
    label: "Mesas",
    icon: <LayoutGrid size={18} />,
    roles: [AppRole.SUPER_ADMIN, AppRole.ADMIN],
  },
  {
    href: "/companies",
    label: "Empresas",
    icon: <Building2 size={18} />,
    roles: [AppRole.SUPER_ADMIN],
  },
  {
    href: "/modules",
    label: "Permisos",
    icon: <ShieldCheck size={18} />,
    roles: [AppRole.SUPER_ADMIN],
  },
  {
    href: "/settings",
    label: "Configuración",
    icon: <Settings size={18} />,
    roles: [AppRole.SUPER_ADMIN, AppRole.ADMIN],
  },
];

const ROLE_CONFIG = {
  [AppRole.SUPER_ADMIN]: { label: "Súper Admin", color: "gs-role-admin", dot: "bg-purple-600" },
  [AppRole.ADMIN]: { label: "Admin", color: "gs-role-admin", dot: "bg-purple-400" },
  [AppRole.WAITER]: { label: "Mesero", color: "gs-role-waiter", dot: "bg-orange-400" },
  [AppRole.CASHIER]: { label: "Cajero", color: "gs-role-cashier", dot: "bg-green-400" },
  [AppRole.KITCHEN]: { label: "Cocina", color: "gs-role-kitchen", dot: "bg-red-400" },
};

interface SidebarProps {
  userName: string;
  roles: AppRole[];
}

export default function Sidebar({ userName, roles }: SidebarProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const visibleItems = NAV_ITEMS.filter((item) =>
    item.roles.some((r) => roles.includes(r))
  );

  const primaryRole = roles[0];
  const roleConfig = ROLE_CONFIG[primaryRole] ?? ROLE_CONFIG[AppRole.WAITER];

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="px-6 py-5 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-200">
            <UtensilsCrossed size={20} className="text-white" />
          </div>
          <div>
            <span className="font-bold text-lg text-slate-900 tracking-tight">GastroSuite</span>
            <p className="text-[10px] uppercase font-bold text-slate-400 tracking-widest">Premium POS</p>
          </div>
        </div>
      </div>

      {/* User info */}
      <div className="px-4 py-6">
        <div className="flex items-center gap-3 px-3 py-3 bg-slate-50 rounded-2xl border border-slate-100">
          <div className="w-10 h-10 rounded-xl bg-indigo-100 flex items-center justify-center text-indigo-600 text-sm font-bold flex-shrink-0">
            {userName.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-800 truncate">{userName}</p>
            <span className={`text-[10px] font-bold uppercase tracking-wider ${roleConfig.color.replace('/15', '')}`}>{roleConfig.label}</span>
          </div>
        </div>
      </div>

      {/* Nav items */}
      <nav className="flex-1 px-3 space-y-1 overflow-y-auto">
        <p className="px-4 mb-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Menú Principal</p>
        {visibleItems.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={clsx("gs-sidebar-link", { active: isActive })}
            >
              <span className={clsx("transition-colors", isActive ? "text-white" : "text-slate-400")}>
                {item.icon}
              </span>
              <span className="font-semibold">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Sign out */}
      <div className="px-3 py-6 mt-auto border-t border-slate-100">
        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="flex items-center gap-3 px-4 py-3 w-full rounded-xl text-sm font-bold text-rose-500 hover:bg-rose-50 transition-all duration-300"
        >
          <LogOut size={18} />
          Cerrar sesión
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden md:flex flex-col w-64 min-h-screen bg-white border-r border-slate-100 flex-shrink-0">
        <SidebarContent />
      </aside>

      {/* Mobile: hamburger button */}
      <button
        onClick={() => setMobileOpen(true)}
        className="md:hidden fixed top-4 left-4 z-50 w-12 h-12 rounded-2xl bg-white border border-slate-100 shadow-xl flex items-center justify-center text-slate-600 hover:text-indigo-600 transition-all"
        aria-label="Abrir menú"
      >
        <Menu size={24} />
      </button>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div
            className="absolute inset-0 bg-indigo-900/20 backdrop-blur-md"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 h-full bg-white flex flex-col gs-slide-up shadow-[20px_0_60px_-15px_rgba(0,0,0,0.1)]">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute top-6 right-6 w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center text-slate-400 hover:text-rose-500 transition-all"
            >
              <X size={20} />
            </button>
            <SidebarContent />
          </aside>
        </div>
      )}
    </>
  );
}
