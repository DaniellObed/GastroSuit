import { z } from "zod";

export const CreateReservationSchema = z.object({
  cliente_id: z.number().optional(),
  mesa_id: z.number().optional(),
  nombre_contacto: z.string().min(1, "El nombre de contacto es obligatorio"),
  telefono: z.string().optional(),
  email: z.string().email("Email inválido").optional().or(z.literal("")),
  fecha_hora: z.string().datetime({ message: "Formato de fecha inválido. Usa ISO8601" }),
  num_personas: z.number().min(1, "Debe ser al menos 1 persona"),
  estado: z.string().optional(),
  notas: z.string().optional(),
  origen: z.string().optional(),
});

export const UpdateReservationSchema = z.object({
  mesa_id: z.number().nullable().optional(),
  fecha_hora: z.string().datetime().optional(),
  num_personas: z.number().min(1).optional(),
  estado: z.string().optional(),
  notas: z.string().optional(),
});
