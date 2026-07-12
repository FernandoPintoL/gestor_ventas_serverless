import { Router } from 'express';
import { usersController } from '../controllers/users.controller';
import { authenticate } from '../middleware/authenticate';
import { authorize } from '../middleware/authorize';

const router = Router();

/**
 * GET /usuarios
 * Lista paginada de usuarios
 */
router.get(
  '/',
  authenticate,
  authorize('usuarios.index'),
  usersController.listUsers.bind(usersController)
);

/**
 * POST /usuarios
 * Crear nuevo usuario
 */
router.post(
  '/',
  authenticate,
  authorize('usuarios.create'),
  usersController.createUser.bind(usersController)
);

/**
 * GET /usuarios/:id
 * Ver detalle de usuario
 */
router.get(
  '/:id',
  authenticate,
  authorize('usuarios.show'),
  usersController.getUser.bind(usersController)
);

/**
 * PUT /usuarios/:id
 * Actualizar usuario
 */
router.put(
  '/:id',
  authenticate,
  authorize('usuarios.edit'),
  usersController.updateUser.bind(usersController)
);

/**
 * DELETE /usuarios/:id
 * Eliminar usuario
 */
router.delete(
  '/:id',
  authenticate,
  authorize('usuarios.delete'),
  usersController.deleteUser.bind(usersController)
);

/**
 * PATCH /usuarios/:id/toggle-status
 * Activar/desactivar usuario
 */
router.patch(
  '/:id/toggle-status',
  authenticate,
  authorize('usuarios.toggle-status'),
  usersController.toggleStatus.bind(usersController)
);

/**
 * POST /usuarios/:id/assign-role
 * Asignar rol a usuario
 */
router.post(
  '/:id/assign-role',
  authenticate,
  authorize('usuarios.manage-roles'),
  usersController.assignRole.bind(usersController)
);

/**
 * DELETE /usuarios/:id/remove-role
 * Remover rol de usuario
 */
router.delete(
  '/:id/remove-role',
  authenticate,
  authorize('usuarios.manage-roles'),
  usersController.removeRole.bind(usersController)
);

/**
 * POST /usuarios/:id/assign-permission
 * Asignar permiso a usuario
 */
router.post(
  '/:id/assign-permission',
  authenticate,
  authorize('usuarios.manage-permissions'),
  usersController.assignPermission.bind(usersController)
);

/**
 * DELETE /usuarios/:id/remove-permission
 * Remover permiso de usuario
 */
router.delete(
  '/:id/remove-permission',
  authenticate,
  authorize('usuarios.manage-permissions'),
  usersController.removePermission.bind(usersController)
);

/**
 * GET /roles
 * Listar todos los roles
 */
router.get(
  '/admin/roles',
  authenticate,
  authorize('permissions.index'),
  usersController.listRoles.bind(usersController)
);

/**
 * GET /permissions
 * Listar todos los permisos
 */
router.get(
  '/admin/permissions',
  authenticate,
  authorize('permissions.index'),
  usersController.listPermissions.bind(usersController)
);

export default router;
