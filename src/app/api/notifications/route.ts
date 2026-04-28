import { auth } from "@/infrastructure/auth/next-auth.config";
import { notificationService } from "@/application/services/notification.service";
import { handleApiError, apiSuccess } from "@/lib/errors/error-handler";
import { getSessionUser } from "@/lib/middleware/rbac.middleware";

// GET /api/notifications
export const GET = auth(async (req: any) => {
  try {
    const user = getSessionUser(req);
    if (!user.empresa_id || !user.sucursal_id) return apiSuccess([]);

    const notifications = await notificationService.getLatestNotifications(
      user.empresa_id,
      user.sucursal_id,
      Number(user.id)
    );
    return apiSuccess(notifications);
  } catch (err) {
    return handleApiError(err);
  }
});

// PATCH /api/notifications (Marcar todas como leídas)
export const PATCH = auth(async (req: any) => {
  try {
    const user = getSessionUser(req);
    if (!user.empresa_id || !user.sucursal_id) return apiSuccess({ count: 0 });

    await notificationService.markAllRead(
      user.empresa_id,
      user.sucursal_id,
      Number(user.id)
    );
    return apiSuccess({ success: true });
  } catch (err) {
    return handleApiError(err);
  }
});
