
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { auth } from "@/infrastructure/auth/next-auth.config";
import { AppRole } from "@/domain/enums";

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user || !(session.user as any).roles.includes(AppRole.SUPER_ADMIN)) {
      return NextResponse.json({ success: false, message: "No autorizado" }, { status: 403 });
    }

    const { empresa_id } = await req.json();
    if (!empresa_id) {
      return NextResponse.json({ success: false, message: "Se requiere empresa_id" }, { status: 400 });
    }

    const cookieStore = await cookies();
    cookieStore.set("GS_SELECTED_COMPANY", empresa_id.toString(), {
      path: "/",
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7, // 1 semana
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json({ success: false, message: "Error interno" }, { status: 500 });
  }
}

export async function GET() {
  const cookieStore = await cookies();
  const selected = cookieStore.get("GS_SELECTED_COMPANY")?.value;
  return NextResponse.json({ empresa_id: selected ? Number(selected) : null });
}
