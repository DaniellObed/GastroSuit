import { categoryRepository } from "@/infrastructure/repositories/category.repository";

export class CategoryService {
  async getCategories(empresa_id: number) {
    return categoryRepository.findAll(empresa_id);
  }

  async getCategoryById(id: number) {
    return categoryRepository.findById(id);
  }

  async createCategory(data: { empresa_id: number; nombre: string; descripcion?: string; created_by: number }) {
    return categoryRepository.create(data);
  }

  async updateCategory(id: number, data: { nombre?: string; descripcion?: string; updated_by: number }) {
    return categoryRepository.update(id, data);
  }

  async deleteCategory(id: number, deleted_by: number) {
    return categoryRepository.softDelete(id, deleted_by);
  }
}

export const categoryService = new CategoryService();
