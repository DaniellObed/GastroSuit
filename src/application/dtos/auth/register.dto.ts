import { z } from "zod";

export const RegisterSchema = z.object({
  restaurantName: z.string().min(2, "El nombre del restaurante es muy corto"),
  userName: z.string().min(2, "Tu nombre es muy corto"),
  email: z.string().email("Email inválido"),
  password: z.string().min(6, "Contraseña mínima de 6 caracteres"),
});

export type RegisterDTO = z.infer<typeof RegisterSchema>;
