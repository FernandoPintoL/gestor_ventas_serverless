import { Router } from 'express';
import { clientController } from '../controllers/client.controller';
import { authenticate } from '../middleware/authenticate';

const router = Router();

/**
 * GET /clientes
 * Listar clientes de la empresa del usuario
 */
router.get('/', authenticate, clientController.getAll.bind(clientController));

/**
 * GET /clientes/buscar?q=texto
 * Buscar clientes por nombre o cédula/RIF (coincidencia parcial)
 * Debe ir antes de /:id para no ser interpretada como un id
 */
router.get('/buscar', authenticate, clientController.search.bind(clientController));

/**
 * POST /clientes
 * Crear nuevo cliente
 */
router.post('/', authenticate, clientController.create.bind(clientController));

/**
 * PATCH /clientes/actualizar
 * Actualizar cliente identificándolo por id, ci o name (uso pensado para el agente,
 * que normalmente no conoce el id numérico del cliente)
 * Body: { id?, ci?, name?, data: { name?, ci?, phone? } }
 * Debe ir antes de /:id para no ser interpretada como un id
 */
router.patch('/actualizar', authenticate, clientController.updateFlexible.bind(clientController));

/**
 * GET /clientes/:id
 * Obtener cliente por ID
 */
router.get('/:id', authenticate, clientController.getById.bind(clientController));

/**
 * PUT /clientes/:id
 * Actualizar cliente por id (uso tradicional cuando ya se conoce el id)
 */
router.put('/:id', authenticate, clientController.update.bind(clientController));

/**
 * DELETE /clientes/:id
 * Eliminar cliente
 */
router.delete('/:id', authenticate, clientController.delete.bind(clientController));

export default router;
