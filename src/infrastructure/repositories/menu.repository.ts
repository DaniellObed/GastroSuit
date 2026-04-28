import prisma from "@/infrastructure/db/prisma.client";
import { NotFoundError } from "@/domain/errors";

export class MenuRepository {
  async getCategoriesByEmpresa(empresa_id: number) {
    return prisma.categorias.findMany({
      where: { empresa_id, is_active: true, deleted_at: null },
      orderBy: { created_at: "asc" },
      include: {
        productos: {
          where: { is_active: true, deleted_at: null },
          orderBy: { created_at: "asc" },
          include: {
            producto_precios: true, // Para obtener el precio
          },
        },
      },
    });
  }

  async getProductById(productId: number) {
    const product = await prisma.productos.findFirst({
      where: { id: productId, is_active: true, deleted_at: null },
      include: {
        producto_precios: true,
        categorias: true,
      },
    });
    if (!product) throw new NotFoundError("Producto", productId.toString());
    return product;
  }

  async createCategory(data: {
    empresa_id: number;
    nombre: string;
    descripcion?: string;
    created_by: number;
  }) {
    return prisma.categorias.create({ data });
  }

  async createProduct(data: {
    empresa_id: number;
    categoria_id: number;
    unidad_medida_id: number;
    codigo: string;
    nombre: string;
    descripcion?: string;
    precio_venta: number;
    created_by: number;
  }) {
    // Necesitamos crear el producto y su precio base al mismo tiempo.
    return prisma.productos.create({
      data: {
        empresa_id: data.empresa_id,
        nombre: data.nombre,
        codigo: data.codigo,
        descripcion: data.descripcion,
        categoria_id: data.categoria_id,
        unidad_medida_id: data.unidad_medida_id,
        created_by: data.created_by,
        producto_precios: {
          create: {
            producto_unidad_id: 1, // Esto requerirá refactor mayor adelante (unidades por defecto)
            precio_venta: data.precio_venta,
            created_by: data.created_by
          }
        }
      }
    });
  }

  async updateProduct(
    id: number,
    data: Partial<{
      nombre: string;
      descripcion: string;
      is_active: boolean;
      // Actualizar precios requiere logica especial
    }>
  ) {
    return prisma.productos.update({ where: { id }, data });
  }
}

export const menuRepository = new MenuRepository();
