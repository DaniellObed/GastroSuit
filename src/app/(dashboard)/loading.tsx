import React from "react";

export default function DashboardLoading() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center p-12 space-y-6 gs-fade-in">
      <div className="relative w-20 h-20">
        <div className="absolute inset-0 border-8 border-slate-100 rounded-full"></div>
        <div className="absolute inset-0 border-8 border-indigo-600 rounded-full border-t-transparent animate-spin"></div>
      </div>
      <div className="text-center space-y-2">
        <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest animate-pulse">
          Sincronizando Sistema
        </h3>
        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.15em]">
          GastroSuite está cargando tus datos...
        </p>
      </div>
    </div>
  );
}
