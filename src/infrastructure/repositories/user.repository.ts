import prisma from "@/infrastructure/db/prisma.client";
import { NotFoundError } from "@/domain/errors";
import bcrypt from "bcryptjs";

export class UserRepository {
  async findByEmail(email: string) {
    return prisma.usuarios.findFirst({
      where: { email, deleted_at: null },
      include: {
        cat_roles: true,
        usuario_modulos: {
          include: {
            modulos: true,
          },
        },
      },
    });
  }

  async findById(id: string) {
    const user = await prisma.usuarios.findFirst({
      where: { id: parseInt(id, 10), deleted_at: null },
      include: {
        cat_roles: true,
        usuario_modulos: {
          include: { modulos: true },
        },
      },
    });
    if (!user) throw new NotFoundError("Usuario", id);
    return user;
  }

  async verifyPassword(plain: string, hash: string): Promise<boolean> {
    return bcrypt.compare(plain, hash);
  }

  async findByTenant(empresa_id: number) {
    return prisma.usuarios.findMany({
      where: { empresa_id, deleted_at: null },
      include: {
        cat_roles: true,
      },
      orderBy: { created_at: "desc" },
    });
  }

  async countActiveByTenant(empresa_id: number, sucursal_id?: number) {
    return prisma.usuarios.count({
      where: {
        empresa_id,
        ...(sucursal_id ? { sucursal_id } : {}),
        is_active: true,
        deleted_at: null
      }
    });
  }

  async create(data: {
    email: string;
    password: string;
    name: string;
    empresa_id: number;
    roleId: string;
  }) {
    const password_hash = await bcrypt.hash(data.password, 12);
    // Asumimos que name viene con todo, dividimos simplistamente
    const parts = data.name.split(" ");
    return prisma.usuarios.create({
      data: {
        email: data.email,
        password_hash,
        nombre: parts[0] || data.name,
        apellido_paterno: parts[1] || "",
        apellido_materno: parts[2] || "",
        empresa_id: data.empresa_id,
        rol_id: parseInt(data.roleId, 10),
        created_by: 1,
      },
      include: { cat_roles: true },
    });
  }
  async createResetToken(usuario_id: number, token: string, expires_at: Date) {
    return prisma.password_reset_tokens.create({
      data: {
        usuario_id,
        token,
        expires_at,
      },
    });
  }

  async findValidToken(token: string) {
    return prisma.password_reset_tokens.findFirst({
      where: {
        token,
        used: false,
        expires_at: { gte: new Date() },
      },
      include: { usuarios: true },
    });
  }

  async useToken(token_id: number) {
    return prisma.password_reset_tokens.update({
      where: { id: token_id },
      data: { used: true },
    });
  }

  async updatePassword(usuario_id: number, newPasswordPlain: string) {
    const password_hash = await bcrypt.hash(newPasswordPlain, 12);
    return prisma.usuarios.update({
      where: { id: usuario_id },
      data: { password_hash },
    });
  }
}

export const userRepository = new UserRepository();
