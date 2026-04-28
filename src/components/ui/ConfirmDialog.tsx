"use client";

import { AlertCircle, X } from "lucide-react";
import Button from "./Button";
import clsx from "clsx";

interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmText?: string;
  cancelText?: string;
  variant?: "danger" | "warning" | "info";
}

export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmText = "Confirmar",
  cancelText = "Cancelar",
  variant = "warning"
}: ConfirmDialogProps) {
  if (!isOpen) return null;

  const themes = {
    danger: {
      bg: "bg-rose-50",
      iconBox: "bg-rose-100 text-rose-600",
      btn: "danger" as const
    },
    warning: {
      bg: "bg-amber-50",
      iconBox: "bg-amber-100 text-amber-600",
      btn: "danger" as const
    },
    info: {
      bg: "bg-indigo-50",
      iconBox: "bg-indigo-100 text-indigo-600",
      btn: "primary" as const
    }
  };

  const theme = themes[variant];

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 gs-fade-in">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" 
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="relative bg-white rounded-[2.5rem] w-full max-w-sm overflow-hidden shadow-2xl gs-slide-up">
        {/* Top visual accent */}
        <div className={clsx("h-2 w-full", 
          variant === "danger" ? "bg-rose-500" : 
          variant === "warning" ? "bg-amber-500" : "bg-indigo-500"
        )} />
        
        <div className="p-8">
          <button 
            onClick={onClose}
            className="absolute top-6 right-6 p-2 text-slate-300 hover:text-slate-600 hover:bg-slate-50 rounded-full transition-all"
          >
            <X size={20} />
          </button>

          <div className="flex flex-col items-center text-center">
            <div className={clsx("w-16 h-16 rounded-2xl flex items-center justify-center mb-6", theme.iconBox)}>
               <AlertCircle size={32} />
            </div>
            
            <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight mb-2">
              {title}
            </h3>
            <p className="text-sm text-slate-500 font-medium leading-relaxed mb-8 px-2">
              {description}
            </p>

            <div className="flex gap-3 w-full">
              <Button 
                variant="secondary" 
                onClick={onClose}
                className="flex-1 h-12 rounded-xl text-xs font-bold uppercase"
              >
                {cancelText}
              </Button>
              <Button 
                variant={theme.btn}
                onClick={onConfirm}
                className="flex-[1.5] h-12 rounded-2xl text-xs font-black uppercase shadow-lg"
              >
                {confirmText}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
