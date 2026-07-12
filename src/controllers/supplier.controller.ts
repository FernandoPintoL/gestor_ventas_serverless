import { Request, Response } from 'express';
import { supplierService } from '../services/supplier.service';
import {
  CreateSupplierSchema,
  FlexibleUpdateSupplierSchema,
  SearchSupplierQuerySchema,
  UpdateSupplierSchema,
} from '../schemas/supplier.schema';
import { handleControllerError, sendError, sendSuccess } from '../lib/http';

function statusForError(message: string): number {
  if (message === 'No autorizado') return 403;
  if (message === 'Proveedor no encontrado') return 404;
  if (message.startsWith('Se encontraron')) return 409;
  return 400;
}

export class SupplierController {
  async create(req: Request, res: Response): Promise<void> {
    try {
      const empresaId = (req as any).user?.empresa_id;
      if (!empresaId) {
        sendError(res, 401, 'No autorizado');
        return;
      }

      const validated = CreateSupplierSchema.parse(req.body);
      const supplier = await supplierService.create(empresaId, validated);
      sendSuccess(res, supplier, 201);
    } catch (error) {
      handleControllerError(res, error, 'Error al crear proveedor');
    }
  }

  async getAll(req: Request, res: Response): Promise<void> {
    try {
      const empresaId = (req as any).user?.empresa_id;
      if (!empresaId) {
        sendError(res, 401, 'No autorizado');
        return;
      }

      const suppliers = await supplierService.getAll(empresaId);
      sendSuccess(res, suppliers);
    } catch (error) {
      sendError(res, 500, 'Error al obtener proveedores');
    }
  }

  async search(req: Request, res: Response): Promise<void> {
    try {
      const empresaId = (req as any).user?.empresa_id;
      if (!empresaId) {
        sendError(res, 401, 'No autorizado');
        return;
      }

      const { q } = SearchSupplierQuerySchema.parse(req.query);
      const suppliers = await supplierService.search(empresaId, q);
      sendSuccess(res, suppliers);
    } catch (error) {
      handleControllerError(res, error, 'Error al buscar proveedores');
    }
  }

  async updateFlexible(req: Request, res: Response): Promise<void> {
    try {
      const empresaId = (req as any).user?.empresa_id;
      if (!empresaId) {
        sendError(res, 401, 'No autorizado');
        return;
      }

      const validated = FlexibleUpdateSupplierSchema.parse(req.body);
      const supplier = await supplierService.updateByIdentifier(
        empresaId,
        { id: validated.id, name: validated.name },
        validated.data
      );
      sendSuccess(res, supplier);
    } catch (error) {
      handleControllerError(res, error, 'Error al actualizar proveedor', statusForError);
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
      const supplier = await supplierService.getById(parseInt(id), empresaId);
      sendSuccess(res, supplier);
    } catch (error) {
      handleControllerError(res, error, 'Error al obtener proveedor', statusForError);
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
      const validated = UpdateSupplierSchema.parse(req.body);
      const supplier = await supplierService.update(parseInt(id), empresaId, validated);
      sendSuccess(res, supplier);
    } catch (error) {
      handleControllerError(res, error, 'Error al actualizar proveedor', statusForError);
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
      await supplierService.delete(parseInt(id), empresaId);
      sendSuccess(res, null, 200, 'Proveedor eliminado');
    } catch (error) {
      handleControllerError(res, error, 'Error al eliminar proveedor', statusForError);
    }
  }
}

export const supplierController = new SupplierController();
