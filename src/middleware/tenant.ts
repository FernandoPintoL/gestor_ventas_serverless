import { Request, Response, NextFunction } from 'express';
import { sendError } from '../lib/http';

declare global {
  namespace Express {
    interface Request {
      tenantId?: number;
    }
  }
}

/**
 * Middleware que obtiene el tenant (empresa) del usuario autenticado
 * y lo adjunta a req.tenantId
 */
export const requireTenant = (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) {
      sendError(res, 401, 'No autenticado');
      return;
    }

    req.tenantId = req.user.empresa_id;
    next();
  } catch (error) {
    sendError(res, 500, 'Error en validación de tenant');
  }
};

/**
 * Middleware que verifica que el usuario tenga acceso a una empresa específica
 */
export const verifyTenantAccess = (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) {
      sendError(res, 401, 'No autenticado');
      return;
    }

    const companyId = parseInt(req.params.id || req.params.companyId || req.body.empresa_id);

    if (isNaN(companyId)) {
      sendError(res, 400, 'ID de empresa inválido');
      return;
    }

    // Por ahora, solo verificamos que la empresa del usuario coincida
    // Más adelante, aquí podríamos permitir acceso cruzado si el usuario tiene permisos
    if (req.user.empresa_id !== companyId) {
      sendError(res, 403, 'No tienes acceso a esta empresa');
      return;
    }

    req.tenantId = companyId;
    next();
  } catch (error) {
    sendError(res, 500, 'Error en validación de tenant');
  }
};
