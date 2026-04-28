import { NextResponse } from "next/server";
import { userRepository } from "@/infrastructure/repositories/user.repository";

export async function POST(req: Request) {
  try {
    const { token, password } = await req.json();

    if (!token || !password) {
      return NextResponse.json(
        { success: false, message: "Token and password are required" },
        { status: 400 }
      );
    }

    const resetToken = await userRepository.findValidToken(token);

    if (!resetToken) {
      return NextResponse.json(
        { success: false, message: "El enlace de recuperación es inválido o ha expirado." },
        { status: 400 }
      );
    }

    // Actualizar contraseña
    await userRepository.updatePassword(resetToken.usuario_id, password);
    
    // Marcar token como usado
    await userRepository.useToken(resetToken.id);

    return NextResponse.json({ 
      success: true, 
      message: "Contraseña actualizada correctamente." 
    });
  } catch (error) {
    console.error("Error en reset-password API:", error);
    return NextResponse.json(
      { success: false, message: "Error interno del servidor" },
      { status: 500 }
    );
  }
}
