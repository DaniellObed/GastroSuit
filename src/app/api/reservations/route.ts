import { NextRequest } from "next/server";
import { auth } from "@/infrastructure/auth/next-auth.config";
import { reservationService } from "@/application/services/reservation.service";
import { handleApiError, apiSuccess } from "@/lib/errors/error-handler";
import { getSessionUser } from "@/lib/middleware/rbac.middleware";
import { UnauthorizedError } from "@/domain/errors";
import { AppRole } from "@/domain/enums";

// GET /api/reservations
export const GET = auth(async (req: any) => {
  try {
    const user = getSessionUser(req);
    const { searchParams } = new URL(req.url);
    
    const empresa_id = user.empresa_id;
    const sucursal_id = searchParams.get("sucursal_id") ? Number(searchParams.get("sucursal_id")) : user.sucursal_id;

    if (!empresa_id || isNaN(Number(empresa_id))) {
      throw new UnauthorizedError("Se requiere una empresa seleccionada para consultar reservaciones.");
    }

    if (!sucursal_id && !user.roles.includes(AppRole.SUPER_ADMIN)) {
      throw new UnauthorizedError("Se requiere sucursal_id para consultar reservaciones.");
    }

    const startDateParam = searchParams.get("startDate");
    const endDateParam = searchParams.get("endDate");
    const startDate = startDateParam ? new Date(startDateParam) : undefined;
    const endDate = endDateParam ? new Date(endDateParam) : undefined;

    const result = await reservationService.getReservations(empresa_id, sucursal_id, startDate, endDate);

    return apiSuccess({ reservations: result });
  } catch (err) {
    return handleApiError(err);
  }
});

// POST /api/reservations
export const POST = auth(async (req: any) => {
  try {
    const user = getSessionUser(req);
    const body = await req.json();
    
    const reservation = await reservationService.createReservation(
      body, 
      user.empresa_id, 
      user.sucursal_id,
      Number(user.id)
    );
    return apiSuccess(reservation, 201);
  } catch (err) {
    return handleApiError(err);
  }
});
