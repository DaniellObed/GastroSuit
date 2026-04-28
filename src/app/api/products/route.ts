
import { NextResponse } from "next/server";
import { productService } from "@/application/services/product.service";
import { auth } from "@/infrastructure/auth/next-auth.config";
import { getSessionUser } from "@/lib/middleware/rbac.middleware";
import { handleApiError, apiSuccess } from "@/lib/errors/error-handler";

export const GET = auth(async (req: any) => {
  try {
    const user = getSessionUser(req);
    const { searchParams } = new URL(req.url);
    const empresa_id = Number(searchParams.get("empresa_id") ?? user.empresa_id);

    if (!empresa_id) {
       return NextResponse.json({ success: false, message: "Se requiere empresa_id" }, { status: 400 });
    }

    const products = await productService.getProducts(empresa_id);
    return apiSuccess(products);
  } catch (err) {
    return handleApiError(err);
  }
});

export const POST = auth(async (req: any) => {
  try {
    const user = getSessionUser(req);
    const body = await req.json();
    
    const empresa_id = body.empresa_id || user.empresa_id;
    if (!empresa_id) {
      return NextResponse.json({ success: false, message: "Se requiere empresa_id" }, { status: 400 });
    }

    const product = await productService.createProduct({
      ...body,
      empresa_id,
      created_by: Number(user.id)
    });

    return apiSuccess(product, 201);
  } catch (err) {
    return handleApiError(err);
  }
});
