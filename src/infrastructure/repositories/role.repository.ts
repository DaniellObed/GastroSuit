
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export class RoleRepository {
  async findAll() {
    return prisma.cat_roles.findMany({
      where: { deleted_at: null, is_active: true },
      orderBy: { id: 'asc' }
    });
  }

  async findModulesByRole(roleId: number) {
    // Como no hay tabla rol_modulos, usamos una convención: 
    // Buscamos el primer usuario con ese rol y sacamos sus módulos como "plantilla"
    const userRole = await prisma.usuarios.findFirst({
      where: { rol_id: roleId, deleted_at: null },
      include: {
        usuario_modulos: {
          include: { modulos: true }
        }
      }
    });

    return userRole?.usuario_modulos || [];
  }

  async updateRoleModules(roleId: number, modules: { modulo_id: number, allowed: boolean }[], userId: number) {
    // 1. Obtener todos los usuarios con este rol
    const users = await prisma.usuarios.findMany({
      where: { rol_id: roleId, deleted_at: null },
      select: { id: true }
    });

    // 2. Para cada usuario, upsert los permisos
    const operations = [];
    for (const user of users) {
      for (const mod of modules) {
        operations.push(
          prisma.usuario_modulos.upsert({
            where: {
              usuario_id_modulo_id: {
                usuario_id: user.id,
                modulo_id: mod.modulo_id
              }
            },
            update: {
              puede_ver: mod.allowed,
              is_active: true,
              updated_by: userId
            },
            create: {
              usuario_id: user.id,
              modulo_id: mod.modulo_id,
              puede_ver: mod.allowed,
              created_by: userId
            }
          })
        );
      }
    }

    return prisma.$transaction(operations);
  }
}

export const roleRepository = new RoleRepository();
