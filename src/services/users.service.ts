import bcryptjs from 'bcryptjs';
import prisma from '../lib/prisma';
import {
  CreateUserInput,
  UpdateUserInput,
  AssignRoleInput,
  AssignPermissionInput,
  PaginationInput,
} from '../schemas/users.schema';

export class UsersService {
  /**
   * Lista usuarios con paginación y filtros
   */
  async listUsers(pagination: PaginationInput) {
    const page = Math.max(1, parseInt(pagination.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(pagination.limit) || 10));
    const skip = (page - 1) * limit;

    const where = pagination.search
      ? {
          OR: [
            { name: { contains: pagination.search, mode: 'insensitive' as const } },
            { email: { contains: pagination.search, mode: 'insensitive' as const } },
            { usernick: { contains: pagination.search, mode: 'insensitive' as const } },
          ],
        }
      : {};

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take: limit,
        select: {
          id: true,
          name: true,
          email: true,
          usernick: true,
          activo: true,
          roles: true,
          permisos: true,
          created_at: true,
        },
      }),
      prisma.user.count({ where }),
    ]);

    return {
      data: users,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Obtiene un usuario con sus roles y permisos
   */
  async getUser(userId: number) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new Error('Usuario no encontrado');
    }

    return user;
  }

  /**
   * Crea un nuevo usuario
   */
  async createUser(input: CreateUserInput, currentUserId: number) {
    // Obtener el usuario actual para conocer su empresa
    const currentUser = await prisma.user.findUnique({
      where: { id: currentUserId },
    });

    if (!currentUser) {
      throw new Error('Usuario actual no encontrado');
    }

    // Verifica que no exista el email/usernick
    const existing = await prisma.user.findFirst({
      where: {
        OR: [
          { email: input.email },
          { usernick: input.usernick },
        ],
      },
    });

    if (existing) {
      throw new Error('Email o usuario ya existe');
    }

    const hashedPassword = await bcryptjs.hash(input.password, 10);

    const user = await prisma.user.create({
      data: {
        name: input.name,
        email: input.email,
        usernick: input.usernick,
        password: hashedPassword,
        empresa_id: input.empresa_id ?? currentUser.empresa_id,
        can_access_web: input.can_access_web ?? true,
        can_access_mobile: input.can_access_mobile ?? true,
        roles: [],
        permisos: [],
      },
    });

    return user;
  }

  /**
   * Actualiza un usuario
   */
  async updateUser(userId: number, input: UpdateUserInput, currentUserId: number) {
    if (userId === currentUserId && (input as any).activo === false) {
      throw new Error('No puedes desactivarte a ti mismo');
    }

    const data: any = {};

    if (input.name) data.name = input.name;
    if (input.email) data.email = input.email;
    if (input.usernick) data.usernick = input.usernick;
    if (input.password) data.password = await bcryptjs.hash(input.password, 10);
    if (input.empresa_id !== undefined) data.empresa_id = input.empresa_id;
    if ((input as any).activo !== undefined) data.activo = (input as any).activo;
    if (input.can_access_web !== undefined) data.can_access_web = input.can_access_web;
    if (input.can_access_mobile !== undefined) data.can_access_mobile = input.can_access_mobile;

    const user = await prisma.user.update({
      where: { id: userId },
      data,
    });

    return user;
  }

  /**
   * Elimina un usuario
   */
  async deleteUser(userId: number, currentUserId: number) {
    if (userId === currentUserId) {
      throw new Error('No puedes eliminar tu propia cuenta');
    }

    // Prisma elimina tokens automáticamente con CASCADE
    await prisma.user.delete({
      where: { id: userId },
    });
  }

  /**
   * Toggle estado del usuario
   */
  async toggleUserStatus(userId: number, currentUserId: number) {
    if (userId === currentUserId) {
      throw new Error('No puedes cambiar tu propio estado');
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new Error('Usuario no encontrado');
    }

    return prisma.user.update({
      where: { id: userId },
      data: { activo: !user.activo },
    });
  }

  /**
   * Asigna un rol a un usuario (por nombre)
   */
  async assignRole(userId: number, input: AssignRoleInput) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new Error('Usuario no encontrado');
    }

    // Verifica que no esté ya asignado
    if (user.roles.includes(input.role_name)) {
      throw new Error('El rol ya está asignado a este usuario');
    }

    // Agrega el rol al array
    await prisma.user.update({
      where: { id: userId },
      data: {
        roles: {
          push: input.role_name,
        },
      },
    });
  }

  /**
   * Quita un rol a un usuario
   */
  async removeRole(userId: number, roleName: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new Error('Usuario no encontrado');
    }

    // Filtra el rol del array
    await prisma.user.update({
      where: { id: userId },
      data: {
        roles: user.roles.filter((r) => r !== roleName),
      },
    });
  }

  /**
   * Asigna un permiso directamente a un usuario (por nombre)
   */
  async assignPermission(userId: number, input: AssignPermissionInput) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new Error('Usuario no encontrado');
    }

    // Verifica que no esté ya asignado
    if (user.permisos.includes(input.permission_name)) {
      throw new Error('El permiso ya está asignado a este usuario');
    }

    // Agrega el permiso al array
    await prisma.user.update({
      where: { id: userId },
      data: {
        permisos: {
          push: input.permission_name,
        },
      },
    });
  }

  /**
   * Quita un permiso directo de un usuario
   */
  async removePermission(userId: number, permissionName: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new Error('Usuario no encontrado');
    }

    // Filtra el permiso del array
    await prisma.user.update({
      where: { id: userId },
      data: {
        permisos: user.permisos.filter((p) => p !== permissionName),
      },
    });
  }
}

export const usersService = new UsersService();
