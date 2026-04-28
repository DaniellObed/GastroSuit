"use client";

import React from "react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "rectangle" | "circle" | "text" | "card";
}

export default function Skeleton({ className, variant = "rectangle", ...props }: SkeletonProps) {
  const variants = {
    rectangle: "rounded-xl",
    circle: "rounded-full",
    text: "rounded-md h-4 w-3/4",
    card: "rounded-3xl h-32 w-full",
  };

  return (
    <div
      className={cn(
        "animate-pulse bg-gradient-to-r from-slate-100 via-slate-50 to-slate-100 bg-[length:400%_100%]",
        variants[variant],
        className
      )}
      style={{
        animation: "shimmer 2s infinite linear",
      }}
      {...props}
    />
  );
}

// Nota: El keyframe para shimmer se debe añadir en globals.css para mayor eficiencia
