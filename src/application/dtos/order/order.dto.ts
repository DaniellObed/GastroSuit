import { z } from "zod";

export const CreateOrderItemSchema = z.object({
  producto_id: z.number().int().positive(),
  cantidad: z.number().positive().max(1000),
  precio: z.number().positive(),
  notas: z.string().max(200).optional(),
});

export const CreateOrderSchema = z.object({
  cliente_id: z.number().int().positive(),
  mesa_id: z.number().int().positive(),
  notas: z.string().max(500).optional(),
  items: z.array(CreateOrderItemSchema).min(1, "El pedido debe tener al menos un producto"),
});

export const UpdateOrderStatusSchema = z.object({
  status: z.enum(["pendiente", "completado", "cancelado"]),
});

export type CreateOrderDTO = z.infer<typeof CreateOrderSchema>;
export type CreateOrderItemDTO = z.infer<typeof CreateOrderItemSchema>;
export type UpdateOrderStatusDTO = z.infer<typeof UpdateOrderStatusSchema>;
