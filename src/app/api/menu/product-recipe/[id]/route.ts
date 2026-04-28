import prisma from "@/infrastructure/db/prisma.client";
import { auth } from "@/infrastructure/auth/next-auth.config";
import { getSessionUser } from "@/lib/middleware/rbac.middleware";
import { NextResponse } from "next/server";

// GET /api/menu/product-recipe/[id]
// Retorna la receta (ingredientes) de un producto, si tiene una registrada
export const GET = auth(async (req: any, { params }: { params: { id: string } }) => {
  try {
    const user = getSessionUser(req);
    if (!user) {
      return NextResponse.json({ success: false, message: "No autorizado" }, { status: 401 });
    }

    const productoId = parseInt(params.id, 10);
    if (isNaN(productoId)) {
      return NextResponse.json({ success: false, message: "ID de producto inválido" }, { status: 400 });
    }


    const receta = await prisma.recetas.findUnique({
      where: { producto_id: productoId },
      include: {
        receta_ingredientes: {
          include: {
            productos: {
              select: { id: true, nombre: true }
            },
            cat_unidades_medida: {
              select: { nombre: true, abreviacion: true }
            }
          }
        }
      }
    });

    if (!receta) {
      return NextResponse.json({
        success: true,
        hasRecipe: false,
        data: null
      });
    }

    return NextResponse.json({
      success: true,
      hasRecipe: true,
      data: {
        id: receta.id,
        notas: receta.notas,
        ingredientes: receta.receta_ingredientes.map(ri => ({
          id: ri.id,
          producto_id: ri.producto_id,
          nombre: ri.productos.nombre,
          cantidad: Number(ri.cantidad),
          unidad: ri.cat_unidades_medida?.abreviacion || "",
          es_opcional: ri.es_opcional
        }))
      }
    });
  } catch (error) {
    console.error("[product-recipe] Error:", error);
    return NextResponse.json({ success: false, message: "Error del servidor" }, { status: 500 });
  }
});
