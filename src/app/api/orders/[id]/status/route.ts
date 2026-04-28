import { auth } from "@/infrastructure/auth/next-auth.config";
import { orderService } from "@/application/services/order.service";
import { UpdateOrderStatusSchema } from "@/application/dtos/order/order.dto";
import { handleApiError, apiSuccess } from "@/lib/errors/error-handler";
import { getSessionUser } from "@/lib/middleware/rbac.middleware";

// PATCH /api/orders/[id]/status
export const PATCH = auth(async (req: any, context: any) => {
  try {
    getSessionUser(req);
    const { id } = await context.params;
    const body = await req.json();
    const dto = UpdateOrderStatusSchema.parse(body);
    const order = await orderService.updateStatus(id, dto);
    return apiSuccess(order);
  } catch (err) {
    return handleApiError(err);
  }
});
