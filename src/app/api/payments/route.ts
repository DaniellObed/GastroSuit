import { auth } from "@/infrastructure/auth/next-auth.config";
import { paymentService } from "@/application/services/payment.service";
import { ProcessPaymentSchema } from "@/application/dtos/payment/payment.dto";
import { handleApiError, apiSuccess } from "@/lib/errors/error-handler";
import { getSessionUser } from "@/lib/middleware/rbac.middleware";

// POST /api/payments
export const POST = auth(async (req: any) => {
  try {
    const user = getSessionUser(req);
    const body = await req.json();
    const dto = ProcessPaymentSchema.parse(body);
    const payment = await paymentService.processPayment(dto, Number(user.id));
    return apiSuccess(payment, 201);
  } catch (err) {
    return handleApiError(err);
  }
});
