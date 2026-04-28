import prisma from "@/infrastructure/db/prisma.client";
import { startOfDay, endOfDay, startOfWeek, endOfWeek, startOfMonth, endOfMonth } from "date-fns";
import { companyRepository } from "@/infrastructure/repositories/company.repository";
import { userRepository } from "@/infrastructure/repositories/user.repository";

export type ReportPeriod = "today" | "week" | "month";

export class ReportService {
  private getPeriodRange(period: ReportPeriod) {
    const now = new Date();
    switch (period) {
      case "today":
        return { from: startOfDay(now), to: endOfDay(now) };
      case "week":
        return { from: startOfWeek(now, { weekStartsOn: 1 }), to: endOfWeek(now, { weekStartsOn: 1 }) };
      case "month":
        return { from: startOfMonth(now), to: endOfMonth(now) };
    }
  }

  async getDashboardStats(empresa_id: number, sucursal_id: number, period: ReportPeriod = "today") {
    const { from, to } = this.getPeriodRange(period);

    const [
      recentOrders,
      recentSales,
      totalRevenue,
      completedOrders,
      totalTransactions,
      company,
      activeOperators,
      paymentBreakdown,
      cancelledOrdersCount,
    ] = await Promise.all([
      // Comandas recientes (pendientes o completadas pero no liquidadas)
      prisma.pedidos.findMany({
        where: { 
          empresa_id, 
          sucursal_id, 
          deleted_at: null, 
          estado: { in: ["pendiente", "completado"] },
          created_at: { gte: from, lte: to } 
        },
        include: {
          usuarios: { select: { nombre: true } },
          mesas: { select: { numero: true } },
        },
        orderBy: { created_at: "desc" },
        take: 5,
      }),
      // Ventas recientes (liquidadas)
      prisma.pedidos.findMany({
        where: { 
          empresa_id, 
          sucursal_id, 
          deleted_at: null, 
          estado: "liquidado",
          created_at: { gte: from, lte: to } 
        },
        include: {
          usuarios: { select: { nombre: true } },
          mesas: { select: { numero: true } },
        },
        orderBy: { updated_at: "desc" },
        take: 5,
      }),
      // Ingresos totales del período (usando ventas)
      prisma.ventas.aggregate({
        where: {
          empresa_id,
          sucursal_id,
          deleted_at: null,
          created_at: { gte: from, lte: to },
          estado: "completada",
        },
        _sum: { total: true },
      }),
      // Órdenes listas para cobrar
      prisma.pedidos.count({
        where: {
          empresa_id,
          sucursal_id,
          deleted_at: null,
          estado: "completado",
          created_at: { gte: from, lte: to },
        },
      }),
      // Total de transacciones (usando ventas completadas)
      prisma.ventas.count({
        where: {
          empresa_id,
          sucursal_id,
          deleted_at: null,
          estado: "completada",
          created_at: { gte: from, lte: to },
        },
      }),
      // Datos de la empresa
      companyRepository.findById(empresa_id),
      // Conteo de operadores
      userRepository.countActiveByTenant(empresa_id, sucursal_id),
      // Desglose por método de pago
      prisma.venta_metodos_pago.groupBy({
        by: ['metodo_pago_id'],
        where: {
          ventas: {
            empresa_id,
            sucursal_id,
            deleted_at: null,
            created_at: { gte: from, lte: to },
            estado: "completada",
          }
        },
        _sum: { monto: true },
        _count: { id: true },
      }),
      // Conteo de pedidos cancelados
      prisma.pedidos.count({
        where: { empresa_id, sucursal_id, deleted_at: null, estado: "cancelado", created_at: { gte: from, lte: to } }
      })
    ]);

    const efectivo = Number(paymentBreakdown.find(p => p.metodo_pago_id === 1)?._sum.monto ?? 0);
    const efectivoCount = Number(paymentBreakdown.find(p => p.metodo_pago_id === 1)?._count.id ?? 0);
    
    const tarjeta = Number(paymentBreakdown.find(p => p.metodo_pago_id === 2)?._sum.monto ?? 0);
    const tarjetaCount = Number(paymentBreakdown.find(p => p.metodo_pago_id === 2)?._count.id ?? 0);

    const digital = Number(paymentBreakdown.reduce((acc, p) => 
      (p.metodo_pago_id !== 1 && p.metodo_pago_id !== 2) ? acc + Number(p._sum.monto) : acc
    , 0));
    const digitalCount = Number(paymentBreakdown.reduce((acc, p) => 
      (p.metodo_pago_id !== 1 && p.metodo_pago_id !== 2) ? acc + Number(p._count.id) : acc
    , 0));

    const totalRevenueNum = Number(totalRevenue._sum.total ?? 0);
    const avgTicket = totalTransactions > 0 ? totalRevenueNum / totalTransactions : 0;

    return {
      period,
      revenue: totalRevenueNum,
      completedOrders,
      totalTransactions,
      avgTicket: Math.round(avgTicket * 100) / 100,
      recentOrders,
      recentSales,
      paymentDistribution: {
        efectivo,
        efectivoCount,
        tarjeta,
        tarjetaCount,
        digital,
        digitalCount
      },
      companyName: company?.nombre || `Empresa #${empresa_id}`,
      activeOperators,
      cancelledOrdersCount,
    };
  }

  async getCashierSummary(empresa_id: number, sucursal_id: number, date: Date = new Date()) {
    const from = startOfDay(date);
    const to = endOfDay(date);

    const payments = await prisma.venta_metodos_pago.findMany({
      where: {
        ventas: { empresa_id, sucursal_id, deleted_at: null },
        created_at: { gte: from, lte: to },
      },
      include: {
        ventas: {
          include: {
            usuarios: { select: { nombre: true } },
          },
        },
        cat_metodos_pago: true,
      },
    });

    const byMethod = payments.reduce(
      (acc, p) => {
        const method = p.cat_metodos_pago.nombre;
        acc[method] = (acc[method] ?? 0) + Number(p.monto);
        return acc;
      },
      {} as Record<string, number>
    );

    const totalCash = byMethod["EFECTIVO"] ?? 0;
    const totalCard = byMethod["TARJETA"] ?? 0;
    const grandTotal = Object.values(byMethod).reduce((a, b) => a + b, 0);

    return {
      date,
      payments,
      byMethod,
      totalCash,
      totalCard,
      grandTotal,
      count: payments.length,
    };
  }

  async getShiftSummary(empresa_id: number, sucursal_id: number, from: Date) {
    const to = new Date();

    const [salesAggregate, paymentBreakdown] = await Promise.all([
      prisma.ventas.aggregate({
        where: {
          empresa_id,
          sucursal_id,
          deleted_at: null,
          created_at: { gte: from, lte: to },
          estado: "completada",
        },
        _sum: { total: true },
        _count: { id: true },
      }),
      prisma.venta_metodos_pago.groupBy({
        by: ['metodo_pago_id'],
        where: {
          ventas: {
            empresa_id,
            sucursal_id,
            deleted_at: null,
            created_at: { gte: from, lte: to },
            estado: "completada",
          }
        },
        _sum: { monto: true }
      })
    ]);

    // Mapeo simple de IDs de métodos (según cat_metodos_pago)
    // 1: Efectivo, 2: Tarjeta, Resto: Otros
    const efectivo = Number(paymentBreakdown.find(p => p.metodo_pago_id === 1)?._sum.monto ?? 0);
    const tarjeta = Number(paymentBreakdown.find(p => p.metodo_pago_id === 2)?._sum.monto ?? 0);
    const transferencia = Number(paymentBreakdown.find(p => p.metodo_pago_id === 3)?._sum.monto ?? 0);
    const otros = Number(paymentBreakdown.reduce((acc, p) => 
      (p.metodo_pago_id > 3) ? acc + Number(p._sum.monto) : acc
    , 0));

    return {
      totalVentas: Number(salesAggregate._sum.total ?? 0),
      count: salesAggregate._count.id,
      efectivo,
      tarjeta,
      transferencia,
      otros
    };
  }
}

export const reportService = new ReportService();
