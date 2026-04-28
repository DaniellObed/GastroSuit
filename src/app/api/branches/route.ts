import { auth } from "@/infrastructure/auth/next-auth.config";
import { branchService } from "@/application/services/branch.service";
import { handleApiError, apiSuccess } from "@/lib/errors/error-handler";
import { getSessionUser } from "@/lib/middleware/rbac.middleware";

export const GET = auth(async (req: any) => {
  try {
    const user = getSessionUser(req);
    if (!user.empresa_id) {
       return apiSuccess([]);
    }
    const branches = await branchService.getBranchesByEmpresa(user.empresa_id);
    return apiSuccess(branches);
  } catch (err) {
    return handleApiError(err);
  }
});
