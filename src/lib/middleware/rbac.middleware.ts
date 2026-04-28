import { auth } from "@/infrastructure/auth/next-auth.config";
import { AppRole } from "@/domain/enums";
import { ForbiddenError, UnauthorizedError } from "@/domain/errors";

export function withRoles(allowedRoles: AppRole[]) {
  return auth(async (req) => {
    const session = req.auth;
    if (!session?.user) {
      throw new UnauthorizedError();
    }

    const userRoles: AppRole[] = (session.user as any).roles ?? [];
    const hasRole = allowedRoles.some((role) => userRoles.includes(role));

    if (!hasRole) {
      throw new ForbiddenError(
        `Requiere uno de los roles: ${allowedRoles.join(", ")}`
      );
    }

    return null;
  });
}

export function getSessionUser(req: any) {
  const session = req.auth;
  
  if (!session?.user) {
    throw new UnauthorizedError();
  }

  const roles = (session.user as any).roles as AppRole[] || [];
  const isSuperAdmin = roles.includes(AppRole.SUPER_ADMIN);
  const isAdmin = roles.includes(AppRole.ADMIN);

  // Si es super admin, intentamos obtener la empresa del contexto seleccionado (cookie)
  let selectedEmpresaId = (session.user as any).empresa_id;
  let selectedSucursalId = (session.user as any).sucursal_id;
  
  if (isSuperAdmin) {
    try {
      const cookieValue = req.cookies?.get("GS_SELECTED_COMPANY")?.value || 
                          (req as any).headers?.get("cookie")?.split("; ").find((c: string) => c.startsWith("GS_SELECTED_COMPANY="))?.split("=")[1];
      
      if (cookieValue) {
        selectedEmpresaId = Number(cookieValue);
      }
    } catch (e) {
      // Sin logs
    }
  }

  // Si es admin o super admin, intentamos obtener la sucursal del contexto seleccionado (cookie)
  if (isAdmin || isSuperAdmin) {
    try {
      const branchCookie = req.cookies?.get("GS_SELECTED_BRANCH")?.value || 
                           (req as any).headers?.get("cookie")?.split("; ").find((c: string) => c.startsWith("GS_SELECTED_BRANCH="))?.split("=")[1];
      
      if (branchCookie) {
        selectedSucursalId = Number(branchCookie);
      }
    } catch (e) {
      // Sin logs
    }
  }

  const user = {
    id: session.user.id as string,
    empresa_id: (selectedEmpresaId && !isNaN(Number(selectedEmpresaId))) ? Number(selectedEmpresaId) : null,
    sucursal_id: (selectedSucursalId && !isNaN(Number(selectedSucursalId))) ? Number(selectedSucursalId) : null,
    roles,
    name: session.user.name as string,
  };

  return user;
}

export function hasRole(userRoles: AppRole[], role: AppRole): boolean {
  return userRoles.includes(role);
}

export function isAdmin(userRoles: AppRole[]): boolean {
  return hasRole(userRoles, AppRole.ADMIN);
}
