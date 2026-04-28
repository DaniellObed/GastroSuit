import prisma from "@/infrastructure/db/prisma.client";

export class BranchRepository {
  async findByEmpresa(empresa_id: number) {
    return prisma.sucursales.findMany({
      where: { empresa_id, is_active: true },
      orderBy: { nombre: 'asc' }
    });
  }
}

export const branchRepository = new BranchRepository();
