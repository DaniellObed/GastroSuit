import { auth } from "@/infrastructure/auth/next-auth.config";
import { orderService } from "@/application/services/order.service";
import { UpdateOrderStatusSchema } from "@/application/dtos/order/order.dto";
import { handleApiError, apiSuccess } from "@/lib/errors/error-handler";
import { getSessionUser } from "@/lib/middleware/rbac.middleware";

// GET /api/orders/[id]
export const GET = auth(async (req: any, context: any) => {
  try {
    getSessionUser(req);
    const { id } = await context.params;
    const order = await orderService.getOrderById(Number(id));
    return apiSuccess(order);
  } catch (err) {
    return handleApiError(err);
  }
});

// PATCH /api/orders/[id] — actualizar campos de la orden
export const PATCH = auth(async (req: any, context: any) => {
  try {
    getSessionUser(req);
    const { id } = await context.params;
    const body = await req.json();
    const dto = UpdateOrderStatusSchema.parse(body);
    const order = await orderService.updateStatus(Number(id), dto);
    return apiSuccess(order);
  } catch (err) {
    return handleApiError(err);
  }
});
