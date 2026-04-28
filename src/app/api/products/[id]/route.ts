
import { NextResponse } from "next/server";
import { productService } from "@/application/services/product.service";
import { auth } from "@/infrastructure/auth/next-auth.config";
import { getSessionUser } from "@/lib/middleware/rbac.middleware";
import { handleApiError, apiSuccess } from "@/lib/errors/error-handler";

export const PATCH = auth(async (req: any, { params }: { params: { id: string } }) => {
  try {
    const user = getSessionUser(req);
    const { id } = await params;
    const body = await req.json();

    const product = await productService.updateProduct(Number(id), {
      ...body,
      updated_by: Number(user.id)
    });

    return apiSuccess(product);
  } catch (err) {
    return handleApiError(err);
  }
});

export const DELETE = auth(async (req: any, { params }: { params: { id: string } }) => {
  try {
    const user = getSessionUser(req);
    const { id } = await params;

    await productService.deleteProduct(Number(id));
    return apiSuccess({ message: "Producto eliminado" });
  } catch (err) {
    return handleApiError(err);
  }
});
