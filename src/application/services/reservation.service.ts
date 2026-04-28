import { reservationRepository } from "@/infrastructure/repositories/reservation.repository";
import { CreateReservationSchema, UpdateReservationSchema } from "../dtos/reservation/reservation.dto";
import { ValidationError, AppError } from "@/domain/errors";
import prisma from "@/infrastructure/db/prisma.client";

export class ReservationService {
  async getReservations(empresa_id: number, sucursal_id: number, startDate?: Date, endDate?: Date) {
    return reservationRepository.getReservations(empresa_id, sucursal_id, startDate, endDate);
  }

  async createReservation(data: any, empresa_id: number, sucursal_id: number, usuario_id: number) {
    const parsed = CreateReservationSchema.safeParse(data);
    if (!parsed.success) {
      throw new ValidationError(parsed.error.flatten().fieldErrors as any);
    }

    const reservation = await reservationRepository.createReservation({
      ...parsed.data,
      fecha_hora: new Date(parsed.data.fecha_hora),
      empresa_id,
      sucursal_id,
      created_by: usuario_id,
    });

    // Al crear con mesa asignada → marcar como reservada en BD
    if (reservation.mesa_id) {
      try {
        await prisma.mesas.update({
          where: { id: reservation.mesa_id },
          data: { estado: "reservada" }
        });
      } catch (e) {
        console.error("[ReservationService] Error marcando mesa como reservada al crear:", e);
      }
    }

    return reservation;
  }

  async updateReservation(id: number, data: any, usuario_id: number, sucursal_id: number) {
    const parsed = UpdateReservationSchema.safeParse(data);
    if (!parsed.success) {
      throw new ValidationError(parsed.error.flatten().fieldErrors as any);
    }

    const currentState = await reservationRepository.getReservationById(id);

    if (currentState.sucursal_id !== sucursal_id) {
      throw new AppError("No autorizado para editar esta reservación de otra sucursal", 403);
    }

    const updateData: any = {
      ...parsed.data,
      updated_by: usuario_id,
    };

    if (parsed.data.fecha_hora) {
      updateData.fecha_hora = new Date(parsed.data.fecha_hora);
    }

    const updated = await reservationRepository.updateReservation(id, updateData);

    // ─── Sincronización de Mesa según transición de estado ───────────────────
    // REGLA: Solo dos eventos cambian el estado de la mesa desde reservaciones:
    //   1. en_curso (Marcar Llegada): mesa → "reservada" (clientes listos para orden)
    //   2. cancelada:                 mesa → "disponible" (si no tiene orden activa)
    //
    // "completada" (Finalizar) NO toca la mesa. La mesa la libera únicamente
    // el módulo de Caja al liquidar el pedido (order.repository.updateStatus).
    // ─────────────────────────────────────────────────────────────────────────
    try {
      const mesaId = updated.mesa_id || currentState.mesa_id;

      if (mesaId && parsed.data.estado) {

        if (parsed.data.estado === "en_curso") {
          // Clientes llegaron: activar mesa para que el mesero pueda tomar la orden
          await prisma.mesas.update({
            where: { id: mesaId },
            data: { estado: "reservada" }
          });

        } else if (parsed.data.estado === "cancelada") {
          // Reservación cancelada: liberar mesa si no hay pedidos activos abiertos
          const activeOrders = await prisma.pedidos.count({
            where: {
              mesa_id: mesaId,
              is_active: true,
              deleted_at: null,
              estado: { in: ["pendiente", "completado"] }
            }
          });
          if (activeOrders === 0) {
            await prisma.mesas.update({
              where: { id: mesaId },
              data: { estado: "disponible" }
            });
          }

        }
        // "completada" → NO se toca la mesa. El flujo de Caja la libera.
        // "confirmada"  → NO se toca la mesa. Solo es una confirmación de reserva.
      }
    } catch (syncError) {
      console.error("[ReservationService] Error sincronizando estado de mesa:", syncError);
    }

    return updated;
  }

  async cancelReservation(id: number, usuario_id: number, sucursal_id: number) {
    const currentState = await reservationRepository.getReservationById(id);
    if (currentState.sucursal_id !== sucursal_id) {
      throw new AppError("No autorizado para cancelar esta reservación de otra sucursal", 403);
    }

    const cancelled = await reservationRepository.softDeleteReservation(id, usuario_id);

    // Liberar la mesa solo si no tiene pedidos activos
    if (currentState.mesa_id) {
      try {
        const activeOrders = await prisma.pedidos.count({
          where: {
            mesa_id: currentState.mesa_id,
            is_active: true,
            deleted_at: null,
            estado: { in: ["pendiente", "completado"] }
          }
        });
        if (activeOrders === 0) {
          await prisma.mesas.update({
            where: { id: currentState.mesa_id },
            data: { estado: "disponible" }
          });
        }
      } catch (e) {
        console.error("[ReservationService] Error liberando mesa al cancelar:", e);
      }
    }

    return cancelled;
  }
}

export const reservationService = new ReservationService();
