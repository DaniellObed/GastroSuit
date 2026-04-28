import { notificationRepository, CreateNotificationData } from "@/infrastructure/repositories/notification.repository";

export class NotificationService {
  async sendOrderReadyNotification(
    empresa_id: number, 
    sucursal_id: number, 
    waiter_id: number, 
    orderFolio: string, 
    tableName: string
  ) {
    return notificationRepository.create({
      empresa_id,
      sucursal_id,
      usuario_id: waiter_id,
      titulo: "¡Orden Lista!",
      mensaje: `La orden ${orderFolio} de la mesa ${tableName} ya está lista para servir.`,
      tipo: "success",
      link: "/orders",
    });
  }

  async getLatestNotifications(empresa_id: number, sucursal_id: number, usuario_id: number) {
    return notificationRepository.findUnreadByUserId(empresa_id, sucursal_id, usuario_id);
  }

  async markRead(id: number) {
    return notificationRepository.markAsRead(id);
  }

  async markAllRead(empresa_id: number, sucursal_id: number, usuario_id: number) {
    return notificationRepository.markAllAsRead(empresa_id, sucursal_id, usuario_id);
  }
}

export const notificationService = new NotificationService();
