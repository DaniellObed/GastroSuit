import { NextRequest } from "next/server";
import { auth } from "@/infrastructure/auth/next-auth.config";
import { reservationService } from "@/application/services/reservation.service";
import { handleApiError, apiSuccess } from "@/lib/errors/error-handler";
import { getSessionUser } from "@/lib/middleware/rbac.middleware";

export const PATCH = auth(async (req: any, segmentData: { params: Promise<{ id: string }> }) => {
  try {
    const params = await segmentData.params;
    const user = getSessionUser(req);
    const id = Number(params.id);
    const body = await req.json();

    const result = await reservationService.updateReservation(id, body, Number(user.id), user.sucursal_id);
    return apiSuccess(result);
  } catch (err) {
    return handleApiError(err);
  }
});

export const DELETE = auth(async (req: any, segmentData: { params: Promise<{ id: string }> }) => {
  try {
    const params = await segmentData.params;
    const user = getSessionUser(req);
    const id = Number(params.id);

    await reservationService.cancelReservation(id, Number(user.id), user.sucursal_id);
    return apiSuccess({ success: true }, 200, "Reservación cancelada");
  } catch (err) {
    return handleApiError(err);
  }
});
