import prisma from "@/infrastructure/db/prisma.client";

export interface CreateNotificationData {
  empresa_id: number;
  sucursal_id: number;
  usuario_id?: number | null;
  titulo: string;
  mensaje: string;
  tipo?: string;
  link?: string | null;
}

export class NotificationRepository {
  async create(data: CreateNotificationData) {
    return prisma.notificaciones.create({
      data: {
        empresa_id: data.empresa_id,
        sucursal_id: data.sucursal_id,
        usuario_id: data.usuario_id,
        titulo: data.titulo,
        mensaje: data.mensaje,
        tipo: data.tipo || "info",
        link: data.link,
      },
    });
  }

  async findUnreadByUserId(empresa_id: number, sucursal_id: number, usuario_id: number) {
    return prisma.notificaciones.findMany({
      where: {
        empresa_id,
        sucursal_id,
        OR: [
          { usuario_id: usuario_id },
          { usuario_id: null }
        ],
        leido: false,
      },
      orderBy: { created_at: "desc" },
      take: 10,
    });
  }

  async markAsRead(id: number) {
    return prisma.notificaciones.update({
      where: { id },
      data: { leido: true },
    });
  }

  async markAllAsRead(empresa_id: number, sucursal_id: number, usuario_id: number) {
    return prisma.notificaciones.updateMany({
      where: {
        empresa_id,
        sucursal_id,
        usuario_id,
        leido: false,
      },
      data: { leido: true },
    });
  }
}

export const notificationRepository = new NotificationRepository();
