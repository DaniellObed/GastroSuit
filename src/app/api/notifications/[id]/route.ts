import { auth } from "@/infrastructure/auth/next-auth.config";
import { notificationService } from "@/application/services/notification.service";
import { handleApiError, apiSuccess } from "@/lib/errors/error-handler";

// PATCH /api/notifications/[id]
export const PATCH = auth(async (req: any, context: any) => {
  try {
    const { id } = await context.params;
    await notificationService.markRead(Number(id));
    return apiSuccess({ success: true });
  } catch (err) {
    return handleApiError(err);
  }
});
