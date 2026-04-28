import { paymentRepository, CreatePaymentData } from "@/infrastructure/repositories/payment.repository";
import { orderRepository } from "@/infrastructure/repositories/order.repository";
import { ventaRepository } from "@/infrastructure/repositories/venta.repository";
import { ValidationError } from "@/domain/errors";
import { ProcessPaymentDTO } from "@/application/dtos/payment/payment.dto";

export class PaymentService {
  async processPayment(dto: any, processedBy: number = 1) {
    // 1. Obtener el pedido para verificar existencia y monto
    const order = await orderRepository.findById(Number(dto.orderId));
    const total = Number(order.total);

    // 2. Validar monto si es efectivo
    if (dto.method_id === 1 && dto.cashReceived !== undefined) {
      if (dto.cashReceived < total) {
        throw new ValidationError({
          cashReceived: [`El monto recibido ($${dto.cashReceived}) es menor al total ($${total})`],
        });
      }
    }

    // 3. Crear la VENTA a partir del pedido (Esto soluciona el 404 al crear el pago)
    const venta = await ventaRepository.createFromPedido(order.id, processedBy);

    // 4. Registrar el PAGO para la nueva venta
    const data: CreatePaymentData = {
      venta_id: venta.id,
      metodo_pago_id: Number(dto.method_id),
      monto: total,
      monto_recibido: dto.cashReceived,
      cambio: dto.cashReceived ? (Number(dto.cashReceived) - total) : 0,
      referencia: dto.reference,
      processedBy,
    };

    const payment = await paymentRepository.create(data);

    // 5. Marcar el pedido como LIQUIDADO para que desaparezca de caja (Caja)
    await orderRepository.updateStatus(order.id, "liquidado" as any);

    return payment;
  }
}

export const paymentService = new PaymentService();
