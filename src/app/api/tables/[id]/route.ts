import { auth } from "@/infrastructure/auth/next-auth.config";
import { tableService } from "@/application/services/table.service";
import { handleApiError, apiSuccess } from "@/lib/errors/error-handler";
import { getSessionUser } from "@/lib/middleware/rbac.middleware";

export const PATCH = auth(async (req: any, { params }: any) => {
  try {
    const { id } = await params;
    const user = getSessionUser(req);
    const body = await req.json();

    const data = {
      ...body,
      updated_by: Number(user.id)
    };

    const table = await tableService.updateTable(Number(id), data);
    return apiSuccess(table, "Mesa actualizada correctamente");
  } catch (err) {
    return handleApiError(err);
  }
});

export const DELETE = auth(async (req: any, { params }: any) => {
  try {
    const { id } = await params;
    const user = getSessionUser(req);

    await tableService.deleteTable(Number(id), Number(user.id));
    return apiSuccess(null, "Mesa eliminada correctamente");
  } catch (err) {
    return handleApiError(err);
  }
});
