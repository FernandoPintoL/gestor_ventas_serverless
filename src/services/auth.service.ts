import bcryptjs from 'bcryptjs';
import { signToken, hashToken } from '../lib/jwt';
import prisma from '../lib/prisma';
import { LoginInput, RegisterInput } from '../schemas/auth.schema';

export class AuthService {
  /**
   * Busca usuario por email o usernick
   */
  private async findUserByEmailOrUsername(identifier: string) {
    return prisma.user.findFirst({
      where: {
        OR: [
          { email: identifier },
          { usernick: identifier },
        ],
      },
    });
  }

  /**
   * Login: verifica credenciales y devuelve JWT + datos de usuario
   */
  async login(input: LoginInput, platform: 'web' | 'mobile' = 'web') {
    const user = await this.findUserByEmailOrUsername(input.email_or_username);

    if (!user) {
      throw new Error('Usuario o contraseña incorrectos');
    }

    if (!user.activo) {
      throw new Error('Usuario desactivado');
    }

    // Verificar acceso según plataforma
    if (platform === 'web' && !user.can_access_web) {
      throw new Error('Acceso denegado a plataforma web');
    }
    if (platform === 'mobile' && !user.can_access_mobile) {
      throw new Error('Acceso denegado a plataforma móvil');
    }

    // Verifica contraseña
    const passwordMatch = await bcryptjs.compare(input.password, user.password);
    if (!passwordMatch) {
      throw new Error('Usuario o contraseña incorrectos');
    }

    // Revoca tokens anteriores
    await prisma.personalAccessToken.deleteMany({
      where: {
        tokenable_id: user.id,
      },
    });

    // Genera nuevo JWT
    const token = signToken({ userId: user.id, email: user.email || undefined });
    const tokenHash = hashToken(token);

    // Almacena en DB
    await prisma.personalAccessToken.create({
      data: {
        tokenable_id: user.id,
        name: `${platform}-token`,
        token: tokenHash,
      },
    });

    return {
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email || undefined,
        usernick: user.usernick || undefined,
        empresa_id: user.empresa_id,
        activo: user.activo,
      },
      roles: user.roles,
      permisos: user.permisos,
    };
  }

  /**
   * Logout: revoca el token actual
   */
  async logout(userId: number, token: string) {
    const tokenHash = hashToken(token);
    await prisma.personalAccessToken.deleteMany({
      where: { token: tokenHash },
    });
  }

  /**
   * Refresh: revoca token anterior y genera uno nuevo
   */
  async refreshToken(userId: number, oldToken: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new Error('Usuario no encontrado');
    }

    // Revoca token anterior
    const oldTokenHash = hashToken(oldToken);
    await prisma.personalAccessToken.deleteMany({
      where: { token: oldTokenHash },
    });

    // Genera nuevo token
    const newToken = signToken({ userId: user.id, email: user.email || undefined });
    const newTokenHash = hashToken(newToken);

    await prisma.personalAccessToken.create({
      data: {
        tokenable_id: user.id,
        name: 'refresh-token',
        token: newTokenHash,
      },
    });

    return { token: newToken };
  }

  /**
   * Obtiene datos del usuario actual con roles y permisos
   */
  async getUserWithRolesAndPermissions(userId: number) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new Error('Usuario no encontrado');
    }

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      usernick: user.usernick,
      empresa_id: user.empresa_id,
      activo: user.activo,
      can_access_web: user.can_access_web,
      can_access_mobile: user.can_access_mobile,
      roles: user.roles,
      permisos: user.permisos,
    };
  }
}

export const authService = new AuthService();
