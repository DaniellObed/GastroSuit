import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { userRepository } from "@/infrastructure/repositories/user.repository";
import { LoginSchema } from "@/application/dtos/auth/login.dto";
import { AppRole } from "@/domain/enums";
import { authConfig } from "./auth.config";

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Contraseña", type: "password" },
      },
      async authorize(credentials) {
        const parsed = LoginSchema.safeParse(credentials);
        if (!parsed.success) return null;

        const { email, password } = parsed.data;

        const user = await userRepository.findByEmail(email);
        if (!user || user.is_active === false || user.deleted_at) return null;

        const validPassword = await userRepository.verifyPassword(
          password,
          user.password_hash
        );
        if (!validPassword) return null;

        const mapRole = (dbName: string): AppRole => {
          const name = dbName.toLowerCase();
          if (name.includes("super")) return AppRole.SUPER_ADMIN;
          if (name.includes("admin")) return AppRole.ADMIN;
          if (name.includes("gerent") || name.includes("manager")) return AppRole.MANAGER;
          if (name.includes("contad") || name.includes("account")) return AppRole.ACCOUNTANT;
          if (name.includes("cajero")) return AppRole.CASHIER;
          if (name.includes("cocin")) return AppRole.KITCHEN;
          if (name.includes("mesero")) return AppRole.WAITER;
          return AppRole.WAITER; // Default a mesero si no coincide
        };

        const roles = [mapRole(user.cat_roles.nombre)];
        
        return {
          id: user.id.toString(),
          email: user.email,
          name: `${user.nombre} ${user.apellido_paterno} ${user.apellido_materno}`.trim(),
          empresa_id: user.empresa_id,
          sucursal_id: user.sucursal_id,
          roles,
        };
      },
    }),
  ],
});
