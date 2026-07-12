import { Router } from 'express';
import { supplierController } from '../controllers/supplier.controller';
import { authenticate } from '../middleware/authenticate';

const router = Router();

/**
 * GET /proveedores
 * Listar proveedores de la empresa del usuario
 */
router.get('/', authenticate, supplierController.getAll.bind(supplierController));

/**
 * POST /proveedores
 * Crear nuevo proveedor
 */
router.post('/', authenticate, supplierController.create.bind(supplierController));

/**
 * GET /proveedores/buscar
 * Buscar proveedores por nombre (coincidencia parcial)
 * Debe ir antes de :id para no ser interpretada como un id
 */
router.get('/buscar', authenticate, supplierController.search.bind(supplierController));

/**
 * PATCH /proveedores/actualizar
 * Actualizar proveedor identificándolo por id o name
 * Body: { id?, name?, data: { name?, email?, phone?, address?, city? } }
 * Debe ir antes de :id para no ser interpretada como un id
 */
router.patch('/actualizar', authenticate, supplierController.updateFlexible.bind(supplierController));

/**
 * GET /proveedores/:id
 * Obtener proveedor por ID
 */
router.get('/:id', authenticate, supplierController.getById.bind(supplierController));

/**
 * PUT /proveedores/:id
 * Actualizar proveedor
 */
router.put('/:id', authenticate, supplierController.update.bind(supplierController));

/**
 * DELETE /proveedores/:id
 * Eliminar proveedor
 */
router.delete('/:id', authenticate, supplierController.delete.bind(supplierController));

export default router;
