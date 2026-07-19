import prisma from '../lib/prisma';
import { CreateWarehouseInput, UpdateWarehouseInput } from '../schemas/warehouse.schema';
import {
  CreateTransferInput,
  UpdateTransferStatusInput,
  StockAdjustmentInput,
  TransferFilter,
  AdjustmentFilter,
} from '../schemas/transfer.schema';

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

  // ===== STOCK TRANSFERS =====

  async createTransfer(input: CreateTransferInput, userId?: number) {
    const productId = await this.resolveProductId(0, {
      product_id: input.product_id,
      product_name: input.product_name,
    }).catch(async () => {
      // Si no está vinculado a empresa, buscar solo por ID o nombre
      if (input.product_id) {
        const product = await prisma.product.findUnique({
          where: { id: input.product_id },
        });
        if (!product) throw new Error('Producto no encontrado');
        return product.id;
      }

      const product = await prisma.product.findFirst({
        where: { name: { contains: input.product_name!, mode: 'insensitive' } },
      });
      if (!product) throw new Error(`Producto "${input.product_name}" no encontrado`);
      return product.id;
    });

    // Validar almacenes
    const [fromWarehouse, toWarehouse] = await Promise.all([
      prisma.warehouse.findUnique({ where: { id: input.from_warehouse_id } }),
      prisma.warehouse.findUnique({ where: { id: input.to_warehouse_id } }),
    ]);

    if (!fromWarehouse) throw new Error('Almacén origen no encontrado');
    if (!toWarehouse) throw new Error('Almacén destino no encontrado');

    // Verificar disponibilidad de stock
    const stock = await prisma.productStock.findUnique({
      where: {
        product_id_warehouse_id: {
          product_id: productId,
          warehouse_id: input.from_warehouse_id,
        },
      },
    });

    if (!stock || stock.quantity < input.quantity) {
      throw new Error(
        `Stock insuficiente en ${fromWarehouse.name}. Disponible: ${stock?.quantity || 0}`
      );
    }

    // Crear transferencia con transacción
    return prisma.$transaction(async (tx) => {
      // Crear registro de transferencia
      const transfer = await tx.stockTransfer.create({
        data: {
          from_warehouse_id: input.from_warehouse_id,
          to_warehouse_id: input.to_warehouse_id,
          product_id: productId,
          quantity: input.quantity,
          observations: input.observations,
          created_by: userId,
        },
        include: {
          product: true,
          from_warehouse: true,
          to_warehouse: true,
        },
      });

      // Crear movimientos de auditoría
      await tx.productMovement.create({
        data: {
          product_id: productId,
          warehouse_id: input.from_warehouse_id,
          type: 'transferencia_salida',
          quantity: -input.quantity,
          transfer_id: transfer.id,
          reference: `TRANSFER_${transfer.id}`,
        },
      });

      await tx.productMovement.create({
        data: {
          product_id: productId,
          warehouse_id: input.to_warehouse_id,
          type: 'transferencia_entrada',
          quantity: input.quantity,
          transfer_id: transfer.id,
          reference: `TRANSFER_${transfer.id}`,
        },
      });

      return transfer;
    });
  }

  async completeTransfer(transferId: number) {
    const transfer = await prisma.stockTransfer.findUnique({
      where: { id: transferId },
      include: { from_warehouse: true, to_warehouse: true, product: true },
    });

    if (!transfer) throw new Error('Transferencia no encontrada');
    if (transfer.status !== 'PENDIENTE') {
      throw new Error(`No se puede completar una transferencia ${transfer.status}`);
    }

    // Aplicar transferencia con transacción
    return prisma.$transaction(async (tx) => {
      // Restar del almacén origen
      const fromStock = await tx.productStock.findUnique({
        where: {
          product_id_warehouse_id: {
            product_id: transfer.product_id,
            warehouse_id: transfer.from_warehouse_id,
          },
        },
      });

      if (!fromStock || fromStock.quantity < transfer.quantity) {
        throw new Error(
          `Stock insuficiente en ${transfer.from_warehouse.name}. Disponible: ${fromStock?.quantity || 0}`
        );
      }

      await tx.productStock.update({
        where: { id: fromStock.id },
        data: { quantity: fromStock.quantity - transfer.quantity },
      });

      // Sumar al almacén destino
      const toStock = await tx.productStock.findUnique({
        where: {
          product_id_warehouse_id: {
            product_id: transfer.product_id,
            warehouse_id: transfer.to_warehouse_id,
          },
        },
      });

      if (toStock) {
        await tx.productStock.update({
          where: { id: toStock.id },
          data: { quantity: toStock.quantity + transfer.quantity },
        });
      } else {
        await tx.productStock.create({
          data: {
            product_id: transfer.product_id,
            warehouse_id: transfer.to_warehouse_id,
            quantity: transfer.quantity,
          },
        });
      }

      // Actualizar estado de transferencia
      return tx.stockTransfer.update({
        where: { id: transferId },
        data: { status: 'COMPLETADA' },
        include: {
          product: true,
          from_warehouse: true,
          to_warehouse: true,
        },
      });
    });
  }

  async cancelTransfer(transferId: number, observations?: string) {
    const transfer = await prisma.stockTransfer.findUnique({
      where: { id: transferId },
    });

    if (!transfer) throw new Error('Transferencia no encontrada');
    if (transfer.status !== 'PENDIENTE') {
      throw new Error(`No se puede cancelar una transferencia ${transfer.status}`);
    }

    // Eliminar movimientos de auditoría asociados y actualizar estado
    return prisma.$transaction(async (tx) => {
      await tx.productMovement.deleteMany({
        where: { transfer_id: transferId },
      });

      return tx.stockTransfer.update({
        where: { id: transferId },
        data: {
          status: 'CANCELADA',
          observations: observations || transfer.observations,
        },
        include: {
          product: true,
          from_warehouse: true,
          to_warehouse: true,
        },
      });
    });
  }

  async getTransfers(filter?: TransferFilter) {
    const where: any = {};

    if (filter?.status) where.status = filter.status;
    if (filter?.from_warehouse_id) where.from_warehouse_id = filter.from_warehouse_id;
    if (filter?.to_warehouse_id) where.to_warehouse_id = filter.to_warehouse_id;
    if (filter?.product_id) where.product_id = filter.product_id;

    if (filter?.start_date || filter?.end_date) {
      where.transfer_date = {};
      if (filter.start_date) where.transfer_date.gte = new Date(filter.start_date);
      if (filter.end_date) where.transfer_date.lte = new Date(filter.end_date);
    }

    const limit = filter?.limit ?? 50;
    const offset = filter?.offset ?? 0;

    const [transfers, total] = await Promise.all([
      prisma.stockTransfer.findMany({
        where,
        include: {
          product: true,
          from_warehouse: true,
          to_warehouse: true,
          created_by_user: { select: { id: true, name: true } },
        },
        orderBy: { transfer_date: 'desc' },
        take: limit,
        skip: offset,
      }),
      prisma.stockTransfer.count({ where }),
    ]);

    return { transfers, total, limit, offset };
  }

  async getTransferById(transferId: number) {
    const transfer = await prisma.stockTransfer.findUnique({
      where: { id: transferId },
      include: {
        product: true,
        from_warehouse: true,
        to_warehouse: true,
        created_by_user: { select: { id: true, name: true } },
        movements: {
          include: { warehouse: true },
        },
      },
    });

    if (!transfer) throw new Error('Transferencia no encontrada');
    return transfer;
  }

  // ===== STOCK ADJUSTMENTS =====

  async adjustStock(input: StockAdjustmentInput, userId?: number) {
    const productId = await this.resolveProductId(0, {
      product_id: input.product_id,
      product_name: input.product_name,
    }).catch(async () => {
      if (input.product_id) {
        const product = await prisma.product.findUnique({
          where: { id: input.product_id },
        });
        if (!product) throw new Error('Producto no encontrado');
        return product.id;
      }

      const product = await prisma.product.findFirst({
        where: { name: { contains: input.product_name!, mode: 'insensitive' } },
      });
      if (!product) throw new Error(`Producto "${input.product_name}" no encontrado`);
      return product.id;
    });

    // Validar almacén
    const warehouse = await prisma.warehouse.findUnique({
      where: { id: input.warehouse_id },
    });

    if (!warehouse) throw new Error('Almacén no encontrado');

    // Aplicar ajuste con transacción
    return prisma.$transaction(async (tx) => {
      const quantity = input.type === 'ENTRADA' ? input.quantity : -input.quantity;

      // Obtener o crear stock
      let stock = await tx.productStock.findUnique({
        where: {
          product_id_warehouse_id: {
            product_id: productId,
            warehouse_id: input.warehouse_id,
          },
        },
      });

      if (!stock) {
        stock = await tx.productStock.create({
          data: {
            product_id: productId,
            warehouse_id: input.warehouse_id,
            quantity: Math.max(0, quantity),
          },
        });
      } else {
        const newQuantity = stock.quantity + quantity;
        if (newQuantity < 0) {
          throw new Error(
            `Stock insuficiente en ${warehouse.name}. Disponible: ${stock.quantity}`
          );
        }

        stock = await tx.productStock.update({
          where: { id: stock.id },
          data: { quantity: newQuantity },
        });
      }

      // Registrar movimiento
      await tx.productMovement.create({
        data: {
          product_id: productId,
          warehouse_id: input.warehouse_id,
          type: 'ajuste',
          quantity,
          reference: `ADJUST_${input.reason}`,
        },
      });

      return {
        stock,
        adjustment: {
          type: input.type,
          quantity: input.quantity,
          reason: input.reason,
          observations: input.observations,
        },
      };
    });
  }

  async getAdjustments(filter?: AdjustmentFilter) {
    const where: any = {
      type: { in: ['ajuste', 'ENTRADA', 'SALIDA'] },
    };

    if (filter?.warehouse_id) where.warehouse_id = filter.warehouse_id;
    if (filter?.product_id) where.product_id = filter.product_id;

    if (filter?.start_date || filter?.end_date) {
      where.created_at = {};
      if (filter.start_date) where.created_at.gte = new Date(filter.start_date);
      if (filter.end_date) where.created_at.lte = new Date(filter.end_date);
    }

    const limit = filter?.limit ?? 50;
    const offset = filter?.offset ?? 0;

    const [adjustments, total] = await Promise.all([
      prisma.productMovement.findMany({
        where,
        include: {
          product: true,
          warehouse: true,
        },
        orderBy: { created_at: 'desc' },
        take: limit,
        skip: offset,
      }),
      prisma.productMovement.count({ where }),
    ]);

    return { adjustments, total, limit, offset };
  }

  // ===== UTILITIES =====

  async getWarehouseStockSummary(warehouseId: number) {
    const warehouse = await prisma.warehouse.findUnique({
      where: { id: warehouseId },
      include: {
        stocks: {
          include: { product: true },
          orderBy: { product: { name: 'asc' } },
        },
      },
    });

    if (!warehouse) throw new Error('Almacén no encontrado');

    const totalValue = warehouse.stocks.reduce((sum, stock) => {
      return sum + Number(stock.product.precio_venta) * stock.quantity;
    }, 0);

    return {
      ...warehouse,
      total_items: warehouse.stocks.reduce((sum, s) => sum + s.quantity, 0),
      total_value: totalValue,
    };
  }
}

export const inventoryService = new InventoryService();
