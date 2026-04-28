
import { companyRepository } from "@/infrastructure/repositories/company.repository";

export class CompanyService {
  async getAllCompanies() {
    return companyRepository.findAll();
  }

  async getCompanyById(id: number) {
    return companyRepository.findById(id);
  }

  async createCompany(data: any, userId: number) {
    return companyRepository.create(data, userId);
  }

  async updateCompany(id: number, data: any, userId: number) {
    return companyRepository.update(id, data, userId);
  }

  async deleteCompany(id: number, userId: number) {
    return companyRepository.softDelete(id, userId);
  }
}

export const companyService = new CompanyService();
