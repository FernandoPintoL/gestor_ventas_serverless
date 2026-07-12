import { Request, Response, NextFunction } from 'express';
import { verifyToken, hashToken } from '../lib/jwt';
import prisma from '../lib/prisma';
import { sendError } from '../lib/http';

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: number;
        email?: string;
        empresa_id: number;
        roles: string[];
        permisos: string[];
        can_access_web: boolean;
        can_access_mobile: boolean;
      };
      token?: string;
    }
  }
}

export async function authenticate(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      sendError(res, 401, 'Token no proporcionado');
      return;
    }

    const token = authHeader.substring(7);
    const tokenHash = hashToken(token);

    // Verifica que el token existe en DB
    const dbToken = await prisma.personalAccessToken.findUnique({
      where: { token: tokenHash },
    });

    if (!dbToken) {
      sendError(res, 401, 'Token inválido o revocado');
      return;
    }

    // Verifica la firma del JWT
    const payload = verifyToken(token);

    // Carga el usuario
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
    });

    if (!user || !user.activo) {
      sendError(res, 401, 'Usuario inactivo o no encontrado');
      return;
    }

    req.user = {
      id: user.id,
      email: user.email || undefined,
      empresa_id: user.empresa_id,
      roles: user.roles,
      permisos: user.permisos,
      can_access_web: user.can_access_web,
      can_access_mobile: user.can_access_mobile,
    };
    req.token = token;

    next();
  } catch (error) {
    sendError(res, 401, 'Token inválido o expirado');
  }
}
