
import { NextResponse } from "next/server";
import prisma from "@/infrastructure/db/prisma.client";
import { auth } from "@/infrastructure/auth/next-auth.config";
import { AppRole } from "@/domain/enums";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user || !(session.user as any).roles.includes(AppRole.SUPER_ADMIN)) {
      return NextResponse.json({ success: false, message: "No autorizado" }, { status: 403 });
    }

    const modules = await prisma.modulos.findMany({
      where: { deleted_at: null, is_active: true },
      orderBy: { nombre: 'asc' }
    });
    
    return NextResponse.json({ success: true, data: modules });
  } catch (err) {
    return NextResponse.json({ success: false, message: "Error al obtener módulos" }, { status: 500 });
  }
}
