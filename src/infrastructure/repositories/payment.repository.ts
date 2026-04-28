import prisma from "@/infrastructure/db/prisma.client";
import { NotFoundError, ConflictError } from "@/domain/errors";

export interface CreatePaymentData {
  venta_id: number;
  metodo_pago_id: number;
  monto: number;
  referencia?: string;
  monto_recibido?: number;
  cambio?: number;
  processedBy?: number;
}

export class PaymentRepository {
  async findByVentaId(venta_id: number) {
    return prisma.venta_metodos_pago.findFirst({ where: { venta_id } });
  }

  async create(data: CreatePaymentData) {
    // Verificar que la venta existe
    const venta = await prisma.ventas.findFirst({
      where: { id: data.venta_id, deleted_at: null },
    });
    if (!venta) throw new NotFoundError("Venta", data.venta_id.toString());

    const existing = await this.findByVentaId(data.venta_id);
    if (existing) throw new ConflictError("Esta venta ya tiene un pago registrado");

    const [payment] = await prisma.$transaction([
      prisma.venta_metodos_pago.create({
        data: {
          venta_id: data.venta_id,
          metodo_pago_id: data.metodo_pago_id,
          monto: data.monto,
          monto_recibido: data.monto_recibido,
          cambio: data.cambio,
          referencia: data.referencia,
          created_by: data.processedBy || 1,
        },
      }),
      prisma.ventas.update({
        where: { id: data.venta_id },
        data: { estado: "completada" },
      }),
    ]);

    return payment;
  }
}

export const paymentRepository = new PaymentRepository();
