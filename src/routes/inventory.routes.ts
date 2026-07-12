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

export default router;
