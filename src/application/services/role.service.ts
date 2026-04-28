
import { roleRepository } from "@/infrastructure/repositories/role.repository";

export class RoleService {
  async getRoles() {
    return roleRepository.findAll();
  }

  async getRolePermissions(roleId: number) {
    return roleRepository.findModulesByRole(roleId);
  }

  async updatePermissions(roleId: number, modules: { modulo_id: number, allowed: boolean }[], userId: number) {
    return roleRepository.updateRoleModules(roleId, modules, userId);
  }
}

export const roleService = new RoleService();
