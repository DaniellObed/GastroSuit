import type { NextAuthConfig } from "next-auth";

// Configuración compatible con Edge Runtime (para el middleware)
export const authConfig = {
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  providers: [], // se inyectan en next-auth.config.ts
  callbacks: {
      async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.empresa_id = (user as any).empresa_id;
        token.roles = (user as any).roles;
        token.sucursal_id = (user as any).sucursal_id;
      } else {
        // Fallback para sesiones existentes durante la transición de nombres
        token.empresa_id = token.empresa_id ?? (token as any).tenantId;
        token.sucursal_id = token.sucursal_id ?? (token as any).branchIds;
        token.roles = token.roles ?? (token as any).roles;
      }
      return token;
    },
    async session({ session, token }) {
      if (token) {
        session.user.id = token.id as string;
        (session.user as any).empresa_id = token.empresa_id;
        (session.user as any).roles = token.roles;
        (session.user as any).sucursal_id = token.sucursal_id;
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
