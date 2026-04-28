import prisma from "@/infrastructure/db/prisma.client";
import { NotFoundError } from "@/domain/errors";

export class CategoryRepository {
  async findAll(empresa_id: number) {
    return prisma.categorias.findMany({
      where: { empresa_id, deleted_at: null },
      orderBy: { nombre: "asc" },
      include: {
        _count: {
          select: { productos: true }
        }
      }
    });
  }

  async findById(id: number) {
    const category = await prisma.categorias.findFirst({
      where: { id, deleted_at: null },
    });
    if (!category) throw new NotFoundError("Categoría", id.toString());
    return category;
  }

  async create(data: { empresa_id: number; nombre: string; descripcion?: string; created_by: number }) {
    return prisma.categorias.create({
      data: {
        ...data,
        is_active: true,
      },
    });
  }

  async update(id: number, data: { nombre?: string; descripcion?: string; updated_by: number }) {
    return prisma.categorias.update({
      where: { id },
      data: {
        ...data,
        updated_at: new Date(),
      },
    });
  }

  async softDelete(id: number, deleted_by: number) {
    return prisma.categorias.update({
      where: { id },
      data: {
        deleted_at: new Date(),
        deleted_by,
        is_active: false,
      },
    });
  }
}

export const categoryRepository = new CategoryRepository();
