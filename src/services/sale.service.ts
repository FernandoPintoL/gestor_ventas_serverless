import { Prisma } from '@prisma/client';
import prisma from '../lib/prisma';
import { CreateSaleInput, SearchSaleQueryInput } from '../schemas/sale.schema';
import { inventoryService } from './inventory.service';
import { generateDocumentNumber } from '../utils/document-number.util';

export class SaleService {
  async createSale(empresaId: number, data: CreateSaleInput) {
    // Obtener almacén principal
    const warehouse = await inventoryService.ensureDefaultWarehouse();

    // Resolver cliente: por nombre o por ID
    let clientId = data.client_id;
    if (data.client_name && !clientId) {
      const client = await prisma.client.findFirst({
        where: {
          empresa_id: empresaId,
          name: {
            contains: data.client_name,
            mode: 'insensitive',
          },
        },
      });

      if (!client) {
        throw new Error(`Cliente "${data.client_name}" no encontrado en la empresa`);
      }
      clientId = client.id;
    }

    if (!clientId) {
      throw new Error('Se requiere client_id o client_name');
    }

    // Validar que el cliente pertenece a la empresa
    const client = await prisma.client.findUnique({
      where: { id: clientId },
    });

    if (!client || client.empresa_id !== empresaId) {
      throw new Error('Cliente no válido o no pertenece a la empresa');
    }

    // Resolver productos por nombre y validar stock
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

        // Obtener producto para validar stock y precio
        const product = await prisma.product.findUnique({
          where: { id: productId },
        });

        if (!product) {
          throw new Error(`Producto no encontrado`);
        }

        // Validar stock disponible
        const stock = await prisma.productStock.findUnique({
          where: {
            product_id_warehouse_id: {
              product_id: productId,
              warehouse_id: warehouse.id,
            },
          },
        });

        const availableQuantity = stock?.quantity || 0;
        if (availableQuantity < item.quantity) {
          throw new Error(
            `Stock insuficiente para producto "${product.name}". Disponible: ${availableQuantity}, Solicitado: ${item.quantity}`
          );
        }

        // Obtener precio unitario si no viene en el request
        const unitPrice = item.unit_price || Number(product.precio_venta);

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

    // Crear venta
    const sale = await prisma.sale.create({
      data: {
        empresa_id: empresaId,
        client_id: clientId,
        sale_number: data.sale_number || null,
        total: total,
        sale_date: data.sale_date ? new Date(data.sale_date) : new Date(),
        observations: data.observations || null,
      },
    });

    // Generar número de venta si no fue provisto
    if (!data.sale_number) {
      await prisma.sale.update({
        where: { id: sale.id },
        data: { sale_number: generateDocumentNumber('VEN', sale.id) },
      });
    }

    // Crear items y actualizar stock
    for (const item of resolvedItems) {
      // Crear item de venta
      const subtotal = item.quantity * item.unit_price;
      await prisma.saleItem.create({
        data: {
          sale_id: sale.id,
          product_id: item.product_id,
          quantity: item.quantity,
          unit_price: item.unit_price,
          subtotal: subtotal,
        },
      });

      // Actualizar stock (disminuir)
      const stock = await prisma.productStock.findUnique({
        where: {
          product_id_warehouse_id: {
            product_id: item.product_id,
            warehouse_id: warehouse.id,
          },
        },
      });

      if (stock) {
        await prisma.productStock.update({
          where: { id: stock.id },
          data: {
            quantity: stock.quantity - item.quantity,
          },
        });
      }

      // Crear movimiento (salida)
      await prisma.productMovement.create({
        data: {
          product_id: item.product_id,
          warehouse_id: warehouse.id,
          type: 'salida',
          quantity: item.quantity,
          sale_id: sale.id,
        },
      });
    }

    return this.getSaleById(sale.id, empresaId);
  }

  async getSalesByCompany(empresaId: number) {
    return prisma.sale.findMany({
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

  async getSaleById(id: number, empresaId: number) {
    const sale = await prisma.sale.findUnique({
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

    if (!sale) {
      throw new Error('Venta no encontrada');
    }

    if (sale.empresa_id !== empresaId) {
      throw new Error('No autorizado');
    }

    return sale;
  }

  async search(empresaId: number, filters: SearchSaleQueryInput) {
    const where: Prisma.SaleWhereInput = { empresa_id: empresaId };

    if (filters.sale_number) {
      where.sale_number = { contains: filters.sale_number, mode: 'insensitive' };
    }

    if (filters.status) {
      where.status = filters.status;
    }

    if (filters.client_id) {
      where.client_id = filters.client_id;
    } else if (filters.client_name) {
      const clients = await prisma.client.findMany({
        where: { empresa_id: empresaId, name: { contains: filters.client_name, mode: 'insensitive' } },
        select: { id: true },
      });

      if (clients.length === 0) {
        return [];
      }

      where.client_id = { in: clients.map((c) => c.id) };
    }

    if (filters.date_from || filters.date_to) {
      where.sale_date = {};
      if (filters.date_from) where.sale_date.gte = new Date(filters.date_from);
      if (filters.date_to) where.sale_date.lte = new Date(filters.date_to);
    }

    return prisma.sale.findMany({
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

  async annulSale(id: number, empresaId: number) {
    const sale = await prisma.sale.findUnique({ where: { id } });

    if (!sale) {
      throw new Error('Venta no encontrada');
    }

    if (sale.empresa_id !== empresaId) {
      throw new Error('No autorizado');
    }

    if (sale.status === 'ANULADO') {
      throw new Error('La venta ya está anulada');
    }

    // Reponer el stock que salió con esta venta
    const exitMovements = await prisma.productMovement.findMany({
      where: { sale_id: id, type: 'salida' },
    });

    for (const movement of exitMovements) {
      const stock = await prisma.productStock.findUnique({
        where: {
          product_id_warehouse_id: {
            product_id: movement.product_id,
            warehouse_id: movement.warehouse_id,
          },
        },
      });

      const newQuantity = (stock?.quantity ?? 0) + movement.quantity;

      if (stock) {
        await prisma.productStock.update({ where: { id: stock.id }, data: { quantity: newQuantity } });
      } else {
        await prisma.productStock.create({
          data: { product_id: movement.product_id, warehouse_id: movement.warehouse_id, quantity: newQuantity },
        });
      }

      await prisma.productMovement.create({
        data: {
          product_id: movement.product_id,
          warehouse_id: movement.warehouse_id,
          type: 'anulacion',
          quantity: movement.quantity,
          sale_id: id,
        },
      });
    }

    return prisma.sale.update({
      where: { id },
      data: { status: 'ANULADO' },
    });
  }
}

export const saleService = new SaleService();
