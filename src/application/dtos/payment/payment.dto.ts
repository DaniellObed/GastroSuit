import { z } from "zod";

export const ProcessPaymentSchema = z.object({
  orderId: z.number().int().positive(),
  method_id: z.number().int().positive(),
  cashReceived: z.number().positive().optional(),
  reference: z.string().max(100).optional(),
});

export type ProcessPaymentDTO = z.infer<typeof ProcessPaymentSchema>;
