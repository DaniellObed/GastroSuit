
import { NextResponse } from "next/server";
import { companyService } from "@/application/services/company.service";
import { auth } from "@/infrastructure/auth/next-auth.config";
import { AppRole } from "@/domain/enums";
import { UpdateCompanySchema } from "@/application/dtos/company/company.dto";

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  try {
    const session = await auth();
    if (!session?.user || !(session.user as any).roles.includes(AppRole.SUPER_ADMIN)) {
      return NextResponse.json({ success: false, message: "No autorizado" }, { status: 403 });
    }

    const { id } = await params;
    const body = await req.json();
    const parsed = UpdateCompanySchema.safeParse(body);
    
    if (!parsed.success) {
      return NextResponse.json({ success: false, errors: parsed.error.format() }, { status: 400 });
    }

    const company = await companyService.updateCompany(Number(id), parsed.data, Number(session.user.id));
    return NextResponse.json({ success: true, data: company });
  } catch (err) {
    return NextResponse.json({ success: false, message: "Error al actualizar empresa" }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  try {
    const session = await auth();
    if (!session?.user || !(session.user as any).roles.includes(AppRole.SUPER_ADMIN)) {
      return NextResponse.json({ success: false, message: "No autorizado" }, { status: 403 });
    }

    const { id } = await params;
    await companyService.deleteCompany(Number(id), Number(session.user.id));
    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json({ success: false, message: "Error al eliminar empresa" }, { status: 500 });
  }
}
