import { auth } from "@/infrastructure/auth/next-auth.config";
import { reportService } from "@/application/services/report.service";
import { handleApiError, apiSuccess } from "@/lib/errors/error-handler";
import { getSessionUser } from "@/lib/middleware/rbac.middleware";
import { UnauthorizedError } from "@/domain/errors";

// GET /api/reports?branchId=xxx&period=today|week|month
export const GET = auth(async (req: any) => {
  try {
    const user = getSessionUser(req);
    const { searchParams } = new URL(req.url);
    const empresa_id = Number(searchParams.get("empresa_id") ?? user.empresa_id);
    const sucursal_id = Number(searchParams.get("sucursal_id") ?? user.sucursal_id);
    const period = (searchParams.get("period") ?? "today") as any;

    if (!empresa_id || !sucursal_id) {
      throw new UnauthorizedError("Se requiere empresa_id y sucursal_id");
    }

    const stats = await reportService.getDashboardStats(empresa_id, sucursal_id, period);
    return apiSuccess(stats);
  } catch (err) {
    return handleApiError(err);
  }
});
