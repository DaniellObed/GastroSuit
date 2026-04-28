
import { NextResponse } from "next/server";
import { roleService } from "@/application/services/role.service";
import { auth } from "@/infrastructure/auth/next-auth.config";
import { AppRole } from "@/domain/enums";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user || !(session.user as any).roles.includes(AppRole.SUPER_ADMIN)) {
      return NextResponse.json({ success: false, message: "No autorizado" }, { status: 403 });
    }

    const roles = await roleService.getRoles();
    return NextResponse.json({ success: true, data: roles });
  } catch (err) {
    return NextResponse.json({ success: false, message: "Error al obtener roles" }, { status: 500 });
  }
}
