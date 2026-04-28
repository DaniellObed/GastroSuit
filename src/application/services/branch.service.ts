import { branchRepository } from "@/infrastructure/repositories/branch.repository";

export class BranchService {
  async getBranchesByEmpresa(empresa_id: number) {
    return branchRepository.findByEmpresa(empresa_id);
  }
}

export const branchService = new BranchService();
