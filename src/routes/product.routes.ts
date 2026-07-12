import { Router } from 'express';
import { productController } from '../controllers/product.controller';
import { authenticate } from '../middleware/authenticate';

const router = Router();

// ===== DEBUG =====

/**
 * GET /productos/debug/all
 * Listar TODOS los productos (sin autenticación - SOLO PARA DEBUG)
 */
router.get('/debug/all', productController.getProducts.bind(productController));

// ===== PRODUCTOS =====

/**
 * GET /productos
 * Listar productos de la empresa del usuario
 */
router.get('/', authenticate, productController.getProducts.bind(productController));

/**
 * POST /productos
 * Crear nuevo producto
 */
router.post('/', authenticate, productController.createProduct.bind(productController));

/**
 * GET /productos/buscar
 * Buscar productos por nombre (coincidencia parcial)
 * Debe ir antes de :id para no ser interpretada como un id
 */
router.get('/buscar', authenticate, productController.searchProducts.bind(productController));

/**
 * PATCH /productos/actualizar
 * Actualizar producto identificándolo por id o name
 * Body: { id?, name?, data: { name?, codigo?, codigo_barra?, precio_compra?, precio_venta? } }
 * Debe ir antes de :id para no ser interpretada como un id
 */
router.patch('/actualizar', authenticate, productController.updateProductFlexible.bind(productController));

/**
 * GET /productos/:id
 * Obtener producto por ID
 */
router.get('/:id', authenticate, productController.getProductById.bind(productController));

/**
 * PUT /productos/:id
 * Actualizar producto
 */
router.put('/:id', authenticate, productController.updateProduct.bind(productController));

/**
 * DELETE /productos/:id
 * Eliminar producto
 */
router.delete('/:id', authenticate, productController.deleteProduct.bind(productController));

/**
 * PATCH /productos/:id/stock
 * Ajustar stock de un producto (incrementar o establecer)
 */
router.patch('/:id/stock', authenticate, productController.adjustStock.bind(productController));

export default router;
