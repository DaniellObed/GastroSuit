import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { auth } from "@/infrastructure/auth/next-auth.config";
import { AppRole } from "@/domain/enums";

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ success: false, message: "No autorizado" }, { status: 401 });
    }

    const roles = (session.user as any).roles || [];
    const canChangeBranch = roles.includes(AppRole.SUPER_ADMIN) || roles.includes(AppRole.ADMIN);

    if (!canChangeBranch) {
      return NextResponse.json({ success: false, message: "No tiene permisos para cambiar de sucursal" }, { status: 403 });
    }

    const { sucursal_id } = await req.json();
    if (!sucursal_id) {
      // Si enviamos sucursal_id nulo o vacío, podemos interpretar como "limpiar selección"
      const cookieStore = await cookies();
      cookieStore.delete("GS_SELECTED_BRANCH");
      return NextResponse.json({ success: true, message: "Contexto de sucursal limpiado" });
    }

    const cookieStore = await cookies();
    cookieStore.set("GS_SELECTED_BRANCH", sucursal_id.toString(), {
      path: "/",
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7, // 1 semana
    });

    return NextResponse.json({ success: true, message: "Sucursal seleccionada correctamente" });
  } catch (err) {
    console.error("Error setting branch context:", err);
    return NextResponse.json({ success: false, message: "Error interno del servidor" }, { status: 500 });
  }
}

export async function GET() {
  try {
    const cookieStore = await cookies();
    const selected = cookieStore.get("GS_SELECTED_BRANCH")?.value;
    return NextResponse.json({ sucursal_id: selected ? Number(selected) : null });
  } catch (err) {
    return NextResponse.json({ sucursal_id: null });
  }
}
