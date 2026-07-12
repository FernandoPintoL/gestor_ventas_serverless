import { Request, Response, NextFunction } from 'express';
import { sendError } from '../lib/http';

/**
 * Middleware para verificar si el usuario tiene un permiso específico
 * Verifica los permisos en memoria (sin queries a BD)
 */
export function authorize(requiredPermission: string) {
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

      // Verifica si el permiso está en el array de permisos del usuario
      if (req.user.permisos.includes(requiredPermission)) {
        next();
        return;
      }

      sendError(res, 403, `Permiso requerido: ${requiredPermission}`);
    } catch (error) {
      sendError(res, 500, 'Error al verificar permisos');
    }
  };
}
