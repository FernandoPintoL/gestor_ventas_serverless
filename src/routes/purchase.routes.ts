import { Router } from 'express';
import { purchaseController } from '../controllers/purchase.controller';
import { authenticate } from '../middleware/authenticate';

const router = Router();

// ===== COMPRAS =====

/**
 * GET /compras
 * Listar compras de la empresa del usuario
 */
router.get('/', authenticate, purchaseController.getPurchases.bind(purchaseController));

/**
 * POST /compras
 * Crear nueva compra
 */
router.post('/', authenticate, purchaseController.createPurchase.bind(purchaseController));

/**
 * GET /compras/buscar
 * Buscar compras por número, proveedor (id o nombre), rango de fecha o estado
 * Query: purchase_number?, supplier_id?, supplier_name?, date_from?, date_to?, status?
 * Debe ir antes de :id para no ser interpretada como un id
 */
router.get('/buscar', authenticate, purchaseController.searchPurchases.bind(purchaseController));

/**
 * GET /compras/:id
 * Obtener compra por ID
 */
router.get('/:id', authenticate, purchaseController.getPurchaseById.bind(purchaseController));

/**
 * PATCH /compras/:id/anular
 * Anular una compra: revierte el stock que había ingresado y marca status = ANULADO
 */
router.patch('/:id/anular', authenticate, purchaseController.annulPurchase.bind(purchaseController));

export default router;
