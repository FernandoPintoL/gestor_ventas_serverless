import { Request, Response, NextFunction } from 'express';
import { sendError } from '../lib/http';

/**
 * Middleware para validar acceso según plataforma (web/mobile)
 * Usa datos ya cargados en req.user (sin queries adicionales)
 */
export function platformCheck(platform: 'web' | 'mobile') {
  return async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      if (!req.user) {
        sendError(res, 401, 'Usuario no autenticado');
        return;
      }

      const canAccess =
        platform === 'web'
          ? req.user.can_access_web
          : req.user.can_access_mobile;

      if (!canAccess) {
        sendError(res, 403, `Acceso denegado a ${platform}`);
        return;
      }

      next();
    } catch (error) {
      sendError(res, 500, 'Error al verificar acceso');
    }
  };
}
