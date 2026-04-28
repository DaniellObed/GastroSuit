import { auth } from "@/infrastructure/auth/next-auth.config";
import { orderService } from "@/application/services/order.service";
import { handleApiError, apiSuccess } from "@/lib/errors/error-handler";
import { getSessionUser } from "@/lib/middleware/rbac.middleware";

// POST /api/orders/items/[id]/cancel
export const POST = auth(async (req: any, context: any) => {
  try {
    getSessionUser(req); // RBAC básico
    const { id } = await context.params;
    await orderService.cancelItem(Number(id));
    return apiSuccess({ message: "Platillo cancelado correctamente" });
  } catch (err) {
    return handleApiError(err);
  }
});
