import { orderRepository, OrderFilters, CreateOrderData } from "@/infrastructure/repositories/order.repository";
import { notificationService } from "./notification.service";
import { EstadoPedido } from "@prisma/client";
import { ForbiddenError } from "@/domain/errors";

// Transiciones válidas de status por rol (Simple)
const STATUS_TRANSITIONS: Record<EstadoPedido, EstadoPedido[]> = {
  pendiente: ["completado", "cancelado"],
  completado: [],
  cancelado: [],
};

export class OrderService {
  async getOrders(filters: OrderFilters) {
    return orderRepository.findMany(filters);
  }

  async getOrderById(id: number) {
    return orderRepository.findById(id);
  }

  async createOrder(dto: any, userId: number, empresa_id: number, sucursal_id: number, cliente_id: number) {
    const data: CreateOrderData = {
      empresa_id: empresa_id,
      sucursal_id: sucursal_id,
      usuario_id: userId,
      cliente_id: cliente_id,
      mesa_id: dto.mesa_id,
      notas: dto.notas,
      items: dto.items,
    };
    return orderRepository.create(data);
  }

  async updateStatus(id: number, dto: { status: string }) {
    const order = await orderRepository.findById(id);
    const validTransitions = STATUS_TRANSITIONS[order.estado];

    if (!validTransitions.includes(dto.status as EstadoPedido)) {
      throw new ForbiddenError(
        `No se puede cambiar el estado de '${order.estado}' a '${dto.status}'`
      );
    }

    const updatedOrder = await orderRepository.updateStatus(id, dto.status as EstadoPedido);

    // Si la orden se marcó como completada, notificar al mesero
    if (dto.status === "completado" && updatedOrder.usuario_id) {
      try {
        await notificationService.sendOrderReadyNotification(
          updatedOrder.empresa_id,
          updatedOrder.sucursal_id,
          updatedOrder.usuario_id,
          updatedOrder.folio,
          updatedOrder.mesas?.numero || "N/A"
        );
      } catch (err) {
        console.error("Error sending notification:", err);
      }
    }

    return updatedOrder;
  }

  async cancelOrder(id: number) {
    return orderRepository.updateStatus(id, "cancelado");
  }

  async cancelItem(id: number) {
    return orderRepository.cancelOrderItem(id);
  }

  // Obtener órdenes (pendientes)
  async getPendingOrders(empresa_id: number, sucursal_id: number) {
    return orderRepository.findMany({
      empresa_id,
      sucursal_id,
      status: ["pendiente"],
      limit: 50,
    });
  }
}

export const orderService = new OrderService();
