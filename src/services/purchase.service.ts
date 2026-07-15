import { Prisma } from '@prisma/client';
import prisma from '../lib/prisma';
import { CreatePurchaseInput, SearchPurchaseQueryInput } from '../schemas/purchase.schema';
import { inventoryService } from './inventory.service';
import { generateDocumentNumber } from '../utils/document-number.util';

export class PurchaseService {
  // ===== PURCHASES =====

  async createPurchase(empresaId: number, data: CreatePurchaseInput) {
    // Usar almacén por defecto si no se especifica
    let warehouseId: number = data.warehouse_id ?? 0;
    if (!warehouseId) {
      const warehouse = await inventoryService.ensureDefaultWarehouse();
      warehouseId = warehouse.id;
    }

    // Resolver proveedor: por nombre o por ID
    let supplierId = data.supplier_id;
    if (data.supplier_name && !supplierId) {
      const supplier = await prisma.supplier.findFirst({
        where: {
          empresa_id: empresaId,
          name: {
            contains: data.supplier_name,
            mode: 'insensitive',
          },
        },
      });

      if (!supplier) {
        throw new Error(`Proveedor "${data.supplier_name}" no encontrado en la empresa`);
      }
      supplierId = supplier.id;
    }

    if (!supplierId) {
      throw new Error('Se requiere supplier_id o supplier_name');
    }

    // Resolver productos por nombre
    const resolvedItems = await Promise.all(
      data.items.map(async (item) => {
        let productId = item.product_id;

        // Si viene nombre de producto, buscar por nombre (flexible)
        if (item.product_name && !productId) {
          const searchTerm = item.product_name.toLowerCase().trim();

          const productCompany = await prisma.productCompany.findFirst({
            where: {
              empresa_id: empresaId,
              product: {
                name: {
                  contains: item.product_name,
                  mode: 'insensitive',
                },
              },
            },
            include: { product: true },
          });

          if (!productCompany) {
            // Si no encuentra con contains, intentar búsqueda más flexible
            // Buscar donde el nombre normalizado contenga el término normalizado
            const allProducts = await prisma.productCompany.findMany({
              where: { empresa_id: empresaId },
              include: { product: true },
            });

            const fuzzyMatch = allProducts.find((pc) => {
              const normalizedName = pc.product.name.toLowerCase().replace(/\s+/g, ' ').trim();
              const normalizedSearch = searchTerm.replace(/\s+/g, ' ').trim();

              // Búsqueda flexible: busca coincidencias parciales de palabras
              const nameWords = normalizedName.split(' ');
              const searchWords = normalizedSearch.split(' ');

              return searchWords.every((word) =>
                nameWords.some((nameWord) => nameWord.includes(word) || word.includes(nameWord))
              );
            });

            if (!fuzzyMatch) {
              throw new Error(`Producto "${item.product_name}" no encontrado en la empresa`);
            }
            productId = fuzzyMatch.product_id;
          } else {
            productId = productCompany.product_id;
          }
        }

        if (!productId) {
          throw new Error('Se requiere product_id o product_name');
        }

        // Obtener producto para validar precio
        const product = await prisma.product.findUnique({
          where: { id: productId },
        });

        if (!product) {
          throw new Error(`Producto no encontrado`);
        }

        // Obtener precio unitario si no viene en el request
        const unitPrice = item.unit_price || Number(product.precio_compra);

        return {
          product_id: productId,
          quantity: item.quantity,
          unit_price: unitPrice,
        };
      })
    );

    // Calcular total
    const total = resolvedItems.reduce((sum, item) => {
      const subtotal = item.quantity * item.unit_price;
      return sum + subtotal;
    }, 0);

    // Crear compra
    const purchase = await prisma.purchase.create({
      data: {
        empresa_id: empresaId,
        supplier_id: supplierId,
        purchase_number: data.purchase_number || null,
        total: total,
        purchase_date: data.purchase_date ? new Date(data.purchase_date) : new Date(),
        observations: data.observations || null,
      },
    });

    // Generar número de compra si no fue provisto
    if (!data.purchase_number) {
      await prisma.purchase.update({
        where: { id: purchase.id },
        data: { purchase_number: generateDocumentNumber('COM', purchase.id) },
      });
    }

    // Crear items y actualizar stock
    for (const item of resolvedItems) {
      // Crear item de compra
      const subtotal = item.quantity * item.unit_price;
      await prisma.purchaseItem.create({
        data: {
          purchase_id: purchase.id,
          product_id: item.product_id,
          quantity: item.quantity,
          unit_price: item.unit_price,
          subtotal: subtotal,
        },
      });

      // Obtener o crear stock
      let stock = await prisma.productStock.findUnique({
        where: {
          product_id_warehouse_id: {
            product_id: item.product_id,
            warehouse_id: warehouseId,
          },
        },
      });

      if (!stock) {
        stock = await prisma.productStock.create({
          data: {
            product_id: item.product_id,
            warehouse_id: warehouseId,
            quantity: item.quantity,
          },
        });
      } else {
        // Actualizar stock
        stock = await prisma.productStock.update({
          where: { id: stock.id },
          data: {
            quantity: stock.quantity + item.quantity,
          },
        });
      }

      // Crear movimiento
      await prisma.productMovement.create({
        data: {
          product_id: item.product_id,
          warehouse_id: warehouseId,
          type: 'entrada',
          quantity: item.quantity,
          purchase_id: purchase.id,
        },
      });
    }

    return this.getPurchaseById(purchase.id, empresaId);
  }

  async getPurchasesByCompany(empresaId: number) {
    return prisma.purchase.findMany({
      where: { empresa_id: empresaId },
      include: {
        items: {
          include: {
            product: true,
          },
        },
      },
      orderBy: { created_at: 'desc' },
    });
  }

  async getPurchaseById(id: number, empresaId: number) {
    const purchase = await prisma.purchase.findUnique({
      where: { id: id },
      include: {
        items: {
          include: {
            product: true,
          },
        },
        movements: {
          include: {
            warehouse: true,
          },
        },
      },
    });

    if (!purchase) {
      throw new Error('Compra no encontrada');
    }

    if (purchase.empresa_id !== empresaId) {
      throw new Error('No autorizado');
    }

    return purchase;
  }

  async search(empresaId: number, filters: SearchPurchaseQueryInput) {
    const where: Prisma.PurchaseWhereInput = { empresa_id: empresaId };

    if (filters.purchase_number) {
      where.purchase_number = { contains: filters.purchase_number, mode: 'insensitive' };
    }

    if (filters.status) {
      where.status = filters.status;
    }

    if (filters.supplier_id) {
      where.supplier_id = filters.supplier_id;
    } else if (filters.supplier_name) {
      const suppliers = await prisma.supplier.findMany({
        where: { empresa_id: empresaId, name: { contains: filters.supplier_name, mode: 'insensitive' } },
        select: { id: true },
      });

      if (suppliers.length === 0) {
        return [];
      }

      where.supplier_id = { in: suppliers.map((s) => s.id) };
    }

    if (filters.date_from || filters.date_to) {
      where.purchase_date = {};
      if (filters.date_from) where.purchase_date.gte = new Date(filters.date_from);
      if (filters.date_to) where.purchase_date.lte = new Date(filters.date_to);
    }

    return prisma.purchase.findMany({
      where,
      include: {
        items: {
          include: {
            product: true,
          },
        },
      },
      orderBy: { created_at: 'desc' },
    });
  }

  async annulPurchase(id: number, empresaId: number) {
    const purchase = await prisma.purchase.findUnique({ where: { id } });

    if (!purchase) {
      throw new Error('Compra no encontrada');
    }

    if (purchase.empresa_id !== empresaId) {
      throw new Error('No autorizado');
    }

    if (purchase.status === 'ANULADO') {
      throw new Error('La compra ya está anulada');
    }

    // Revertir el stock que ingresó esta compra
    const entryMovements = await prisma.productMovement.findMany({
      where: { purchase_id: id, type: 'entrada' },
    });

    for (const movement of entryMovements) {
      const stock = await prisma.productStock.findUnique({
        where: {
          product_id_warehouse_id: {
            product_id: movement.product_id,
            warehouse_id: movement.warehouse_id,
          },
        },
      });

      const newQuantity = Math.max(0, (stock?.quantity ?? 0) - movement.quantity);

      if (stock) {
        await prisma.productStock.update({ where: { id: stock.id }, data: { quantity: newQuantity } });
      } else {
        await prisma.productStock.create({
          data: { product_id: movement.product_id, warehouse_id: movement.warehouse_id, quantity: 0 },
        });
      }

      await prisma.productMovement.create({
        data: {
          product_id: movement.product_id,
          warehouse_id: movement.warehouse_id,
          type: 'anulacion',
          quantity: -movement.quantity,
          purchase_id: id,
        },
      });
    }

    return prisma.purchase.update({
      where: { id },
      data: { status: 'ANULADO' },
    });
  }
}

export const purchaseService = new PurchaseService();
