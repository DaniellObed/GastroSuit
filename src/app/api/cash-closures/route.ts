import { auth } from "@/infrastructure/auth/next-auth.config";
import { cashClosureService } from "@/application/services/cash-closure.service";
import { handleApiError, apiSuccess } from "@/lib/errors/error-handler";
import { getSessionUser } from "@/lib/middleware/rbac.middleware";

// GET /api/cash-closures/active -> Obtiene el turno abierto si existe
// POST /api/cash-closures -> Abre o cierra turno

export const GET = auth(async (req: any) => {
  try {
    const user = getSessionUser(req);
    const shift = await cashClosureService.getActiveShift(Number(user.empresa_id), Number(user.sucursal_id));
    return apiSuccess(shift);
  } catch (err) {
    return handleApiError(err);
  }
});

export const POST = auth(async (req: any) => {
  try {
    const user = getSessionUser(req);
    const body = await req.json();

    if (body.action === "open") {
      const shift = await cashClosureService.openShift({
        empresa_id: Number(user.empresa_id),
        sucursal_id: Number(user.sucursal_id),
        usuario_id: Number(user.id),
        monto_apertura: Number(body.monto_apertura),
      });
      return apiSuccess(shift, 201);
    }

    if (body.action === "close") {
      const shift = await cashClosureService.closeShift(
        Number(body.id), 
        Number(body.monto_cierre),
        Number(user.empresa_id),
        Number(user.sucursal_id)
      );
      return apiSuccess(shift);
    }

    return apiSuccess({ message: "Acción no válida" }, 400);
  } catch (err) {
    return handleApiError(err);
  }
});
