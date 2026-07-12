import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Iniciando seed...');

  // Crear empresa
  const company = await prisma.company.create({
    data: {
      name: 'Test Company',
      email: 'info@testcompany.com',
      phone: '+1234567890',
      address: '123 Main St',
      city: 'New York',
      active: true,
    },
  });
  console.log('✓ Empresa creada:', company.name);

  // Crear admin
  const adminPassword = await bcrypt.hash('Admin123!', 10);
  const admin = await prisma.user.create({
    data: {
      empresa_id: company.id,
      name: 'Admin User',
      usernick: 'admin',
      email: 'admin@test.com',
      password: adminPassword,
      activo: true,
      roles: ['admin'],
      permisos: ['usuarios.index', 'usuarios.create', 'usuarios.show', 'usuarios.edit'],
      can_access_web: true,
      can_access_mobile: true,
    },
  });
  console.log('✓ Admin creado:', admin.usernick);
  console.log('  Email:', admin.email);
  console.log('  Contraseña: Admin123!');

  // Crear editor
  const editorPassword = await bcrypt.hash('Editor123!', 10);
  const editor = await prisma.user.create({
    data: {
      empresa_id: company.id,
      name: 'Editor User',
      usernick: 'editor',
      email: 'editor@test.com',
      password: editorPassword,
      activo: true,
      roles: ['editor'],
      permisos: ['usuarios.show'],
      can_access_web: true,
      can_access_mobile: false,
    },
  });
  console.log('✓ Editor creado:', editor.usernick);
  console.log('  Email:', editor.email);
  console.log('  Contraseña: Editor123!');

  console.log('\n✅ Seed completado!');
}

main()
  .catch((e) => {
    console.error('❌ Error en seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
