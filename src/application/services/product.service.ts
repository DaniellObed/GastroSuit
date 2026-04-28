
import { productRepository } from "@/infrastructure/repositories/product.repository";

export class ProductService {
  async getProducts(empresa_id: number) {
    return productRepository.findByEmpresa(empresa_id);
  }

  async getCategories(empresa_id: number) {
    return productRepository.findCategories(empresa_id);
  }

  async createCategory(data: any) {
    return productRepository.createCategory(data);
  }

  async createProduct(data: any) {
    return productRepository.create(data);
  }

  async updateProduct(id: number, data: any) {
    return productRepository.update(id, data);
  }

  async deleteProduct(id: number) {
    return productRepository.softDelete(id);
  }
}

export const productService = new ProductService();
