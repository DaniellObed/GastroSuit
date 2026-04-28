import prisma from "@/infrastructure/db/prisma.client";

export class TableRepository {
  async findBySucursal(sucursal_id: number) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    return prisma.mesas.findMany({
      where: { sucursal_id, deleted_at: null },
      include: {
        reservaciones: {
          where: {
            is_active: true,
            deleted_at: null,
            estado: {
              in: ["pendiente", "confirmada", "en_curso"]
            },
            fecha_hora: {
              gte: today
            }
          },
          orderBy: { fecha_hora: 'asc' }
        },
        pedidos: {
          where: {
            is_active: true,
            deleted_at: null,
            estado: {
              in: ["pendiente", "completado"] // No liquidado ni cancelado
            },
            created_at: {
              gte: today
            }
          }
        }
      },
      orderBy: [
        { piso: 'asc' },
        { numero: 'asc' }
      ]
    });
  }

  async findByEmpresa(empresa_id: number) {
    return prisma.mesas.findMany({
      where: { empresa_id, deleted_at: null },
      include: { sucursales: true },
      orderBy: [
        { sucursal_id: 'asc' },
        { piso: 'asc' },
        { numero: 'asc' }
      ]
    });
  }

  async findById(id: number) {
    return prisma.mesas.findUnique({
      where: { id }
    });
  }

  async create(data: {
    empresa_id: number;
    sucursal_id: number;
    numero: string;
    piso: string;
    capacidad?: number;
    created_by: number;
  }) {
    return prisma.mesas.create({
      data
    });
  }

  async update(id: number, data: {
    numero?: string;
    piso?: string;
    capacidad?: number;
    is_active?: boolean;
    updated_by: number;
  }) {
    return prisma.mesas.update({
      where: { id },
      data: {
        ...data,
        updated_at: new Date()
      }
    });
  }

  async softDelete(id: number, deleted_by: number) {
    return prisma.mesas.update({
      where: { id },
      data: {
        deleted_at: new Date(),
        deleted_by
      }
    });
  }
}

export const tableRepository = new TableRepository();
