const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  console.log('\n📦 PRODUCTOS EN LA BASE DE DATOS:\n');

  const products = await prisma.product.findMany({
    include: {
      category: true,
      companies: true,
    },
  });

  if (products.length === 0) {
    console.log('❌ No hay productos en la base de datos');
    return;
  }

  products.forEach((p, i) => {
    console.log(`${i + 1}. ID: ${p.id}`);
    console.log(`   Nombre: ${p.name}`);
    console.log(`   Código: ${p.codigo}`);
    console.log(`   Categoría: ${p.category?.name}`);
    console.log(`   Precio Compra: ${p.precio_compra}`);
    console.log(`   Precio Venta: ${p.precio_venta}`);
    console.log(`   Empresas: ${p.companies.length}`);
    console.log('');
  });
}

main()
  .catch((e) => console.error(e))
  .finally(async () => await prisma.$disconnect());
