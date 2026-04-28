const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function check() {
  try {
    const orders = await prisma.pedidos.findMany({
      where: {
        is_active: true,
        deleted_at: null,
        estado: { in: ['pendiente', 'completado'] }
      },
      include: {
        mesas: {
            select: { numero: true, estado: true }
        }
      }
    });
    console.log('Result:', JSON.stringify(orders, null, 2));
  } catch (e) {
    console.error(e);
  } finally {
    await prisma.$disconnect();
  }
}

check();
