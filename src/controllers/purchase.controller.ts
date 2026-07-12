import { Request, Response } from 'express';
import { purchaseService } from '../services/purchase.service';
import { CreatePurchaseSchema, SearchPurchaseQuerySchema } from '../schemas/purchase.schema';
import { handleControllerError, sendError, sendSuccess } from '../lib/http';

function statusForError(message: string): number {
  if (message === 'No autorizado') return 403;
  if (message === 'Compra no encontrada') return 404;
  if (message === 'La compra ya está anulada') return 409;
  return 400;
}

export class PurchaseController {
  // ===== PURCHASES =====

  async createPurchase(req: Request, res: Response): Promise<void> {
    try {
      const empresaId = (req as any).user?.empresa_id;
      if (!empresaId) {
        sendError(res, 401, 'No autorizado');
        return;
      }

      const validated = CreatePurchaseSchema.parse(req.body);
      const purchase = await purchaseService.createPurchase(empresaId, validated);
      sendSuccess(res, purchase, 201);
    } catch (error) {
      handleControllerError(res, error, 'Error al crear compra');
    }
  }

  async getPurchases(req: Request, res: Response): Promise<void> {
    try {
      const empresaId = (req as any).user?.empresa_id;
      if (!empresaId) {
        sendError(res, 401, 'No autorizado');
        return;
      }

      const purchases = await purchaseService.getPurchasesByCompany(empresaId);
      sendSuccess(res, purchases);
    } catch (error) {
      sendError(res, 500, 'Error al obtener compras');
    }
  }

  async getPurchaseById(req: Request, res: Response): Promise<void> {
    try {
      const empresaId = (req as any).user?.empresa_id;
      if (!empresaId) {
        sendError(res, 401, 'No autorizado');
        return;
      }

      const { id } = req.params;
      const purchase = await purchaseService.getPurchaseById(parseInt(id), empresaId);
      sendSuccess(res, purchase);
    } catch (error) {
      handleControllerError(res, error, 'Error al obtener compra', statusForError);
    }
  }

  async searchPurchases(req: Request, res: Response): Promise<void> {
    try {
      const empresaId = (req as any).user?.empresa_id;
      if (!empresaId) {
        sendError(res, 401, 'No autorizado');
        return;
      }

      const validated = SearchPurchaseQuerySchema.parse(req.query);
      const purchases = await purchaseService.search(empresaId, validated);
      sendSuccess(res, purchases);
    } catch (error) {
      handleControllerError(res, error, 'Error al buscar compras');
    }
  }

  async annulPurchase(req: Request, res: Response): Promise<void> {
    try {
      const empresaId = (req as any).user?.empresa_id;
      if (!empresaId) {
        sendError(res, 401, 'No autorizado');
        return;
      }

      const { id } = req.params;
      const purchase = await purchaseService.annulPurchase(parseInt(id), empresaId);
      sendSuccess(res, purchase);
    } catch (error) {
      handleControllerError(res, error, 'Error al anular compra', statusForError);
    }
  }
}

export const purchaseController = new PurchaseController();
