import { Router } from 'express';
import { companyController } from '../controllers/company.controller';
import { authenticate } from '../middleware/authenticate';

const router = Router();

/**
 * GET /companies
 * Listar todas las empresas activas
 */
router.get('/', authenticate, companyController.getAll.bind(companyController));

/**
 * POST /companies
 * Crear nueva empresa
 */
router.post('/', authenticate, companyController.create.bind(companyController));

/**
 * GET /companies/buscar
 * Buscar empresas por nombre (coincidencia parcial)
 * Debe ir antes de :id para no ser interpretada como un id
 */
router.get('/buscar', authenticate, companyController.search.bind(companyController));

/**
 * PATCH /companies/actualizar
 * Actualizar empresa identificándola por id o name
 * Body: { id?, name?, data: { name?, email?, phone?, address?, city?, active? } }
 * Debe ir antes de :id para no ser interpretada como un id
 */
router.patch('/actualizar', authenticate, companyController.updateFlexible.bind(companyController));

/**
 * GET /companies/:id
 * Obtener empresa por ID
 */
router.get(
  '/:id',
  authenticate,
  companyController.getById.bind(companyController)
);

/**
 * PUT /companies/:id
 * Actualizar empresa
 */
router.put(
  '/:id',
  authenticate,
  companyController.update.bind(companyController)
);

/**
 * DELETE /companies/:id
 * Eliminar empresa
 */
router.delete(
  '/:id',
  authenticate,
  companyController.delete.bind(companyController)
);

/**
 * PATCH /companies/:id/toggle-active
 * Activar/desactivar empresa
 */
router.patch(
  '/:id/toggle-active',
  authenticate,
  companyController.toggleActive.bind(companyController)
);

export default router;
