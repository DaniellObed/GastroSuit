
import { z } from "zod";

export const CreateCompanySchema = z.object({
  nombre: z.string().min(3, "El nombre debe tener al menos 3 caracteres"),
  email: z.string().email("Email inválido").optional().nullable(),
  telefono: z.string().optional().nullable(),
  direccion: z.string().optional().nullable(),
  plan_id: z.number().default(1),
  rfc: z.string().max(13).optional().nullable(),
  razon_social: z.string().optional().nullable(),
});

export const UpdateCompanySchema = CreateCompanySchema.partial();
