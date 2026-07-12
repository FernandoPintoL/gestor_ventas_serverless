import prisma from '../lib/prisma';
import { ProductIdentifier, UpdateProductInput } from '../schemas/product.schema';

export class ProductService {
  async createProduct(empresaId: number, data: any) {
    const product = await prisma.product.create({
      data: {
        name: data.name,
        codigo: data.codigo || '',
        codigo_barra: data.codigo_barra || null,
        precio_compra: data.precio_compra ?? 0,
        precio_venta: data.precio_venta ?? 0,
      },
    });

    // Asociar el producto a la empresa
    await prisma.productCompany.create({
      data: {
        product_id: product.id,
        empresa_id: empresaId,
      },
    });

    return product;
  }

  async getProductsByCompany(empresaId: number) {
    const productCompanies = await prisma.productCompany.findMany({
      where: { empresa_id: empresaId },
      include: {
        product: true,
      },
      orderBy: { created_at: 'desc' },
    });

    return productCompanies.map(pc => pc.product);
  }

  async search(empresaId: number, query: string) {
    const productCompanies = await prisma.productCompany.findMany({
      where: {
        empresa_id: empresaId,
        product: {
          name: { contains: query, mode: 'insensitive' },
        },
      },
      include: { product: true },
      orderBy: { created_at: 'desc' },
    });

    return productCompanies.map(pc => pc.product);
  }

  async getProductById(id: number, empresaId: number) {
    const product = await prisma.product.findUnique({
      where: { id: id },
    });

    if (!product) {
      throw new Error('Producto no encontrado');
    }

    // Verificar que la empresa tiene acceso a este producto
    const access = await prisma.productCompany.findUnique({
      where: {
        product_id_empresa_id: {
          product_id: id,
          empresa_id: empresaId,
        },
      },
    });

    if (!access) {
      throw new Error('No autorizado');
    }

    return product;
  }

  async getProductByName(name: string, empresaId: number) {
    const searchName = name.toLowerCase().trim();

    // 1. Intentar búsqueda exacta primero
    let product = await prisma.product.findFirst({
      where: {
        name: {
          equals: name,
          mode: 'insensitive',
        },
      },
    });

    if (!product) {
      // 2. Intentar búsqueda por contains
      const candidates = await prisma.product.findMany({
        where: {
          name: {
            contains: name,
            mode: 'insensitive',
          },
        },
      });

      if (candidates.length > 0) {
        product = candidates[0];
      }
    }

    if (!product) {
      // 3. Intentar búsqueda por similitud (si empieza con el mismo prefijo)
      const allProducts = await prisma.product.findMany();

      const similar = allProducts.find(p =>
        p.name.toLowerCase().startsWith(searchName) ||
        searchName.startsWith(p.name.toLowerCase()) ||
        this.calculateSimilarity(searchName, p.name.toLowerCase()) > 0.7
      );

      if (similar) {
        product = similar;
      }
    }

    if (!product) {
      throw new Error(`Producto "${name}" no encontrado. Intenta con un nombre similar.`);
    }

    // Verificar que la empresa tiene acceso
    const access = await prisma.productCompany.findUnique({
      where: {
        product_id_empresa_id: {
          product_id: product.id,
          empresa_id: empresaId,
        },
      },
    });

    if (!access) {
      throw new Error('No autorizado');
    }

    return product;
  }

  private calculateSimilarity(str1: string, str2: string): number {
    // Similitud de Levenshtein simplificada
    const longer = str1.length > str2.length ? str1 : str2;
    const shorter = str1.length > str2.length ? str2 : str1;

    if (longer.length === 0) return 1;

    const editDistance = this.getEditDistance(longer, shorter);
    return (longer.length - editDistance) / longer.length;
  }

  private getEditDistance(s1: string, s2: string): number {
    const costs: number[] = [];

    for (let i = 0; i <= s1.length; i++) {
      let lastValue = i;
      for (let j = 0; j <= s2.length; j++) {
        if (i === 0) {
          costs[j] = j;
        } else if (j > 0) {
          let newValue = costs[j - 1];
          if (s1.charAt(i - 1) !== s2.charAt(j - 1)) {
            newValue = Math.min(Math.min(newValue, lastValue), costs[j]) + 1;
          }
          costs[j - 1] = lastValue;
          lastValue = newValue;
        }
      }
      if (i > 0) {
        costs[s2.length] = lastValue;
      }
    }

    return costs[s2.length];
  }

  async updateProduct(id: number, empresaId: number, data: UpdateProductInput) {
    const product = await prisma.product.findUnique({
      where: { id: id },
    });

    if (!product) {
      throw new Error('Producto no encontrado');
    }

    // Verificar acceso
    const access = await prisma.productCompany.findUnique({
      where: {
        product_id_empresa_id: {
          product_id: id,
          empresa_id: empresaId,
        },
      },
    });

    if (!access) {
      throw new Error('No autorizado');
    }

    return prisma.product.update({
      where: { id: id },
      data: {
        name: data.name !== undefined ? data.name : product.name,
        codigo: data.codigo !== undefined ? data.codigo : product.codigo,
        codigo_barra: data.codigo_barra !== undefined ? data.codigo_barra : product.codigo_barra,
        precio_compra: data.precio_compra !== undefined ? data.precio_compra : product.precio_compra,
        precio_venta: data.precio_venta !== undefined ? data.precio_venta : product.precio_venta,
      },
    });
  }

  async resolveProduct(empresaId: number, identifier: ProductIdentifier) {
    if (identifier.id !== undefined) {
      return this.getProductById(identifier.id, empresaId);
    }

    return this.getProductByName(identifier.name!, empresaId);
  }

  async updateByIdentifier(empresaId: number, identifier: ProductIdentifier, data: UpdateProductInput) {
    const product = await this.resolveProduct(empresaId, identifier);
    return this.updateProduct(product.id, empresaId, data);
  }

  async deleteProduct(id: number, empresaId: number) {
    const product = await prisma.product.findUnique({
      where: { id: id },
    });

    if (!product) {
      throw new Error('Producto no encontrado');
    }

    // Verificar acceso
    const access = await prisma.productCompany.findUnique({
      where: {
        product_id_empresa_id: {
          product_id: id,
          empresa_id: empresaId,
        },
      },
    });

    if (!access) {
      throw new Error('No autorizado');
    }

    // Eliminar la relación empresa-producto
    await prisma.productCompany.delete({
      where: {
        product_id_empresa_id: {
          product_id: id,
          empresa_id: empresaId,
        },
      },
    });

    // Si no hay más empresas, eliminar el producto
    const remaining = await prisma.productCompany.count({
      where: { product_id: id },
    });

    if (remaining === 0) {
      return prisma.product.delete({
        where: { id: id },
      });
    }

    return product;
  }

  async adjustStock(productId: number, empresaId: number, quantity: number, type: 'increment' | 'decrement' | 'set') {
    // Verificar que el producto existe y la empresa tiene acceso
    const product = await prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product) {
      throw new Error('Producto no encontrado');
    }

    const access = await prisma.productCompany.findUnique({
      where: {
        product_id_empresa_id: {
          product_id: productId,
          empresa_id: empresaId,
        },
      },
    });

    if (!access) {
      throw new Error('No autorizado');
    }

    // Obtener almacén principal
    const warehouse = await prisma.warehouse.findFirst({
      where: { name: 'Almacén Principal' },
    });

    if (!warehouse) {
      throw new Error('Almacén principal no encontrado');
    }

    // Obtener o crear stock
    let stock = await prisma.productStock.findUnique({
      where: {
        product_id_warehouse_id: {
          product_id: productId,
          warehouse_id: warehouse.id,
        },
      },
    });

    let newQuantity = quantity;

    if (stock) {
      if (type === 'increment') {
        newQuantity = stock.quantity + quantity;
      } else if (type === 'decrement') {
        newQuantity = Math.max(0, stock.quantity - quantity);
      }
      // else type === 'set', use quantity as-is

      stock = await prisma.productStock.update({
        where: { id: stock.id },
        data: { quantity: newQuantity },
      });
    } else {
      // Crear stock si no existe
      if (type === 'decrement') {
        newQuantity = 0;
      }

      stock = await prisma.productStock.create({
        data: {
          product_id: productId,
          warehouse_id: warehouse.id,
          quantity: newQuantity,
        },
      });
    }

    // Crear movimiento de ajuste
    await prisma.productMovement.create({
      data: {
        product_id: productId,
        warehouse_id: warehouse.id,
        type: 'ajuste',
        quantity: type === 'decrement' ? -quantity : quantity,
      },
    });

    return {
      product_id: productId,
      warehouse_id: warehouse.id,
      quantity: stock.quantity,
      type,
      adjustment: quantity,
    };
  }
}

export const productService = new ProductService();
