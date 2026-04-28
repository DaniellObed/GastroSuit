import { EstadoPedido, Prisma } from "@prisma/client";
import prisma from "@/infrastructure/db/prisma.client";
import { NotFoundError } from "@/domain/errors";

export interface CreateOrderData {
  empresa_id: number;
  sucursal_id: number;
  usuario_id: number;
  cliente_id: number;
  mesa_id: number;
  notas?: string;
  items: {
    producto_id: number;
    cantidad: number;
    precio: number;
    notas?: string;
  }[];
}

export interface OrderFilters {
  empresa_id: number;
  sucursal_id?: number | null;
  status?: EstadoPedido | EstadoPedido[];
  from?: Date;
  to?: Date;
  page?: number;
  limit?: number;
}

const pedidoInclude = {
  usuarios: { select: { id: true, nombre: true } },
  mesas: { select: { numero: true } },
  detalle_pedido: {
    include: {
      productos: { select: { id: true, nombre: true } },
    },
  },
} satisfies Prisma.pedidosInclude;

export class OrderRepository {
  async findById(id: number) {
    const order = await prisma.pedidos.findFirst({
      where: { id, deleted_at: null },
      include: pedidoInclude,
    });
    if (!order) throw new NotFoundError("Pedido", id.toString());
    return order;
  }

  async findMany(filters: OrderFilters) {
    const {
      empresa_id,
      sucursal_id,
      status,
      from,
      to,
      page = 1,
      limit = 20,
    } = filters;

    const where: Prisma.pedidosWhereInput = {
      empresa_id,
      ...(sucursal_id && { sucursal_id }),
      deleted_at: null,
      ...(status && {
        estado: Array.isArray(status) ? { in: status } : status,
      }),
      ...(from || to
        ? {
            created_at: {
              ...(from && { gte: from }),
              ...(to && { lte: to }),
            },
          }
        : {}),
    };

    const [total, orders] = await Promise.all([
      prisma.pedidos.count({ where }),
      prisma.pedidos.findMany({
        where,
        include: pedidoInclude,
        orderBy: { created_at: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return { orders, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async create(data: CreateOrderData) {
    const total = data.items.reduce(
      (sum, item) => sum + item.precio * item.cantidad,
      0
    );

    return prisma.$transaction(async (tx) => {
      // 1. Validar disponibilidad y ocupar la mesa
      if (data.mesa_id) {
        const mesa = await tx.mesas.findUnique({ where: { id: data.mesa_id } });
        if (!mesa) throw new NotFoundError("Mesa", data.mesa_id.toString());

        // Bloquear solo si ya está OCUPADA (tiene una orden de otra mesa activa)
        // Las mesas en estado 'reservada' son clientes con reserva que ya llegaron:
        // se les puede —y debe— tomar la orden.
        if (mesa.estado === "ocupada") {
          throw new Error("La mesa ya tiene una orden activa abierta. Finaliza el cobro antes de tomar una nueva orden.");
        }

        // Pasar la mesa a 'ocupada' en BD al crear la orden
        await tx.mesas.update({
          where: { id: data.mesa_id },
          data: { estado: "ocupada" }
        });
      }

      // 2. Crear pedido
      return tx.pedidos.create({
        data: {
          folio: `PED-${Date.now()}`,
          empresa_id: data.empresa_id,
          sucursal_id: data.sucursal_id,
          usuario_id: data.usuario_id,
          cliente_id: data.cliente_id,
          mesa_id: data.mesa_id,
          total,
          estado: "pendiente",
          notas: data.notas,
          created_by: data.usuario_id,
          detalle_pedido: {
            create: data.items.map((item) => ({
              producto_id: item.producto_id,
              cantidad: item.cantidad,
              precio: item.precio,
              subtotal: item.precio * item.cantidad,
              notas: item.notas,
              created_by: data.usuario_id,
            })),
          },
        },
        include: pedidoInclude,
      });
    });
  }

  async updateStatus(id: number, status: EstadoPedido) {
    return prisma.$transaction(async (tx) => {
      const order = await tx.pedidos.findFirst({
        where: { id, deleted_at: null },
      });
      if (!order) throw new NotFoundError("Pedido", id.toString());

      const updatedOrder = await tx.pedidos.update({
        where: { id },
        data: { estado: status },
        include: pedidoInclude,
      });

      // Si la orden pasa a un estado terminal, liberamos la mesa
      if ((status === 'liquidado' || status === 'cancelado') && order.mesa_id) {
        // Verificar si queda algún otro pedido vivo en esa misma mesa (empalme intencional)
        const activeOrdersCount = await tx.pedidos.count({
          where: {
            mesa_id: order.mesa_id,
            estado: { in: ['pendiente', 'completado'] }, // No terminados
            id: { not: id } // menos este
          }
        });

        if (activeOrdersCount === 0) {
          await tx.mesas.update({
            where: { id: order.mesa_id },
            data: { estado: 'disponible' }
          });
        }
      }

      return updatedOrder;
    });
  }

  async cancelOrderItem(id: number) {
    const item = await prisma.detalle_pedido.findUnique({
       where: { id },
       select: { subtotal: true, pedido_id: true }
    });
    if (!item) throw new Error("Item no encontrado");

    return prisma.$transaction([
      prisma.detalle_pedido.update({
        where: { id },
        data: { estado: "cancelado" }
      }),
      prisma.pedidos.update({
        where: { id: item.pedido_id },
        data: { 
          total: { decrement: item.subtotal }
        }
      })
    ]);
  }

  async softDelete(id: number) {
    return prisma.pedidos.update({
      where: { id },
      data: { deleted_at: new Date() },
    });
  }
}

export const orderRepository = new OrderRepository();
