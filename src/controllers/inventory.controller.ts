import { Request, Response } from 'express';
import { inventoryService } from '../services/inventory.service';
import { CreateWarehouseSchema, SetStockSchema, UpdateWarehouseSchema } from '../schemas/warehouse.schema';
import { handleControllerError, sendError, sendSuccess } from '../lib/http';

function statusForWarehouseError(message: string): number {
  return message === 'Almacén no encontrado' ? 404 : 400;
}

function statusForStockError(message: string): number {
  return message.includes('no encontrado') ? 404 : 400;
}

export class InventoryController {
  // ===== WAREHOUSES =====

  async createWarehouse(req: Request, res: Response): Promise<void> {
    try {
      const validated = CreateWarehouseSchema.parse(req.body);
      const warehouse = await inventoryService.createWarehouse(validated);
      sendSuccess(res, warehouse, 201);
    } catch (error) {
      handleControllerError(res, error, 'Error al crear almacén');
    }
  }

  async getWarehouses(req: Request, res: Response): Promise<void> {
    try {
      const warehouses = await inventoryService.getAllWarehouses();
      sendSuccess(res, warehouses);
    } catch (error) {
      sendError(res, 500, 'Error al obtener almacenes');
    }
  }

  async getWarehouseById(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const warehouse = await inventoryService.getWarehouseById(parseInt(id));
      sendSuccess(res, warehouse);
    } catch (error) {
      handleControllerError(res, error, 'Error al obtener almacén', () => 404);
    }
  }

  async updateWarehouse(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const validated = UpdateWarehouseSchema.parse(req.body);
      const warehouse = await inventoryService.updateWarehouse(parseInt(id), validated);
      sendSuccess(res, warehouse);
    } catch (error) {
      handleControllerError(res, error, 'Error al actualizar almacén', () => 404);
    }
  }

  async deleteWarehouse(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      await inventoryService.deleteWarehouse(parseInt(id));
      sendSuccess(res, null, 200, 'Almacén eliminado');
    } catch (error) {
      handleControllerError(res, error, 'Error al eliminar almacén', statusForWarehouseError);
    }
  }

  // ===== PRODUCT STOCK =====

  async getStockByWarehouse(req: Request, res: Response): Promise<void> {
    try {
      const { warehouseId } = req.params;
      const stocks = await inventoryService.getProductStockByWarehouse(parseInt(warehouseId));
      sendSuccess(res, stocks);
    } catch (error) {
      sendError(res, 500, 'Error al obtener stock');
    }
  }

  async setStock(req: Request, res: Response): Promise<void> {
    try {
      const empresaId = (req as any).user?.empresa_id;
      if (!empresaId) {
        sendError(res, 401, 'No autorizado');
        return;
      }

      const validated = SetStockSchema.parse(req.body);
      const stock = await inventoryService.setProductStock(
        empresaId,
        { product_id: validated.product_id, product_name: validated.product_name },
        validated.quantity
      );
      sendSuccess(res, stock);
    } catch (error) {
      handleControllerError(res, error, 'Error al establecer stock', statusForStockError);
    }
  }

  async getStockByCompany(req: Request, res: Response): Promise<void> {
    try {
      const empresaId = (req as any).user?.empresa_id;
      if (!empresaId) {
        sendError(res, 401, 'No autorizado');
        return;
      }

      const stocks = await inventoryService.getProductStockByCompany(empresaId);
      sendSuccess(res, stocks);
    } catch (error) {
      sendError(res, 500, 'Error al obtener stock');
    }
  }

  // ===== PRODUCT MOVEMENTS =====

  async getMovementsByWarehouse(req: Request, res: Response): Promise<void> {
    try {
      const { warehouseId } = req.params;
      const movements = await inventoryService.getProductMovements(parseInt(warehouseId));
      sendSuccess(res, movements);
    } catch (error) {
      sendError(res, 500, 'Error al obtener movimientos');
    }
  }

  async getMovementsByProduct(req: Request, res: Response): Promise<void> {
    try {
      const { productId } = req.params;
      const movements = await inventoryService.getProductMovementsByProduct(parseInt(productId));
      sendSuccess(res, movements);
    } catch (error) {
      sendError(res, 500, 'Error al obtener movimientos');
    }
  }
}

export const inventoryController = new InventoryController();
