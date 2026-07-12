import { Request, Response } from 'express';
import { saleService } from '../services/sale.service';
import { CreateSaleSchema, SearchSaleQuerySchema } from '../schemas/sale.schema';
import { handleControllerError, sendError, sendSuccess } from '../lib/http';

function statusForError(message: string): number {
  if (message === 'No autorizado') return 403;
  if (message === 'Venta no encontrada') return 404;
  if (message === 'La venta ya está anulada') return 409;
  return 400;
}

export class SaleController {
  async createSale(req: Request, res: Response): Promise<void> {
    try {
      const empresaId = (req as any).user?.empresa_id;
      if (!empresaId) {
        sendError(res, 401, 'No autorizado');
        return;
      }

      const validated = CreateSaleSchema.parse(req.body);
      const sale = await saleService.createSale(empresaId, validated);
      sendSuccess(res, sale, 201);
    } catch (error) {
      handleControllerError(res, error, 'Error al crear venta');
    }
  }

  async getSales(req: Request, res: Response): Promise<void> {
    try {
      const empresaId = (req as any).user?.empresa_id;
      if (!empresaId) {
        sendError(res, 401, 'No autorizado');
        return;
      }

      const sales = await saleService.getSalesByCompany(empresaId);
      sendSuccess(res, sales);
    } catch (error) {
      sendError(res, 500, 'Error al obtener ventas');
    }
  }

  async getSaleById(req: Request, res: Response): Promise<void> {
    try {
      const empresaId = (req as any).user?.empresa_id;
      if (!empresaId) {
        sendError(res, 401, 'No autorizado');
        return;
      }

      const { id } = req.params;
      const sale = await saleService.getSaleById(parseInt(id), empresaId);
      sendSuccess(res, sale);
    } catch (error) {
      handleControllerError(res, error, 'Error al obtener venta', statusForError);
    }
  }

  async searchSales(req: Request, res: Response): Promise<void> {
    try {
      const empresaId = (req as any).user?.empresa_id;
      if (!empresaId) {
        sendError(res, 401, 'No autorizado');
        return;
      }

      const validated = SearchSaleQuerySchema.parse(req.query);
      const sales = await saleService.search(empresaId, validated);
      sendSuccess(res, sales);
    } catch (error) {
      handleControllerError(res, error, 'Error al buscar ventas');
    }
  }

  async annulSale(req: Request, res: Response): Promise<void> {
    try {
      const empresaId = (req as any).user?.empresa_id;
      if (!empresaId) {
        sendError(res, 401, 'No autorizado');
        return;
      }

      const { id } = req.params;
      const sale = await saleService.annulSale(parseInt(id), empresaId);
      sendSuccess(res, sale);
    } catch (error) {
      handleControllerError(res, error, 'Error al anular venta', statusForError);
    }
  }
}

export const saleController = new SaleController();
