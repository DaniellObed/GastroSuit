import { NextRequest, NextResponse } from "next/server";
import prisma from "@/infrastructure/db/prisma.client";
import bcrypt from "bcryptjs";
import { RegisterSchema } from "@/application/dtos/auth/register.dto";
import { handleApiError, apiSuccess } from "@/lib/errors/error-handler";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const data = RegisterSchema.parse(body);

    // 1. Verificar si el email ya existe en general
    const existingUser = await prisma.usuarios.findFirst({
      where: { email: data.email },
    });
    if (existingUser) {
      return NextResponse.json(
        { success: false, message: "El email ya está en uso" },
        { status: 400 }
      );
    }

    // 2. Transacción para crear Empresa, Sucursal, Rol (si no existe) y Usuario
    const result = await prisma.$transaction(async (tx) => {
      // 1. Necesitamos un 'Plan' genérico para la empresa, asumiendo plan 1 por ahora o creamos uno.
      let defaultPlan = await tx.planes.findFirst();
      if (!defaultPlan) {
        defaultPlan = await tx.planes.create({
          data: {
            nombre: "Plan Básico (Xamaniq)",
            precio: 0,
            created_by: 1
          }
        });
      }

      // Crear Empresa
      const empresa = await tx.empresas.create({
        data: {
          nombre: data.restaurantName,
          email: data.email,
          plan_id: defaultPlan.id,
          created_by: 1
        },
      });

      // Crear Sucursal
      const sucursal = await tx.sucursales.create({
        data: {
          empresa_id: empresa.id,
          nombre: "Matriz " + data.restaurantName,
          created_by: 1
        }
      });

      // Asegurar que exista el rol ADMIN
      let adminRole = await tx.cat_roles.findFirst({ where: { nombre: "ADMIN" } });
      if (!adminRole) {
        adminRole = await tx.cat_roles.create({ data: { nombre: "ADMIN", descripcion: "Súper administrador", created_by: 1 } });
      }

      // Hash de password
      const password_hash = await bcrypt.hash(data.password, 10);
      const parts = data.userName.split(" ");
      
      // Crear Usuario (con el modelo exacto Xamaniq)
      const user = await tx.usuarios.create({
        data: {
          email: data.email,
          password_hash,
          nombre: parts[0] || data.userName,
          apellido_paterno: parts[1] || "",
          apellido_materno: parts[2] || "",
          empresa_id: empresa.id,
          sucursal_id: sucursal.id,
          rol_id: adminRole.id,
          created_by: 1
        },
      });

      return { user: { id: user.id.toString(), email: user.email } };
    });

    return apiSuccess(result, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
