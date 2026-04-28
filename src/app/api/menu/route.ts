import { auth } from "@/infrastructure/auth/next-auth.config";
import { menuService } from "@/application/services/menu.service";
import { handleApiError, apiSuccess } from "@/lib/errors/error-handler";
import { getSessionUser } from "@/lib/middleware/rbac.middleware";
import { UnauthorizedError } from "@/domain/errors";
import { AppRole } from "@/domain/enums";

// GET /api/menu?empresa_id=xxx
export const GET = auth(async (req: any) => {
  try {
    const user = getSessionUser(req);
    const { searchParams } = new URL(req.url);
    const empresa_id = searchParams.get("empresa_id") ? Number(searchParams.get("empresa_id")) : user.empresa_id;
    
    const isSuperAdmin = user.roles.includes(AppRole.SUPER_ADMIN);
    if (!empresa_id || isNaN(Number(empresa_id))) {
      throw new UnauthorizedError("Se requiere una empresa seleccionada para listar el menú.");
    }

    const menu = await menuService.getMenuByEmpresa(empresa_id);
    return apiSuccess(menu);
  } catch (err) {
    return handleApiError(err);
  }
});
