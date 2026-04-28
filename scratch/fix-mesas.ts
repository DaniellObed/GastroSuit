import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  try {
    console.log('--- Fixing Mesas ---');
    
    // Asignar sucursal 1 a mesas de empresa 1
    const result1 = await prisma.mesas.updateMany({
      where: { 
        empresa_id: 1,
        sucursal_id: null
      },
      data: {
        sucursal_id: 1,
        piso: 'Planta Baja'
      }
    });
    console.log(`Updated ${result1.count} mesas for Empresa 1 -> Sucursal 1`);

    // Si hubiera mesas de empresa 2, podrías mapearlas aquí también
    const result2 = await prisma.mesas.updateMany({
      where: { 
        empresa_id: 2,
        sucursal_id: null
      },
      data: {
        sucursal_id: 2,
        piso: 'Planta Baja'
      }
    });
    console.log(`Updated ${result2.count} mesas for Empresa 2 -> Sucursal 2`);

    console.log('--- Done ---');
  } catch (error) {
    console.error('Error fixing mesas:', error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
