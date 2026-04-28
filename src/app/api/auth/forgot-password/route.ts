import { NextResponse } from "next/server";
import { userRepository } from "@/infrastructure/repositories/user.repository";
import crypto from "crypto";

export async function POST(req: Request) {
  try {
    const { email } = await req.json();

    if (!email) {
      return NextResponse.json(
        { success: false, message: "El email es requerido" },
        { status: 400 }
      );
    }

    const user = await userRepository.findByEmail(email);

    // Por seguridad, no revelamos si el email existe o no
    if (!user) {
      return NextResponse.json({ 
        success: true, 
        message: "Si el correo está registrado, recibirás un enlace en breve." 
      });
    }

    // Generar token seguro
    const token = crypto.randomBytes(32).toString("hex");
    const expires = new Date(Date.now() + 3600000); // 1 hora de validez

    await userRepository.createResetToken(user.id, token, expires);

    // SIMULACIÓN DE ENVÍO DE EMAIL
    // En un entorno real, aquí usarías Nodemailer, Resend, etc.
    const resetUrl = `${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/reset-password?token=${token}`;
    
    console.log("=========================================");
    console.log("SIMULACIÓN DE ENVÍO DE EMAIL");
    console.log(`Para: ${email}`);
    console.log(`Enlace de recuperación: ${resetUrl}`);
    console.log("=========================================");

    return NextResponse.json({ 
      success: true, 
      message: "Instrucciones enviadas." 
    });
  } catch (error) {
    console.error("Error en forgot-password API:", error);
    return NextResponse.json(
      { success: false, message: "Error interno del servidor" },
      { status: 500 }
    );
  }
}
