import { cashClosureRepository } from "@/infrastructure/repositories/cash-closure.repository";
import { reportService } from "./report.service";
import { ValidationError } from "@/domain/errors";

export class CashClosureService {
  async getActiveShift(empresa_id: number, sucursal_id: number) {
    const shift = await cashClosureRepository.findActive(sucursal_id);
    if (!shift) return null;

    const summary = await reportService.getShiftSummary(empresa_id, sucursal_id, shift.fecha_apertura);
    return {
      ...shift,
      summary
    };
  }

  async openShift(data: {
    empresa_id: number;
    sucursal_id: number;
    usuario_id: number;
    monto_apertura: number;
  }) {
    // Verificar si ya hay uno abierto
    const active = await cashClosureRepository.findActive(data.sucursal_id);
    if (active) throw new ValidationError({ general: ["Ya existe un turno abierto para esta sucursal."] });

    return cashClosureRepository.create(data);
  }

  async closeShift(id: number, monto_cierre: number, empresa_id: number, sucursal_id: number) {
    const shift = await prisma.caja_cortes.findUnique({ where: { id } });
    if (!shift || shift.fecha_cierre) throw new ValidationError({ general: ["El turno no es válido o ya fue cerrado."] });

    // Obtener resumen de ventas reales desde la apertura
    const summary = await reportService.getShiftSummary(empresa_id, sucursal_id, shift.fecha_apertura);

    return cashClosureRepository.close(id, {
      monto_cierre,
      monto_ventas: summary.totalVentas,
      monto_efectivo: summary.efectivo,
      monto_tarjeta: summary.tarjeta,
      monto_otros: summary.otros
    });
  }
}

// Nota: Importamos prisma directamente aquí para validaciones rápidas, 
// lo ideal sería pasarlo todo por el repositorio.
import prisma from "@/infrastructure/db/prisma.client";

export const cashClosureService = new CashClosureService();
