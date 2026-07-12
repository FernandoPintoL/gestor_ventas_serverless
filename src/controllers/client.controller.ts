import { Request, Response } from 'express';
import { clientService } from '../services/client.service';
import {
  CreateClientSchema,
  FlexibleUpdateClientSchema,
  SearchClientQuerySchema,
  UpdateClientSchema,
} from '../schemas/client.schema';
import { handleControllerError, sendError, sendSuccess } from '../lib/http';

function statusForError(message: string): number {
  if (message === 'No autorizado') return 403;
  if (message === 'Cliente no encontrado') return 404;
  if (message.startsWith('Ya existe un cliente')) return 409;
  if (message.startsWith('Se encontraron')) return 409;
  return 400;
}

export class ClientController {
  async create(req: Request, res: Response): Promise<void> {
    try {
      const empresaId = (req as any).user?.empresa_id;
      if (!empresaId) {
        sendError(res, 401, 'No autorizado');
        return;
      }

      const validated = CreateClientSchema.parse(req.body);
      const client = await clientService.create(empresaId, validated);
      sendSuccess(res, client, 201);
    } catch (error) {
      handleControllerError(res, error, 'Error al crear cliente', statusForError);
    }
  }

  async getAll(req: Request, res: Response): Promise<void> {
    try {
      const empresaId = (req as any).user?.empresa_id;
      if (!empresaId) {
        sendError(res, 401, 'No autorizado');
        return;
      }

      const clients = await clientService.getAll(empresaId);
      sendSuccess(res, clients);
    } catch (error) {
      sendError(res, 500, 'Error al obtener clientes');
    }
  }

  async search(req: Request, res: Response): Promise<void> {
    try {
      const empresaId = (req as any).user?.empresa_id;
      if (!empresaId) {
        sendError(res, 401, 'No autorizado');
        return;
      }

      const { q } = SearchClientQuerySchema.parse(req.query);
      const clients = await clientService.search(empresaId, q);
      sendSuccess(res, clients);
    } catch (error) {
      handleControllerError(res, error, 'Error al buscar clientes');
    }
  }

  async getById(req: Request, res: Response): Promise<void> {
    try {
      const empresaId = (req as any).user?.empresa_id;
      if (!empresaId) {
        sendError(res, 401, 'No autorizado');
        return;
      }

      const { id } = req.params;
      const client = await clientService.getById(parseInt(id), empresaId);
      sendSuccess(res, client);
    } catch (error) {
      handleControllerError(res, error, 'Error al obtener cliente', statusForError);
    }
  }

  async update(req: Request, res: Response): Promise<void> {
    try {
      const empresaId = (req as any).user?.empresa_id;
      if (!empresaId) {
        sendError(res, 401, 'No autorizado');
        return;
      }

      const { id } = req.params;
      const validated = UpdateClientSchema.parse(req.body);
      const client = await clientService.update(parseInt(id), empresaId, validated);
      sendSuccess(res, client);
    } catch (error) {
      handleControllerError(res, error, 'Error al actualizar cliente', statusForError);
    }
  }

  async updateFlexible(req: Request, res: Response): Promise<void> {
    try {
      const empresaId = (req as any).user?.empresa_id;
      if (!empresaId) {
        sendError(res, 401, 'No autorizado');
        return;
      }

      const validated = FlexibleUpdateClientSchema.parse(req.body);
      const client = await clientService.updateByIdentifier(
        empresaId,
        { id: validated.id, ci: validated.ci, name: validated.name },
        validated.data
      );
      sendSuccess(res, client);
    } catch (error) {
      handleControllerError(res, error, 'Error al actualizar cliente', statusForError);
    }
  }

  async delete(req: Request, res: Response): Promise<void> {
    try {
      const empresaId = (req as any).user?.empresa_id;
      if (!empresaId) {
        sendError(res, 401, 'No autorizado');
        return;
      }

      const { id } = req.params;
      await clientService.delete(parseInt(id), empresaId);
      sendSuccess(res, null, 200, 'Cliente eliminado');
    } catch (error) {
      handleControllerError(res, error, 'Error al eliminar cliente', statusForError);
    }
  }
}

export const clientController = new ClientController();
