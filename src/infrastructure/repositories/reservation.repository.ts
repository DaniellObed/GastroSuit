import prisma from "@/infrastructure/db/prisma.client";
import { NotFoundError, ValidationError } from "@/domain/errors";

export class ReservationRepository {
  async getReservations(empresa_id: number, sucursal_id: number, startDate?: Date, endDate?: Date) {
    return prisma.reservaciones.findMany({
      where: {
        empresa_id,
        sucursal_id,
        is_active: true,
        deleted_at: null,
        ...(startDate && endDate ? {
          fecha_hora: {
            gte: startDate,
            lte: endDate,
          }
        } : {})
      },
      orderBy: { fecha_hora: "asc" },
      include: {
        mesas: true,
        clientes: true,
      }
    });
  }

  async getReservationById(id: number) {
    const res = await prisma.reservaciones.findFirst({
      where: { id, is_active: true, deleted_at: null },
      include: { mesas: true, clientes: true },
    });
    if (!res) throw new NotFoundError("Reservacion", id.toString());
    return res;
  }

  async createReservation(data: {
    empresa_id: number;
    sucursal_id: number;
    cliente_id?: number;
    mesa_id?: number;
    nombre_contacto: string;
    telefono?: string;
    email?: string;
    fecha_hora: Date;
    num_personas: number;
    estado?: string;
    notas?: string;
    origen?: string;
    created_by: number;
  }) {
    // Si asignan mesa desde la creación, validamos
    if (data.mesa_id) {
      await this.validateTableAvailability(data.mesa_id, data.fecha_hora);
    }

    return prisma.reservaciones.create({
      data: {
        ...data,
        estado: data.estado || "pendiente"
      },
      include: {
        mesas: true,
        clientes: true,
      }
    });
  }

  async updateReservation(id: number, data: Partial<{
    mesa_id: number | null;
    fecha_hora: Date;
    num_personas: number;
    estado: string;
    notas: string;
    updated_by: number;
  }>) {
    const current = await this.getReservationById(id);

    // Si cambian la mesa o la hora y la mesa, validar disponibilidad
    if (
      (data.mesa_id && data.mesa_id !== current.mesa_id) || 
      (data.fecha_hora && data.mesa_id)
    ) {
      const mesaToCheck = data.mesa_id || current.mesa_id;
      const fechaToCheck = data.fecha_hora || current.fecha_hora;
      if (mesaToCheck) {
        await this.validateTableAvailability(mesaToCheck, fechaToCheck, id);
      }
    }

    return prisma.reservaciones.update({
      where: { id },
      data,
      include: {
        mesas: true,
        clientes: true,
      }
    });
  }

  async softDeleteReservation(id: number, deleted_by: number) {
    return prisma.reservaciones.update({
      where: { id },
      data: {
        is_active: false,
        deleted_at: new Date(),
        deleted_by,
        estado: "cancelada"
      }
    });
  }

  private async validateTableAvailability(mesa_id: number, fecha_hora: Date, excludeReservationId?: number) {
    // Si la mesa se reserva un día, queda bloqueada para ese día completo
    const startRange = new Date(fecha_hora);
    startRange.setHours(0, 0, 0, 0);
    const endRange = new Date(startRange);
    endRange.setDate(endRange.getDate() + 1);

    const conflicting = await prisma.reservaciones.findFirst({
      where: {
        mesa_id,
        is_active: true,
        deleted_at: null,
        estado: {
          in: ["pendiente", "confirmada", "en_curso"]
        },
        fecha_hora: {
          gte: startRange,
          lt: endRange
        },
        ...(excludeReservationId ? { id: { not: excludeReservationId } } : {})
      }
    });

    if (conflicting) {
      throw new ValidationError({
        mesa_id: [`La mesa ya está ocupada o reservada para el día ${startRange.toLocaleDateString()} a las ${conflicting.fecha_hora.toLocaleTimeString()}`]
      });
    }
  }
}

export const reservationRepository = new ReservationRepository();
