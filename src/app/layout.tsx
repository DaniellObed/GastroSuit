import type { Metadata } from "next";
import "./globals.css";
import Providers from "@/components/Providers";

export const metadata: Metadata = {
  title: {
    default: "GastroSuite — POS para Restaurantes",
    template: "%s | GastroSuite",
  },
  description: "Sistema de gestión integral para restaurantes. POS multi-sucursal, control de órdenes, cocina digital y reportes en tiempo real.",
  keywords: ["POS", "restaurante", "sistema", "gestión", "órdenes", "cocina"],
};

import { Toaster } from "sonner";
import NextTopLoader from "nextjs-toploader";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body className="antialiased" suppressHydrationWarning>
        <NextTopLoader 
          color="#6366f1" 
          initialPosition={0.08}
          crawlSpeed={200}
          height={3}
          crawl={true}
          showSpinner={false}
          easing="ease"
          speed={200}
          shadow="0 0 10px #6366f1,0 0 5px #6366f1"
        />
        <Providers>
          {children}
          <Toaster position="top-right" richColors closeButton />
        </Providers>
      </body>
    </html>
  );
}
