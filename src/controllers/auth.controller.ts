import { Request, Response } from 'express';
import { authService } from '../services/auth.service';
import { LoginSchema } from '../schemas/auth.schema';
import { handleControllerError, sendError, sendSuccess } from '../lib/http';

export class AuthController {
  async login(req: Request, res: Response): Promise<void> {
    try {
      const validated = LoginSchema.parse(req.body);
      const result = await authService.login(validated, validated.platform);
      sendSuccess(res, result);
    } catch (error) {
      handleControllerError(res, error, 'Error en login', () => 401);
    }
  }

  async logout(req: Request, res: Response): Promise<void> {
    try {
      if (!req.user || !req.token) {
        sendError(res, 401, 'No autenticado');
        return;
      }

      await authService.logout(req.user.id, req.token);
      sendSuccess(res, null, 200, 'Logout exitoso');
    } catch (error) {
      sendError(res, 500, 'Error en logout');
    }
  }

  async getCurrentUser(req: Request, res: Response): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, 401, 'No autenticado');
        return;
      }

      const user = await authService.getUserWithRolesAndPermissions(req.user.id);
      sendSuccess(res, user);
    } catch (error) {
      handleControllerError(res, error, 'Error al obtener usuario', () => 404);
    }
  }

  async refreshToken(req: Request, res: Response): Promise<void> {
    try {
      if (!req.user || !req.token) {
        sendError(res, 401, 'No autenticado');
        return;
      }

      const result = await authService.refreshToken(req.user.id, req.token);
      sendSuccess(res, result);
    } catch (error) {
      handleControllerError(res, error, 'Error al renovar token', () => 401);
    }
  }
}

export const authController = new AuthController();
