import prisma from "@/infrastructure/db/prisma.client";
import { EstadoVenta } from "@prisma/client";

export class VentaRepository {
  async createFromPedido(pedidoId: number, processedBy: number) {
    // 1. Obtener los datos del pedido original
    const pedido = await prisma.pedidos.findUnique({
      where: { id: pedidoId },
      include: {
        detalle_pedido: true,
      },
    });

    if (!pedido) throw new Error("Pedido no encontrado");

    // 2. Crear la venta en una transacción junto con sus detalles
    return prisma.$transaction(async (tx) => {
      // Crear registro de venta principal
      const venta = await tx.ventas.create({
        data: {
          folio: `VTA-${Date.now()}`,
          empresa_id: pedido.empresa_id,
          sucursal_id: pedido.sucursal_id,
          cliente_id: pedido.cliente_id,
          usuario_id: pedido.usuario_id,
          subtotal: pedido.total, // Simplificación: total como subtotal si no hay desglose previo
          total: pedido.total,
          estado: "pendiente", // Se marcará como completada al registrar el pago
          created_by: processedBy,
        },
      });

      // Crear detalles de venta
      const detalles = pedido.detalle_pedido.map((item) => ({
        venta_id: venta.id,
        producto_id: item.producto_id,
        cantidad: item.cantidad,
        precio_unitario: item.precio,
        subtotal: item.subtotal,
        total_linea: item.subtotal,
        created_by: processedBy,
      }));

      await tx.detalle_venta.createMany({
        data: detalles,
      });

      return venta;
    });
  }

  async findById(id: number) {
    return prisma.ventas.findUnique({
      where: { id, deleted_at: null },
      include: {
        detalle_venta: {
          include: {
            productos: { select: { nombre: true } }
          }
        },
        clientes: { select: { nombre: true } },
        usuarios: { select: { nombre: true } }
      }
    });
  }
}

export const ventaRepository = new VentaRepository();
