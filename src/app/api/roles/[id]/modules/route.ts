
import { NextResponse } from "next/server";
import { roleService } from "@/application/services/role.service";
import { auth } from "@/infrastructure/auth/next-auth.config";
import { AppRole } from "@/domain/enums";

export async function GET(req: Request, { params }: { params: { id: string } }) {
  try {
    const session = await auth();
    if (!session?.user || !(session.user as any).roles.includes(AppRole.SUPER_ADMIN)) {
      return NextResponse.json({ success: false, message: "No autorizado" }, { status: 403 });
    }

    const { id } = await params;
    const permissions = await roleService.getRolePermissions(Number(id));
    return NextResponse.json({ success: true, data: permissions });
  } catch (err) {
    return NextResponse.json({ success: false, message: "Error al obtener permisos" }, { status: 500 });
  }
}

export async function POST(req: Request, { params }: { params: { id: string } }) {
  try {
    const session = await auth();
    if (!session?.user || !(session.user as any).roles.includes(AppRole.SUPER_ADMIN)) {
      return NextResponse.json({ success: false, message: "No autorizado" }, { status: 403 });
    }

    const { id } = await params;
    const { modules } = await req.json(); // Array de { modulo_id, allowed }
    
    await roleService.updatePermissions(Number(id), modules, Number(session.user.id));
    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json({ success: false, message: "Error al actualizar permisos" }, { status: 500 });
  }
}
