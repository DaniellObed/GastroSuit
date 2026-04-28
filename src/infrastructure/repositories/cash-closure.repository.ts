import prisma from "@/infrastructure/db/prisma.client";

export class CashClosureRepository {
  async findActive(sucursal_id: number) {
    return prisma.caja_cortes.findFirst({
      where: { sucursal_id, is_active: true, fecha_cierre: null },
      include: { usuarios: { select: { nombre: true } } }
    });
  }

  async create(data: {
    empresa_id: number;
    sucursal_id: number;
    usuario_id: number;
    monto_apertura: number;
  }) {
    return prisma.caja_cortes.create({
      data: {
        empresa_id: data.empresa_id,
        sucursal_id: data.sucursal_id,
        usuario_id: data.usuario_id,
        monto_apertura: data.monto_apertura,
        is_active: true
      }
    });
  }

  async close(id: number, data: {
    monto_cierre: number;
    monto_ventas: number;
    monto_efectivo: number;
    monto_tarjeta: number;
    monto_otros: number;
  }) {
    return prisma.caja_cortes.update({
      where: { id },
      data: {
        ...data,
        fecha_cierre: new Date(),
        is_active: false
      }
    });
  }
}

export const cashClosureRepository = new CashClosureRepository();
