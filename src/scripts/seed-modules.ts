
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function seedModules() {
  const modules = [
    { nombre: "DASHBOARD", descripcion: "Vista general y estadísticas" },
    { nombre: "ORDENES", descripcion: "Gestión de pedidos y mesas" },
    { nombre: "COCINA", descripcion: "Monitor de pedidos para cocina" },
    { nombre: "CAJA", descripcion: "Cobros y gestión de caja" },
    { nombre: "REPORTES", descripcion: "Reportes de ventas y desempeño" },
    { nombre: "PRODUCTOS", descripcion: "Gestión de catálogo de productos" },
    { nombre: "EMPRESAS", descripcion: "Administración global de empresas (Super Admin)" },
    { nombre: "MODULOS", descripcion: "Gestión de permisos y roles (Super Admin)" },
  ];

  for (const mod of modules) {
    await prisma.modulos.upsert({
      where: { nombre: mod.nombre },
      update: { descripcion: mod.descripcion, is_active: true },
      create: {
        nombre: mod.nombre,
        descripcion: mod.descripcion,
        is_active: true,
        created_by: 1
      }
    });
    console.log(`Modulo ${mod.nombre} asegurado.`);
  }

  await prisma.$disconnect();
}

seedModules().catch(console.error);
