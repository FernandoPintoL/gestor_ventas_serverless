import { Request, Response } from 'express';
import { usersService } from '../services/users.service';
import {
  CreateUserSchema,
  UpdateUserSchema,
  AssignRoleSchema,
  AssignPermissionSchema,
  PaginationSchema,
} from '../schemas/users.schema';
import { handleControllerError, sendError, sendSuccess } from '../lib/http';

export class UsersController {
  async listUsers(req: Request, res: Response): Promise<void> {
    try {
      const validated = PaginationSchema.parse(req.query);
      const result = await usersService.listUsers(validated);
      sendSuccess(res, result);
    } catch (error) {
      handleControllerError(res, error, 'Error al listar usuarios');
    }
  }

  async getUser(req: Request, res: Response): Promise<void> {
    try {
      const userId = parseInt(req.params.id);
      if (isNaN(userId)) {
        sendError(res, 400, 'ID inválido');
        return;
      }

      const user = await usersService.getUser(userId);
      sendSuccess(res, user);
    } catch (error) {
      handleControllerError(res, error, 'Error al obtener usuario', () => 404);
    }
  }

  async createUser(req: Request, res: Response): Promise<void> {
    try {
      const validated = CreateUserSchema.parse(req.body);
      const user = await usersService.createUser(validated, req.user?.id || 0);
      sendSuccess(res, user, 201);
    } catch (error) {
      handleControllerError(res, error, 'Error al crear usuario');
    }
  }

  async updateUser(req: Request, res: Response): Promise<void> {
    try {
      const userId = parseInt(req.params.id);
      if (isNaN(userId)) {
        sendError(res, 400, 'ID inválido');
        return;
      }

      const validated = UpdateUserSchema.parse(req.body);
      const user = await usersService.updateUser(userId, validated, req.user?.id || 0);
      sendSuccess(res, user);
    } catch (error) {
      handleControllerError(res, error, 'Error al actualizar usuario');
    }
  }

  async deleteUser(req: Request, res: Response): Promise<void> {
    try {
      const userId = parseInt(req.params.id);
      if (isNaN(userId)) {
        sendError(res, 400, 'ID inválido');
        return;
      }

      await usersService.deleteUser(userId, req.user?.id || 0);
      sendSuccess(res, null, 200, 'Usuario eliminado');
    } catch (error) {
      handleControllerError(res, error, 'Error al eliminar usuario');
    }
  }

  async toggleStatus(req: Request, res: Response): Promise<void> {
    try {
      const userId = parseInt(req.params.id);
      if (isNaN(userId)) {
        sendError(res, 400, 'ID inválido');
        return;
      }

      const user = await usersService.toggleUserStatus(userId, req.user?.id || 0);
      sendSuccess(res, user);
    } catch (error) {
      handleControllerError(res, error, 'Error al cambiar estado');
    }
  }

  async assignRole(req: Request, res: Response): Promise<void> {
    try {
      const userId = parseInt(req.params.id);
      if (isNaN(userId)) {
        sendError(res, 400, 'ID inválido');
        return;
      }

      const validated = AssignRoleSchema.parse(req.body);
      await usersService.assignRole(userId, validated);
      sendSuccess(res, null, 201, 'Rol asignado');
    } catch (error) {
      handleControllerError(res, error, 'Error al asignar rol');
    }
  }

  async removeRole(req: Request, res: Response): Promise<void> {
    try {
      const userId = parseInt(req.params.id);
      const roleName = req.body.role_name;

      if (isNaN(userId) || !roleName) {
        sendError(res, 400, 'ID o nombre de rol inválido');
        return;
      }

      await usersService.removeRole(userId, roleName);
      sendSuccess(res, null, 200, 'Rol removido');
    } catch (error) {
      sendError(res, 500, 'Error al remover rol');
    }
  }

  async assignPermission(req: Request, res: Response): Promise<void> {
    try {
      const userId = parseInt(req.params.id);
      if (isNaN(userId)) {
        sendError(res, 400, 'ID inválido');
        return;
      }

      const validated = AssignPermissionSchema.parse(req.body);
      await usersService.assignPermission(userId, validated);
      sendSuccess(res, null, 201, 'Permiso asignado');
    } catch (error) {
      handleControllerError(res, error, 'Error al asignar permiso');
    }
  }

  async removePermission(req: Request, res: Response): Promise<void> {
    try {
      const userId = parseInt(req.params.id);
      const permissionName = req.body.permission_name;

      if (isNaN(userId) || !permissionName) {
        sendError(res, 400, 'ID o nombre de permiso inválido');
        return;
      }

      await usersService.removePermission(userId, permissionName);
      sendSuccess(res, null, 200, 'Permiso removido');
    } catch (error) {
      sendError(res, 500, 'Error al remover permiso');
    }
  }

  async listRoles(req: Request, res: Response): Promise<void> {
    try {
      // Retorna lista de roles disponibles del sistema
      const roles = [
        { name: 'admin', description: 'Administrador del sistema' },
        { name: 'editor', description: 'Editor de contenidos' },
        { name: 'viewer', description: 'Visualizador' },
      ];
      sendSuccess(res, roles);
    } catch (error) {
      sendError(res, 500, 'Error al listar roles');
    }
  }

  async listPermissions(req: Request, res: Response): Promise<void> {
    try {
      // Retorna lista de permisos disponibles del sistema
      const permissions = [
        { name: 'usuarios.index', description: 'Listar usuarios' },
        { name: 'usuarios.create', description: 'Crear usuarios' },
        { name: 'usuarios.show', description: 'Ver usuario' },
        { name: 'usuarios.edit', description: 'Editar usuario' },
        { name: 'usuarios.delete', description: 'Eliminar usuario' },
        { name: 'usuarios.toggle-status', description: 'Cambiar estado de usuario' },
        { name: 'usuarios.manage-roles', description: 'Gestionar roles' },
        { name: 'usuarios.manage-permissions', description: 'Gestionar permisos' },
        { name: 'permissions.index', description: 'Ver permisos y roles' },
      ];
      sendSuccess(res, permissions);
    } catch (error) {
      sendError(res, 500, 'Error al listar permisos');
    }
  }
}

export const usersController = new UsersController();
