import { auth } from "@/infrastructure/auth/next-auth.config";
import { tableService } from "@/application/services/table.service";
import { handleApiError, apiSuccess } from "@/lib/errors/error-handler";
import { getSessionUser } from "@/lib/middleware/rbac.middleware";
import { UnauthorizedError } from "@/domain/errors";

export const GET = auth(async (req: any) => {
  try {
    const user = getSessionUser(req);
    const { searchParams } = new URL(req.url);
    
    const sucursal_id = searchParams.get("sucursal_id") ? Number(searchParams.get("sucursal_id")) : user.sucursal_id;
    const empresa_id = searchParams.get("empresa_id") ? Number(searchParams.get("empresa_id")) : user.empresa_id;

    // Si tiene sucursal_id (ya sea explícito o del token)
    if (sucursal_id) {
       const tables = await tableService.getTablesBySucursal(sucursal_id);
       return apiSuccess(tables);
    }

    if (!empresa_id || isNaN(Number(empresa_id))) {
      throw new UnauthorizedError("Se requiere una empresa seleccionada para listar mesas.");
    }

    const tables = await tableService.getTablesByEmpresa(empresa_id);
    return apiSuccess(tables);
  } catch (err) {
    return handleApiError(err);
  }
});

export const POST = auth(async (req: any) => {
  try {
    const user = getSessionUser(req);
    const body = await req.json();
    
    const data = {
      numero: String(body.numero),
      piso: String(body.piso || "Planta Baja"),
      capacidad: body.capacidad ? Number(body.capacidad) : 1,
      empresa_id: Number(user.empresa_id),
      sucursal_id: Number(body.sucursal_id || user.sucursal_id),
      created_by: Number(user.id)
    };

    const table = await tableService.createTable(data);
    return apiSuccess(table, "Mesa creada correctamente");
  } catch (err) {
    return handleApiError(err);
  }
});
