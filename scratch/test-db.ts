import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  try {
    console.log('--- Testing Database ---')
    // Listar sucursales
    const sucursales = await prisma.sucursales.findMany();
    console.log('--- Sucursales ---');
    console.log(sucursales);

    // Listar mesas
    const mesas = await prisma.mesas.findMany();
    console.log('\n--- Mesas ---');
    console.log(mesas);
  } catch (error: any) {
    console.error('Error testing mesas table:', error.message)
    if (error.code === 'P2021') {
      console.error('CRITICAL: The table "mesas" does not exist in the database.')
    }
  } finally {
    await prisma.$disconnect()
  }
}

main()
