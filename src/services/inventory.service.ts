import prisma from '../lib/prisma';
import { CreateWarehouseInput, UpdateWarehouseInput } from '../schemas/warehouse.schema';

interface ProductIdentifier {
  product_id?: number;
  product_name?: string;
}

export class InventoryService {
  // ===== WAREHOUSES =====

  async ensureDefaultWarehouse() {
    const warehouse = await prisma.warehouse.findFirst({
      where: { name: 'Almacén Principal' },
    });

    if (!warehouse) {
      return prisma.warehouse.create({
        data: {
          name: 'Almacén Principal',
        },
      });
    }

    return warehouse;
  }

  async createWarehouse(data: CreateWarehouseInput) {
    return prisma.warehouse.create({
      data: {
        name: data.name,
      },
    });
  }

  async getAllWarehouses() {
    return prisma.warehouse.findMany({
      include: {
        stocks: {
          include: {
            product: true,
          },
        },
      },
      orderBy: { created_at: 'desc' },
    });
  }

  async getWarehouseById(id: number) {
    const warehouse = await prisma.warehouse.findUnique({
      where: { id: id },
      include: {
        stocks: {
          include: {
            product: true,
          },
        },
      },
    });

    if (!warehouse) {
      throw new Error('Almacén no encontrado');
    }

    return warehouse;
  }

  async updateWarehouse(id: number, data: UpdateWarehouseInput) {
    const warehouse = await prisma.warehouse.findUnique({
      where: { id: id },
    });

    if (!warehouse) {
      throw new Error('Almacén no encontrado');
    }

    return prisma.warehouse.update({
      where: { id: id },
      data: {
        name: data.name !== undefined ? data.name : warehouse.name,
      },
    });
  }

  async deleteWarehouse(id: number) {
    const warehouse = await prisma.warehouse.findUnique({
      where: { id: id },
      include: { stocks: true, movements: true },
    });

    if (!warehouse) {
      throw new Error('Almacén no encontrado');
    }

    if (warehouse.stocks.length > 0 || warehouse.movements.length > 0) {
      throw new Error('No se puede eliminar un almacén con stock o movimientos asociados');
    }

    return prisma.warehouse.delete({
      where: { id: id },
    });
  }

  // ===== PRODUCT STOCK =====

  async getProductStockByWarehouse(warehouseId: number) {
    return prisma.productStock.findMany({
      where: { warehouse_id: warehouseId },
      include: {
        product: true,
        warehouse: true,
      },
      orderBy: { created_at: 'desc' },
    });
  }

  async getProductStockByCompany(empresaId: number) {
    // Obtener todos los productos de la empresa y su stock en el almacén principal
    const warehouse = await this.ensureDefaultWarehouse();

    const stocks = await prisma.productStock.findMany({
      where: { warehouse_id: warehouse.id },
      include: {
        product: {
          include: {
            companies: {
              where: {
                empresa_id: empresaId,
              },
            },
          },
        },
        warehouse: true,
      },
    });

    // Filtrar solo productos de esta empresa
    return stocks.filter(stock => stock.product.companies.length > 0);
  }

  async resolveProductId(empresaId: number, identifier: ProductIdentifier) {
    if (identifier.product_id !== undefined) {
      const access = await prisma.productCompany.findUnique({
        where: {
          product_id_empresa_id: {
            product_id: identifier.product_id,
            empresa_id: empresaId,
          },
        },
      });

      if (!access) {
        throw new Error('Producto no encontrado en la empresa');
      }

      return identifier.product_id;
    }

    const name = identifier.product_name!.trim();
    const productCompany = await prisma.productCompany.findFirst({
      where: {
        empresa_id: empresaId,
        product: { name: { contains: name, mode: 'insensitive' } },
      },
      include: { product: true },
    });

    if (!productCompany) {
      throw new Error(`Producto "${name}" no encontrado en la empresa`);
    }

    return productCompany.product_id;
  }

  // Establece (no incrementa) la cantidad de stock de un producto en el
  // almacén único/por defecto. Pensado para el flujo actual de una sola bodega.
  async setProductStock(empresaId: number, identifier: ProductIdentifier, quantity: number) {
    const productId = await this.resolveProductId(empresaId, identifier);
    const warehouse = await this.ensureDefaultWarehouse();

    const existing = await prisma.productStock.findUnique({
      where: {
        product_id_warehouse_id: {
          product_id: productId,
          warehouse_id: warehouse.id,
        },
      },
    });

    const stock = existing
      ? await prisma.productStock.update({
          where: { id: existing.id },
          data: { quantity },
        })
      : await prisma.productStock.create({
          data: { product_id: productId, warehouse_id: warehouse.id, quantity },
        });

    await prisma.productMovement.create({
      data: {
        product_id: productId,
        warehouse_id: warehouse.id,
        type: 'ajuste',
        quantity,
      },
    });

    return stock;
  }

  // ===== PRODUCT MOVEMENTS =====

  async getProductMovements(warehouseId: number) {
    return prisma.productMovement.findMany({
      where: { warehouse_id: warehouseId },
      include: {
        product: true,
        warehouse: true,
      },
      orderBy: { created_at: 'desc' },
    });
  }

  async getProductMovementsByProduct(productId: number) {
    return prisma.productMovement.findMany({
      where: { product_id: productId },
      include: {
        product: true,
        warehouse: true,
      },
      orderBy: { created_at: 'desc' },
    });
  }
}

export const inventoryService = new InventoryService();
