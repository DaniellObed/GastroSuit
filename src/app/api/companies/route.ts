
import { NextResponse } from "next/server";
import { companyService } from "@/application/services/company.service";
import { auth } from "@/infrastructure/auth/next-auth.config";
import { AppRole } from "@/domain/enums";

import { CreateCompanySchema } from "@/application/dtos/company/company.dto";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user || !(session.user as any).roles.includes(AppRole.SUPER_ADMIN)) {
      return NextResponse.json({ success: false, message: "No autorizado" }, { status: 403 });
    }

    const companies = await companyService.getAllCompanies();
    return NextResponse.json({ success: true, data: companies });
  } catch (err) {
    return NextResponse.json({ success: false, message: "Error al obtener empresas" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user || !(session.user as any).roles.includes(AppRole.SUPER_ADMIN)) {
      return NextResponse.json({ success: false, message: "No autorizado" }, { status: 403 });
    }

    const body = await req.json();
    const parsed = CreateCompanySchema.safeParse(body);
    
    if (!parsed.success) {
      return NextResponse.json({ success: false, errors: parsed.error.format() }, { status: 400 });
    }

    const company = await companyService.createCompany(parsed.data, Number(session.user.id));
    return NextResponse.json({ success: true, data: company }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ success: false, message: "Error al crear empresa" }, { status: 500 });
  }
}
