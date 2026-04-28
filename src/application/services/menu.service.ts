import { menuRepository } from "@/infrastructure/repositories/menu.repository";

export class MenuService {
  async getMenuByEmpresa(empresa_id: number) {
    return menuRepository.getCategoriesByEmpresa(empresa_id);
  }

  async getProduct(productId: number) {
    return menuRepository.getProductById(productId);
  }
}

export const menuService = new MenuService();
