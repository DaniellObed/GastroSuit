
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function checkModules() {
  const modulos = await prisma.modulos.findMany();
  console.log('Modules found:', JSON.stringify(modulos, null, 2));
  await prisma.$disconnect();
}

checkModules();
