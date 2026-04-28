import { NextRequest, NextResponse } from "next/server";
import { menuService } from "@/application/services/menu.service";
import { handleApiError, apiSuccess } from "@/lib/errors/error-handler";

// GET /api/qr/menu?branchId=xxx — ruta PÚBLICA para el menú del cliente
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const empresa_id = searchParams.get("empresa_id");
    if (!empresa_id) {
      return NextResponse.json({ success: false, message: "empresa_id requerido" }, { status: 400 });
    }
    const menu = await menuService.getMenuByEmpresa(Number(empresa_id));
    return apiSuccess(menu);
  } catch (err) {
    return handleApiError(err);
  }
}
