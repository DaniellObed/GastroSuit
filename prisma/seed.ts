import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log("Iniciando seed...");

  // 1. Crear un Plan básico
  let plan = await prisma.planes.findFirst();
  if (!plan) {
    plan = await prisma.planes.create({
      data: {
        nombre: 'Plan Básico',
        precio: 0,
        descripcion: 'Plan por defecto',
        created_by: 1
      }
    });
  }

  // 2. Crear Empresa y Sucursal Matriz
  let empresa = await prisma.empresas.findFirst();
  if (!empresa) {
    empresa = await prisma.empresas.create({
      data: {
        nombre: 'GastroSuite Principal',
        email: 'admin@gastrosuite.com',
        plan_id: plan.id,
        created_by: 1
      }
    });
  }

  let sucursal = await prisma.sucursales.findFirst();
  if (!sucursal) {
    sucursal = await prisma.sucursales.create({
      data: {
        empresa_id: empresa.id,
        nombre: 'Matriz Principal',
        created_by: 1
      }
    });
  }

  // 3. Crear los Roles
  const roles = ['SUPER_ADMIN', 'ADMIN', 'CASHIER', 'KITCHEN', 'WAITER'];
  for (const roleName of roles) {
    const existing = await prisma.cat_roles.findFirst({ where: { nombre: roleName } });
    if (!existing) {
      await prisma.cat_roles.create({
        data: {
          nombre: roleName,
          descripcion: `Rol de ${roleName.toLowerCase()}`,
          created_by: 1
        },
      });
    }
  }
  
  const superAdminRole = await prisma.cat_roles.findFirst({ where: { nombre: 'SUPER_ADMIN' } });
  if (!superAdminRole) throw new Error("No se pudo crear el rol SUPER_ADMIN");

  const adminRole = await prisma.cat_roles.findFirst({ where: { nombre: 'ADMIN' } });
  if (!adminRole) throw new Error("No se pudo crear el rol ADMIN");

  // 4. Crear el Usuario Súper Administrador
  const email = 'danielobedrodriguez@gmail.com';
  const password_hash = await bcrypt.hash('12345678', 10);

  let adminUser = await prisma.usuarios.findFirst({ where: { email } });
  if (!adminUser) {
    adminUser = await prisma.usuarios.create({
      data: {
        email,
        password_hash,
        nombre: 'Daniel Obed',
        apellido_paterno: 'Rodriguez',
        apellido_materno: '',
        empresa_id: empresa.id,
        sucursal_id: sucursal.id,
        created_by: 1,
        rol_id: superAdminRole.id,
      },
    });
  } else {
    adminUser = await prisma.usuarios.update({
      where: { id: adminUser.id },
      data: { password_hash, is_active: true }
    });
  }

  // 5. Crear un módulo por defecto (Ej: DASHBOARD)
  let dashboardMod = await prisma.modulos.findFirst({ where: { nombre: "DASHBOARD" } });
  if (!dashboardMod) {
    dashboardMod = await prisma.modulos.create({
      data: { nombre: "DASHBOARD", descripcion: "Módulo principal", is_active: true, created_by: 1 }
    });
  }

  // 6. Asignar todos los permisos al usuario admin en el dashboard
  const userMod = await prisma.usuario_modulos.findFirst({
    where: { usuario_id: adminUser.id, modulo_id: dashboardMod.id }
  });
  if (!userMod) {
    await prisma.usuario_modulos.create({
      data: {
        usuario_id: adminUser.id,
        modulo_id: dashboardMod.id,
        puede_ver: true,
        puede_crear: true,
        puede_editar: true,
        puede_eliminar: true,
        created_by: 1
      }
    });
  }

  // 5. Crear Métodos de Pago
  const metodosPago = ['Efectivo', 'Tarjeta de Crédito', 'Tarjeta de Débito', 'Transferencia'];
  for (const nombre of metodosPago) {
    const existing = await prisma.cat_metodos_pago.findFirst({ where: { nombre } });
    if (!existing) {
      await prisma.cat_metodos_pago.create({
        data: { nombre, created_at: new Date(), created_by: adminUser.id }
      });
    }
  }

  // 6. Crear Unidades de Medida
  const unidades = [{ nombre: 'Pieza', abreviatura: 'Pza' }, { nombre: 'Litro', abreviatura: 'L' }];
  for (const u of unidades) {
    const existing = await prisma.cat_unidades_medida.findFirst({ where: { abreviatura: u.abreviatura } });
    if (!existing) {
      await prisma.cat_unidades_medida.create({
        data: { ...u, created_by: adminUser.id }
      });
    }
  }
  const pzaUnidad = await prisma.cat_unidades_medida.findFirst({ where: { abreviatura: 'Pza' } });

  // 7. Crear Mesas
  const mesas = ['Mesa 1', 'Mesa 2', 'Mesa 3', 'Mesa 4', 'Barra 1', 'Barra 2', 'Llevar'];
  for (const numero of mesas) {
    const existing = await prisma.mesas.findFirst({ where: { empresa_id: empresa.id, numero } });
    if (!existing) {
      await prisma.mesas.create({
        data: { empresa_id: empresa.id, numero, capacidad: 4, created_by: adminUser.id }
      });
    }
  }

  // 8. Crear Categorías
  const categorias = ['Comida', 'Bebidas', 'Postres', 'Desayunos'];
  for (const nombre of categorias) {
    const existing = await prisma.categorias.findFirst({ where: { empresa_id: empresa.id, nombre } });
    if (!existing) {
      await prisma.categorias.create({
        data: { empresa_id: empresa.id, nombre, created_by: adminUser.id }
      });
    }
  }
  const comidaCat = await prisma.categorias.findFirst({ where: { nombre: 'Comida', empresa_id: empresa.id } });
  const bebidaCat = await prisma.categorias.findFirst({ where: { nombre: 'Bebidas', empresa_id: empresa.id } });

  // 9. Crear Productos Mock
  const productos = [
    { nombre: 'Hamburguesa Especial', codigo: 'HAMB-01', precio: 120, cat_id: comidaCat?.id },
    { nombre: 'Tacos al Pastor (Orden)', codigo: 'TACO-01', precio: 85, cat_id: comidaCat?.id },
    { nombre: 'Refresco 355ml', codigo: 'REF-01', precio: 25, cat_id: bebidaCat?.id },
    { nombre: 'Cerveza Nacional', codigo: 'CERV-01', precio: 45, cat_id: bebidaCat?.id },
  ];

  for (const p of productos) {
    const existing = await prisma.productos.findFirst({ where: { empresa_id: empresa.id, codigo: p.codigo } });
    if (!existing) {
      const nuevoProducto = await prisma.productos.create({
        data: {
          empresa_id: empresa.id,
          nombre: p.nombre,
          codigo: p.codigo,
          categoria_id: p.cat_id!,
          unidad_medida_id: pzaUnidad!.id,
          created_by: adminUser.id,
        }
      });

      const prodUnidad = await prisma.producto_unidades.create({
        data: {
          empresa_id: empresa.id,
          producto_id: nuevoProducto.id,
          unidad_id: pzaUnidad!.id,
          factor: 1,
          es_base: true,
          es_venta: true,
          created_by: adminUser.id
        }
      });

      await prisma.producto_precios.create({
        data: {
          producto_id: nuevoProducto.id,
          producto_unidad_id: prodUnidad.id,
          precio_venta: p.precio,
          created_by: adminUser.id
        }
      });
    }
  }

  // 10. Crear un cliente por defecto
  const cliente = await prisma.clientes.findFirst({ where: { empresa_id: empresa.id, nombre: 'Venta Mostrador' } });
  if (!cliente) {
    await prisma.clientes.create({
      data: {
        empresa_id: empresa.id,
        nombre: 'Venta Mostrador',
        created_by: adminUser.id
      }
    });
  }

  console.log("=========================================");
  console.log("✅ Seed completado con éxito");
  console.log("Admin:", adminUser.email);
  console.log("Tablas, Productos y Categorías listos.");
  console.log("=========================================");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
