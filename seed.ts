import prisma from './src/lib/prisma';
import bcryptjs from 'bcryptjs';

async function main() {
  // Crea usuario admin
  const hashedPassword = await bcryptjs.hash('password123', 10);

  const user = await prisma.user.create({
    data: {
      name: 'Admin User',
      email: 'admin@test.com',
      usernick: 'admin',
      password: hashedPassword,
      activo: true,
      roles: ['admin'],
      permisos: [
        'usuarios.index',
        'usuarios.create',
        'usuarios.show',
        'usuarios.edit',
        'usuarios.delete',
        'usuarios.toggle-status',
        'usuarios.manage-roles',
        'usuarios.manage-permissions',
        'permissions.index',
      ],
      can_access_web: true,
      can_access_mobile: true,
    },
  });

  console.log('✅ Usuario admin creado:', user);
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
