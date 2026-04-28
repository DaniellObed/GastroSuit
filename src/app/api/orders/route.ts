import { NextRequest } from "next/server";
import { auth } from "@/infrastructure/auth/next-auth.config";
import { orderService } from "@/application/services/order.service";
import { CreateOrderSchema } from "@/application/dtos/order/order.dto";
import { handleApiError, apiSuccess } from "@/lib/errors/error-handler";
import { getSessionUser } from "@/lib/middleware/rbac.middleware";
import { UnauthorizedError } from "@/domain/errors";
import { AppRole } from "@/domain/enums";

// GET /api/orders — listar órdenes de una empresa/sucursal
export const GET = auth(async (req: any) => {
  try {
    const user = getSessionUser(req);
    const { searchParams } = new URL(req.url);
    
    const empresa_id = searchParams.get("empresa_id") ? Number(searchParams.get("empresa_id")) : user.empresa_id;
    const sucursal_id = searchParams.get("sucursal_id") ? Number(searchParams.get("sucursal_id")) : user.sucursal_id;

    const isSuperAdmin = user.roles.includes(AppRole.SUPER_ADMIN);

    if (!empresa_id || isNaN(Number(empresa_id))) {
      throw new UnauthorizedError("Se requiere una empresa seleccionada para listar órdenes.");
    }

    if (!sucursal_id && !isSuperAdmin) {
      throw new UnauthorizedError("Se requiere sucursal_id para usuarios regulares.");
    }

    const status = searchParams.get("status")?.split(",") as any;
    const page = Number(searchParams.get("page") ?? 1);
    const limit = Number(searchParams.get("limit") ?? 20);

    const result = await orderService.getOrders({
      empresa_id,
      sucursal_id: isSuperAdmin && !sucursal_id ? undefined : sucursal_id,
      status,
      page,
      limit,
    });

    return apiSuccess(result);
  } catch (err) {
    return handleApiError(err);
  }
});

export const POST = auth(async (req: any) => {
  try {
    const user = getSessionUser(req);
    const body = await req.json();

    const order = await orderService.createOrder(
      body, 
      Number(user.id), 
      user.empresa_id, 
      user.sucursal_id,
      body.cliente_id
    );
    return apiSuccess(order, 201);
  } catch (err) {
    return handleApiError(err);
  }
});
