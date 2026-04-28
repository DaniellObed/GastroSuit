
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export class ProductRepository {
  async findByEmpresa(empresa_id: number) {
    return prisma.productos.findMany({
      where: { empresa_id, deleted_at: null },
      include: {
        categorias: true,
        producto_precios: {
          where: { is_active: true },
          orderBy: { created_at: 'desc' },
          take: 1
        },
        recetas: {
          include: {
            receta_ingredientes: {
              include: {
                productos: { select: { id: true, nombre: true } }
              }
            }
          }
        }
      },
      orderBy: { nombre: 'asc' }
    });
  }

  async findCategories(empresa_id: number) {
    return prisma.categorias.findMany({
      where: { empresa_id, deleted_at: null },
      orderBy: { nombre: 'asc' }
    });
  }

  async createCategory(data: any) {
    return prisma.categorias.create({ data });
  }

  async create(data: any) {
    return prisma.$transaction(async (tx) => {
      const { precio_venta, recipeIngredients, ...prodData } = data;
      
      const product = await tx.productos.create({
        data: {
          ...prodData,
          producto_unidades: {
            create: {
              empresa_id: prodData.empresa_id,
              unidad_id: prodData.unidad_medida_id,
              factor: 1,
              es_base: true,
              es_venta: true,
              created_by: prodData.created_by
            }
          }
        },
        include: { producto_unidades: true }
      });

      const prodUnidad = product.producto_unidades[0];

      await tx.producto_precios.create({
        data: {
          producto_id: product.id,
          producto_unidad_id: prodUnidad.id,
          precio_venta: precio_venta,
          created_by: prodData.created_by
        }
      });

      // Crear receta e ingredientes si los enviaron
      if (recipeIngredients && recipeIngredients.length > 0) {
        await tx.recetas.create({
          data: {
            empresa_id: prodData.empresa_id,
            producto_id: product.id,
            unidad_id: prodData.unidad_medida_id,
            created_by: prodData.created_by,
            receta_ingredientes: {
              create: recipeIngredients.map((ing: any) => ({
                producto_id: ing.producto_id,
                cantidad: ing.cantidad,
                unidad_id: prodData.unidad_medida_id,
                es_opcional: ing.es_opcional || false
              }))
            }
          }
        });
      }

      return product;
    });
  }

  async update(id: number, data: any) {
     return prisma.$transaction(async (tx) => {
      const { precio_venta, recipeIngredients, ...prodData } = data;
      
      const product = await tx.productos.update({
        where: { id },
        data: prodData
      });

      if (precio_venta !== undefined) {
        const prodUnidad = await tx.producto_unidades.findFirst({
          where: { producto_id: id, es_venta: true }
        });

        if (prodUnidad) {
          await tx.producto_precios.create({
            data: {
              producto_id: id,
              producto_unidad_id: prodUnidad.id,
              precio_venta: precio_venta,
              created_by: prodData.updated_by || prodData.created_by || 1
            }
          });
        }
      }

      // Sincronizar Receta
      if (recipeIngredients !== undefined) {
        let receta = await tx.recetas.findUnique({ where: { producto_id: id } });
        
        if (!receta && recipeIngredients.length > 0) {
          // Crear receta si no existía y ahora enviaron ingredientes
           receta = await tx.recetas.create({
            data: {
              empresa_id: product.empresa_id,
              producto_id: id,
              unidad_id: product.unidad_medida_id,
              created_by: prodData.updated_by || 1
            }
          });
        }

        if (receta) {
          // Eliminar los ingredientes anteriores (borrado físico para simplificar la sync)
          await tx.receta_ingredientes.deleteMany({ where: { receta_id: receta.id } });
          
          if (recipeIngredients.length > 0) {
            await tx.receta_ingredientes.createMany({
              data: recipeIngredients.map((ing: any) => ({
                receta_id: receta!.id,
                producto_id: ing.producto_id,
                unidad_id: product.unidad_medida_id,
                cantidad: ing.cantidad,
                es_opcional: ing.es_opcional || false
              }))
            });
          }
        }
      }

      return product;
    });
  }

  async softDelete(id: number) {
    return prisma.productos.update({
      where: { id },
      data: { deleted_at: new Date() }
    });
  }
}

export const productRepository = new ProductRepository();
