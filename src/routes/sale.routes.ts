import { Router } from 'express';
import { saleController } from '../controllers/sale.controller';
import { authenticate } from '../middleware/authenticate';

const router = Router();

/**
 * GET /ventas
 * Listar ventas de la empresa del usuario
 */
router.get('/', authenticate, saleController.getSales.bind(saleController));

/**
 * POST /ventas
 * Crear nueva venta (descuenta stock automáticamente)
 */
router.post('/', authenticate, saleController.createSale.bind(saleController));

/**
 * GET /ventas/buscar
 * Buscar ventas por número, cliente (id o nombre), rango de fecha o estado
 * Query: sale_number?, client_id?, client_name?, date_from?, date_to?, status?
 * Debe ir antes de :id para no ser interpretada como un id
 */
router.get('/buscar', authenticate, saleController.searchSales.bind(saleController));

/**
 * GET /ventas/:id
 * Obtener venta por ID
 */
router.get('/:id', authenticate, saleController.getSaleById.bind(saleController));

/**
 * PATCH /ventas/:id/anular
 * Anular una venta: repone el stock que había salido y marca status = ANULADO
 */
router.patch('/:id/anular', authenticate, saleController.annulSale.bind(saleController));

export default router;
