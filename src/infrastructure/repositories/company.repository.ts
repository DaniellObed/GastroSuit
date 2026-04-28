
import { PrismaClient } from "@prisma/client";

import prisma from "@/infrastructure/db/prisma.client";

export class CompanyRepository {
  async findAll() {
    return prisma.empresas.findMany({
      where: { deleted_at: null, is_active: true },
      orderBy: { nombre: 'asc' }
    });
  }

  async findById(id: number) {
    return prisma.empresas.findUnique({
      where: { id, deleted_at: null }
    });
  }

  async create(data: any, userId: number) {
    return prisma.empresas.create({
      data: {
        ...data,
        created_by: userId
      }
    });
  }

  async update(id: number, data: any, userId: number) {
    return prisma.empresas.update({
      where: { id },
      data: {
        ...data,
        updated_by: userId,
        updated_at: new Date()
      }
    });
  }

  async softDelete(id: number, userId: number) {
    return prisma.empresas.update({
      where: { id },
      data: {
        is_active: false,
        deleted_at: new Date(),
        deleted_by: userId
      }
    });
  }
}

export const companyRepository = new CompanyRepository();
