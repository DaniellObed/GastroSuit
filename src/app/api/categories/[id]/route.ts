import { auth } from "@/infrastructure/auth/next-auth.config";
import { categoryService } from "@/application/services/category.service";
import { getSessionUser } from "@/lib/middleware/rbac.middleware";
import { handleApiError, apiSuccess } from "@/lib/errors/error-handler";
import { AppRole } from "@/domain/enums";
import { ForbiddenError } from "@/domain/errors";

// PATCH /api/categories/[id] — Actualización
export const PATCH = auth(async (req: any, context: any) => {
  try {
    const user = getSessionUser(req);
    const isAuthorized = user.roles.includes(AppRole.ADMIN) || user.roles.includes(AppRole.SUPER_ADMIN);
    
    if (!isAuthorized) {
      throw new ForbiddenError("No tienes permiso para realizar esta acción.");
    }

    const { id } = await context.params;
    const body = await req.json();
    const category = await categoryService.updateCategory(Number(id), {
      nombre: body.nombre,
      descripcion: body.descripcion,
      updated_by: Number(user.id),
    });

    return apiSuccess(category);
  } catch (err) {
    return handleApiError(err);
  }
});

// DELETE /api/categories/[id] — Eliminación
export const DELETE = auth(async (req: any, context: any) => {
  try {
    const user = getSessionUser(req);
    const isAuthorized = user.roles.includes(AppRole.ADMIN) || user.roles.includes(AppRole.SUPER_ADMIN);
    
    if (!isAuthorized) {
      throw new ForbiddenError("No tienes permiso para realizar esta acción.");
    }

    const { id } = await context.params;
    await categoryService.deleteCategory(Number(id), Number(user.id));

    return apiSuccess({ message: "Categoría eliminada correctamente" });
  } catch (err) {
    return handleApiError(err);
  }
});
