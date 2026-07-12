import { Request, Response } from 'express';
import { productService } from '../services/product.service';
import {
  CreateProductSchema,
  UpdateProductSchema,
  SearchProductQuerySchema,
  FlexibleUpdateProductSchema,
} from '../schemas/product.schema';
import { handleControllerError, sendError, sendSuccess } from '../lib/http';

function statusForError(message: string): number {
  if (message === 'No autorizado') return 403;
  if (message.includes('no encontrado')) return 404;
  return 400;
}

export class ProductController {
  async createProduct(req: Request, res: Response): Promise<void> {
    try {
      const empresaId = (req as any).user?.empresa_id;
      if (!empresaId) {
        sendError(res, 401, 'No autorizado');
        return;
      }

      const validated = CreateProductSchema.parse(req.body);

      // Normalizar datos: aceptar nombres alternativos
      const productName = validated.name || validated.nombre;
      const productCode = validated.codigo || this.generateProductCode();
      const productBarcode = validated.codigo_barra || '';
      const purchasePrice = validated.precio_compra ?? 0;
      const salePrice = validated.precio_venta || validated.precio || 0;

      if (!productName) {
        sendError(res, 400, 'Nombre del producto es requerido');
        return;
      }

      const product = await productService.createProduct(empresaId, {
        name: productName!,
        codigo: productCode,
        codigo_barra: productBarcode || null,
        precio_compra: purchasePrice,
        precio_venta: salePrice,
      } as any);
      sendSuccess(res, product, 201);
    } catch (error) {
      handleControllerError(res, error, 'Error al crear producto');
    }
  }

  private generateProductCode(): string {
    const timestamp = Date.now().toString().slice(-8);
    const random = Math.random().toString(36).substring(2, 5).toUpperCase();
    return `PRD-${timestamp}-${random}`;
  }

  async getProducts(req: Request, res: Response): Promise<void> {
    try {
      const empresaId = (req as any).user?.empresa_id;
      if (!empresaId) {
        sendError(res, 401, 'No autorizado');
        return;
      }

      const products = await productService.getProductsByCompany(empresaId);
      sendSuccess(res, products);
    } catch (error) {
      sendError(res, 500, 'Error al obtener productos');
    }
  }

  async searchProducts(req: Request, res: Response): Promise<void> {
    try {
      const empresaId = (req as any).user?.empresa_id;
      if (!empresaId) {
        sendError(res, 401, 'No autorizado');
        return;
      }

      const { q } = SearchProductQuerySchema.parse(req.query);
      const products = await productService.search(empresaId, q);
      sendSuccess(res, products);
    } catch (error) {
      handleControllerError(res, error, 'Error al buscar productos');
    }
  }

  async updateProductFlexible(req: Request, res: Response): Promise<void> {
    try {
      const empresaId = (req as any).user?.empresa_id;
      if (!empresaId) {
        sendError(res, 401, 'No autorizado');
        return;
      }

      const validated = FlexibleUpdateProductSchema.parse(req.body);
      const product = await productService.updateByIdentifier(
        empresaId,
        { id: validated.id, name: validated.name },
        validated.data
      );
      sendSuccess(res, product);
    } catch (error) {
      handleControllerError(res, error, 'Error al actualizar producto', statusForError);
    }
  }

  async getProductById(req: Request, res: Response): Promise<void> {
    try {
      const empresaId = (req as any).user?.empresa_id;
      if (!empresaId) {
        sendError(res, 401, 'No autorizado');
        return;
      }

      const { id } = req.params;
      const product = await productService.getProductById(parseInt(id), empresaId);
      sendSuccess(res, product);
    } catch (error) {
      handleControllerError(res, error, 'Error al obtener producto', statusForError);
    }
  }

  async updateProduct(req: Request, res: Response): Promise<void> {
    try {
      const empresaId = (req as any).user?.empresa_id;
      if (!empresaId) {
        sendError(res, 401, 'No autorizado');
        return;
      }

      const { id } = req.params;
      const validated = UpdateProductSchema.parse(req.body);
      const product = await productService.updateProduct(parseInt(id), empresaId, validated);
      sendSuccess(res, product);
    } catch (error) {
      handleControllerError(res, error, 'Error al actualizar producto', statusForError);
    }
  }

  async deleteProduct(req: Request, res: Response): Promise<void> {
    try {
      const empresaId = (req as any).user?.empresa_id;
      if (!empresaId) {
        sendError(res, 401, 'No autorizado');
        return;
      }

      const { id } = req.params;
      await productService.deleteProduct(parseInt(id), empresaId);
      sendSuccess(res, null, 200, 'Producto eliminado');
    } catch (error) {
      handleControllerError(res, error, 'Error al eliminar producto', statusForError);
    }
  }

  async adjustStock(req: Request, res: Response): Promise<void> {
    try {
      const empresaId = (req as any).user?.empresa_id;
      if (!empresaId) {
        sendError(res, 401, 'No autorizado');
        return;
      }

      const { id } = req.params;
      const { quantity, type } = req.body;

      if (!quantity || quantity === 0) {
        sendError(res, 400, 'quantity es requerido y debe ser diferente de 0');
        return;
      }

      if (!['increment', 'decrement', 'set'].includes(type || 'increment')) {
        sendError(res, 400, 'type debe ser: increment, decrement o set');
        return;
      }

      let productId = parseInt(id);

      // Si id no es un número, intenta buscar por nombre
      if (isNaN(productId)) {
        const product = await productService.getProductByName(id, empresaId);
        productId = product.id;
      }

      const result = await productService.adjustStock(
        productId,
        empresaId,
        quantity,
        type || 'increment'
      );
      sendSuccess(res, result);
    } catch (error) {
      handleControllerError(res, error, 'Error al ajustar stock', statusForError);
    }
  }
}

export const productController = new ProductController();
