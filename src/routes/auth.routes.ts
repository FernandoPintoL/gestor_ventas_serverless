import { Router } from 'express';
import { authController } from '../controllers/auth.controller';
import { authenticate } from '../middleware/authenticate';
import { platformCheck } from '../middleware/platform';

const router = Router();

/**
 * POST /auth/login
 * Login por email o usernick
 */
router.post('/login', authController.login.bind(authController));

/**
 * POST /auth/logout
 * Revoca token actual
 */
router.post('/logout', authenticate, authController.logout.bind(authController));

/**
 * GET /auth/user
 * Datos del usuario autenticado + roles + permisos
 */
router.get(
  '/user',
  authenticate,
  platformCheck('web'),
  authController.getCurrentUser.bind(authController)
);

/**
 * POST /auth/refresh
 * Renueva el JWT
 */
router.post('/refresh', authenticate, authController.refreshToken.bind(authController));

export default router;
