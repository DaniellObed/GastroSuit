import { auth } from "@/infrastructure/auth/next-auth.config";
import { categoryService } from "@/application/services/category.service";
import { getSessionUser } from "@/lib/middleware/rbac.middleware";
import { handleApiError, apiSuccess } from "@/lib/errors/error-handler";
import { AppRole } from "@/domain/enums";
import { ForbiddenError } from "@/domain/errors";

// GET /api/categories — Listado
export const GET = auth(async (req: any) => {
  try {
    const user = getSessionUser(req);
    
    // Solo Admin y SuperAdmin pueden gestionar categorías directamente
    const isAuthorized = user.roles.includes(AppRole.ADMIN) || user.roles.includes(AppRole.SUPER_ADMIN);
    
    if (!isAuthorized) {
      throw new ForbiddenError("No tienes permiso para ver este módulo administrativo.");
    }

    if (!user.empresa_id) {
       throw new ForbiddenError("Debes tener una empresa seleccionada.");
    }

    const categories = await categoryService.getCategories(user.empresa_id);
    return apiSuccess(categories);
  } catch (err) {
    return handleApiError(err);
  }
});

// POST /api/categories — Creación
export const POST = auth(async (req: any) => {
  try {
    const user = getSessionUser(req);
    const isAuthorized = user.roles.includes(AppRole.ADMIN) || user.roles.includes(AppRole.SUPER_ADMIN);
    
    if (!isAuthorized) {
      throw new ForbiddenError("No tienes permiso para realizar esta acción.");
    }

    if (!user.empresa_id) {
       throw new ForbiddenError("Debes tener una empresa seleccionada.");
    }

    const body = await req.json();
    const category = await categoryService.createCategory({
      empresa_id: user.empresa_id,
      nombre: body.nombre,
      descripcion: body.descripcion,
      created_by: Number(user.id),
    });

    return apiSuccess(category, 201);
  } catch (err) {
    return handleApiError(err);
  }
});
