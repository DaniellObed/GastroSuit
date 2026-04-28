import { tableRepository } from "@/infrastructure/repositories/table.repository";

export class TableService {
  async getTablesBySucursal(sucursal_id: number) {
    return tableRepository.findBySucursal(sucursal_id);
  }

  async getTablesByEmpresa(empresa_id: number) {
    return tableRepository.findByEmpresa(empresa_id);
  }

  async createTable(data: any) {
    // Aquí se podrían añadir validaciones adicionales si fuera necesario
    return tableRepository.create(data);
  }

  async updateTable(id: number, data: any) {
    return tableRepository.update(id, data);
  }

  async deleteTable(id: number, userId: number) {
    return tableRepository.softDelete(id, userId);
  }
}

export const tableService = new TableService();
