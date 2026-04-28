import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Sembrando catálogos SAT para GastroSuite...')

  // ── Regímenes Fiscales ──────────────────────────────────────────
  const regimenes = [
    { clave: '601', descripcion: 'General de Ley Personas Morales', fisica: false, moral: true },
    { clave: '605', descripcion: 'Sueldos y Salarios e Ingresos Asimilados a Salarios', fisica: true, moral: false },
    { clave: '606', descripcion: 'Arrendamiento', fisica: true, moral: false },
    { clave: '612', descripcion: 'Personas Físicas con Actividades Empresariales y Profesionales', fisica: true, moral: false },
    { clave: '616', descripcion: 'Sin obligaciones fiscales', fisica: true, moral: false },
    { clave: '621', descripcion: 'Incorporación Fiscal', fisica: true, moral: false },
    { clave: '622', descripcion: 'Actividades Agrícolas, Ganaderas, Silvícolas y Pesqueras', fisica: true, moral: true },
    { clave: '625', descripcion: 'Régimen de las Actividades Empresariales con ingresos a través de Plataformas Tecnológicas', fisica: true, moral: false },
    { clave: '626', descripcion: 'Régimen Simplificado de Confianza', fisica: true, moral: true },
  ]
  for (const r of regimenes) {
    await prisma.sat_regimenes_fiscales.upsert({ where: { clave: r.clave }, update: r, create: r })
  }
  console.log(`  ✅ ${regimenes.length} regímenes fiscales`)

  // ── Usos CFDI ──────────────────────────────────────────────────
  const usos = [
    { clave: 'G01', descripcion: 'Adquisición de mercancias', fisica: true, moral: true },
    { clave: 'G03', descripcion: 'Gastos en general', fisica: true, moral: true },
    { clave: 'D01', descripcion: 'Honorarios médicos, dentales y gastos hospitalarios', fisica: true, moral: false },
    { clave: 'S01', descripcion: 'Sin efectos fiscales', fisica: true, moral: true },
    { clave: 'CP01', descripcion: 'Pagos', fisica: true, moral: true },
    { clave: 'CN01', descripcion: 'Nómina', fisica: true, moral: false },
  ]
  for (const u of usos) {
    await prisma.sat_usos_cfdi.upsert({ where: { clave: u.clave }, update: u, create: u })
  }
  console.log(`  ✅ ${usos.length} usos CFDI`)

  // ── Claves Unidades SAT (restaurantes) ─────────────────────────
  const unidades = [
    { clave: 'H87', nombre: 'Pieza', descripcion: 'Unidad de conteo' },
    { clave: 'KGM', nombre: 'Kilogramo', descripcion: 'Unidad de masa' },
    { clave: 'GRM', nombre: 'Gramo', descripcion: 'Unidad de masa' },
    { clave: 'LTR', nombre: 'Litro', descripcion: 'Unidad de volumen' },
    { clave: 'MLT', nombre: 'Mililitro', descripcion: 'Unidad de volumen' },
    { clave: 'XBX', nombre: 'Caja', descripcion: 'Contenedor' },
    { clave: 'ACT', nombre: 'Actividad', descripcion: 'Servicio o actividad' },
    { clave: 'E48', nombre: 'Servicio', descripcion: 'Unidad de servicio' },
  ]
  for (const u of unidades) {
    await prisma.sat_claves_unidades.upsert({ where: { clave: u.clave }, update: u, create: u })
  }
  console.log(`  ✅ ${unidades.length} claves de unidades SAT`)

  // ── Claves Productos SAT (restaurantes) ───────────────────────
  const productos = [
    { clave: '90101501', descripcion: 'Restaurantes' },
    { clave: '90101502', descripcion: 'Servicios de catering' },
    { clave: '90101503', descripcion: 'Cafeterías' },
    { clave: '90101504', descripcion: 'Bares y cantinas' },
    { clave: '50171500', descripcion: 'Bebidas no alcohólicas' },
    { clave: '50171600', descripcion: 'Bebidas alcohólicas' },
    { clave: '50101500', descripcion: 'Carnes de res' },
    { clave: '50101600', descripcion: 'Aves de corral' },
    { clave: '50101700', descripcion: 'Mariscos y pescados' },
    { clave: '50131600', descripcion: 'Verduras y hortalizas' },
    { clave: '50131700', descripcion: 'Frutas' },
    { clave: '50161500', descripcion: 'Productos de panadería' },
    { clave: '50161600', descripcion: 'Productos de tortillería' },
  ]
  for (const p of productos) {
    await prisma.sat_claves_productos.upsert({ where: { clave: p.clave }, update: p, create: p })
  }
  console.log(`  ✅ ${productos.length} claves de productos SAT`)

  // ── Tipos de movimiento de inventario ─────────────────────────
  const tiposMovimiento = [
    { nombre: 'Entrada por compra', naturaleza: 'ENTRADA' as const, created_by: 1 },
    { nombre: 'Salida por venta', naturaleza: 'SALIDA' as const, created_by: 1 },
    { nombre: 'Ajuste de inventario entrada', naturaleza: 'AJUSTE' as const, created_by: 1 },
    { nombre: 'Ajuste de inventario salida', naturaleza: 'AJUSTE' as const, created_by: 1 },
    { nombre: 'Entrada por devolución', naturaleza: 'ENTRADA' as const, created_by: 1 },
    { nombre: 'Salida por merma', naturaleza: 'SALIDA' as const, created_by: 1 },
    { nombre: 'Traspaso entre almacenes entrada', naturaleza: 'ENTRADA' as const, created_by: 1 },
    { nombre: 'Traspaso entre almacenes salida', naturaleza: 'SALIDA' as const, created_by: 1 },
  ]
  for (const t of tiposMovimiento) {
    const exists = await prisma.cat_tipos_movimiento_inventario.findFirst({ where: { nombre: t.nombre } })
    if (!exists) await prisma.cat_tipos_movimiento_inventario.create({ data: t })
  }
  console.log(`  ✅ ${tiposMovimiento.length} tipos de movimiento de inventario`)

  console.log('\n🎉 Catálogos SAT sembrados correctamente.')
}

main()
  .catch((e) => {
    console.error('❌ Error en seed:', e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
