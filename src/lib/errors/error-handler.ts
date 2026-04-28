import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { Prisma } from "@prisma/client";
import { AppError, ValidationError } from "@/domain/errors";
import logger from "@/lib/logger/logger";

export function handleApiError(error: unknown): NextResponse {
  // Errores de validación Zod
  if (error instanceof ZodError) {
    const errors: Record<string, string[]> = {};
    error.errors.forEach((e) => {
      const key = e.path.join(".");
      errors[key] = errors[key] ?? [];
      errors[key].push(e.message);
    });
    return NextResponse.json(
      { success: false, code: "VALIDATION_ERROR", errors },
      { status: 422 }
    );
  }

  // Errores de validación custom
  if (error instanceof ValidationError) {
    return NextResponse.json(
      { success: false, code: error.code, errors: error.errors },
      { status: 422 }
    );
  }

  // Errores de dominio conocidos
  if (error instanceof AppError && error.isOperational) {
    logger.warn({ err: error, code: error.code }, error.message);
    return NextResponse.json(
      { success: false, code: error.code, message: error.message },
      { status: error.statusCode }
    );
  }

  // Errores de Prisma
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    // Unique constraint violation
    if (error.code === "P2002") {
      const target = (error.meta?.target as string[])?.join(", ") || "campos";
      return NextResponse.json(
        { 
          success: false, 
          code: "CONFLICT_ERROR", 
          message: `Ya existe un registro con estos datos: ${target}` 
        },
        { status: 409 }
      );
    }
  }

  // Error desconocido — no exponer detalles
  logger.error({ err: error }, "Unhandled API error");
  return NextResponse.json(
    { success: false, code: "INTERNAL_ERROR", message: "Error interno del servidor" },
    { status: 500 }
  );
}

export function apiSuccess<T>(data: T, message?: string, status = 200): NextResponse {
  return NextResponse.json({ success: true, data, message }, { status });
}
