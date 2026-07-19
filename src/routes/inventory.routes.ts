import { Router } from 'express';
import { inventoryController } from '../controllers/inventory.controller';
import { authenticate } from '../middleware/authenticate';

const router = Router();

// ===== ALMACENES =====

/**
 * GET /inventario/almacenes
 * Listar todos los almacenes
 */
router.get('/almacenes', authenticate, inventoryController.getWarehouses.bind(inventoryController));

/**
 * POST /inventario/almacenes
 * Crear nuevo almacén
 */
router.post('/almacenes', authenticate, inventoryController.createWarehouse.bind(inventoryController));

/**
 * GET /inventario/almacenes/:id
 * Obtener almacén por ID
 */
router.get('/almacenes/:id', authenticate, inventoryController.getWarehouseById.bind(inventoryController));

/**
 * PUT /inventario/almacenes/:id
 * Actualizar almacén
 */
router.put('/almacenes/:id', authenticate, inventoryController.updateWarehouse.bind(inventoryController));

/**
 * DELETE /inventario/almacenes/:id
 * Eliminar almacén (falla si tiene stock o movimientos asociados)
 */
router.delete('/almacenes/:id', authenticate, inventoryController.deleteWarehouse.bind(inventoryController));

// ===== STOCK =====

/**
 * PUT /inventario/stock
 * Establecer la cantidad de stock de un producto (por id o nombre) en el
 * almacén único/por defecto que se usa actualmente
 * Body: { product_id?, product_name?, quantity }
 */
router.put('/stock', authenticate, inventoryController.setStock.bind(inventoryController));

/**
 * GET /inventario/stock/almacen/:warehouseId
 * Obtener stock por almacén
 */
router.get('/stock/almacen/:warehouseId', authenticate, inventoryController.getStockByWarehouse.bind(inventoryController));

/**
 * GET /inventario/stock/empresa
 * Obtener stock de la empresa del usuario
 */
router.get('/stock/empresa', authenticate, inventoryController.getStockByCompany.bind(inventoryController));

// ===== MOVIMIENTOS =====

/**
 * GET /inventario/movimientos/almacen/:warehouseId
 * Obtener movimientos por almacén
 */
router.get('/movimientos/almacen/:warehouseId', authenticate, inventoryController.getMovementsByWarehouse.bind(inventoryController));

/**
 * GET /inventario/movimientos/producto/:productId
 * Obtener movimientos de un producto
 */
router.get('/movimientos/producto/:productId', authenticate, inventoryController.getMovementsByProduct.bind(inventoryController));

// ===== TRANSFERENCIAS =====

/**
 * POST /inventario/transferencias
 * Crear nueva transferencia entre almacenes
 * Body: {
 *   from_warehouse_id: number,
 *   to_warehouse_id: number,
 *   product_id?: number,
 *   product_name?: string,
 *   quantity: number,
 *   observations?: string
 * }
 */
router.post('/transferencias', authenticate, inventoryController.createTransfer.bind(inventoryController));

/**
 * GET /inventario/transferencias
 * Listar transferencias con filtros opcionales
 * Query params: status, from_warehouse_id, to_warehouse_id, product_id, start_date, end_date, limit, offset
 */
router.get('/transferencias', authenticate, inventoryController.getTransfers.bind(inventoryController));

/**
 * GET /inventario/transferencias/:id
 * Obtener detalle de una transferencia
 */
router.get('/transferencias/:id', authenticate, inventoryController.getTransferById.bind(inventoryController));

/**
 * PUT /inventario/transferencias/:id/completar
 * Completar una transferencia pendiente (aplica el movimiento)
 */
router.put('/transferencias/:id/completar', authenticate, inventoryController.completeTransfer.bind(inventoryController));

/**
 * PUT /inventario/transferencias/:id/cancelar
 * Cancelar una transferencia pendiente
 * Body: { observations?: string }
 */
router.put('/transferencias/:id/cancelar', authenticate, inventoryController.cancelTransfer.bind(inventoryController));

// ===== AJUSTES DE STOCK =====

/**
 * POST /inventario/ajustes
 * Ajustar stock manualmente (entrada o salida)
 * Body: {
 *   warehouse_id: number,
 *   product_id?: number,
 *   product_name?: string,
 *   type: 'ENTRADA' | 'SALIDA',
 *   quantity: number,
 *   reason: string,
 *   observations?: string
 * }
 */
router.post('/ajustes', authenticate, inventoryController.adjustStock.bind(inventoryController));

/**
 * GET /inventario/ajustes
 * Listar ajustes de stock con filtros opcionales
 * Query params: warehouse_id, product_id, type, start_date, end_date, limit, offset
 */
router.get('/ajustes', authenticate, inventoryController.getAdjustments.bind(inventoryController));

// ===== RESÚMENES =====

/**
 * GET /inventario/almacenes/:warehouseId/resumen
 * Obtener resumen de stock de un almacén (total_items, total_value)
 */
router.get('/almacenes/:warehouseId/resumen', authenticate, inventoryController.getWarehouseStockSummary.bind(inventoryController));

export default router;
