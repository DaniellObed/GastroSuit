
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function updateRoles() {
  console.log("Actualizando roles...");

  const roles = [
    { id: 1, nombre: 'SUPER_ADMIN', descripcion: 'Super Administrador (Global)' },
    { id: 2, nombre: 'ADMIN', descripcion: 'Administrador (Empresa)' },
    { id: 3, nombre: 'CASHIER', descripcion: 'Cajero' },
    { id: 4, nombre: 'KITCHEN', descripcion: 'Cocinero' },
    { id: 5, nombre: 'WAITER', descripcion: 'Mesero' },
  ];

  for (const role of roles) {
    await prisma.cat_roles.upsert({
      where: { id: role.id },
      update: {
        nombre: role.nombre,
        descripcion: role.descripcion,
      },
      create: {
        id: role.id,
        nombre: role.nombre,
        descripcion: role.descripcion,
        created_by: 1, // System
      },
    });
    console.log(`Rol ${role.id}: ${role.nombre} actualizado.`);
  }

  console.log("Roles actualizados con éxito.");
  await prisma.$disconnect();
}

updateRoles().catch(console.error);
