import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function clean() {
  console.log("Limpiando datos...");
  await prisma.usuario_modulos.deleteMany();
  await prisma.usuarios.deleteMany();
  await prisma.cat_roles.deleteMany();
  await prisma.modulos.deleteMany();
  await prisma.productos.deleteMany();
  await prisma.categorias.deleteMany();
  await prisma.sucursales.deleteMany();
  await prisma.empresas.deleteMany();
  await prisma.planes.deleteMany();
  console.log("Datos eliminados.");
}

clean().finally(() => prisma.$disconnect());
