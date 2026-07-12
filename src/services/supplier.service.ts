import prisma from '../lib/prisma';
import { CreateSupplierInput, SupplierIdentifier, UpdateSupplierInput } from '../schemas/supplier.schema';

export class SupplierService {
  async create(empresaId: number, data: CreateSupplierInput) {
    return prisma.supplier.create({
      data: {
        empresa_id: empresaId,
        name: data.name,
        email: data.email || null,
        phone: data.phone || null,
        address: data.address || null,
        city: data.city || null,
      },
    });
  }

  async getAll(empresaId: number) {
    return prisma.supplier.findMany({
      where: { empresa_id: empresaId },
      orderBy: { created_at: 'desc' },
    });
  }

  async search(empresaId: number, query: string) {
    return prisma.supplier.findMany({
      where: {
        empresa_id: empresaId,
        name: { contains: query, mode: 'insensitive' },
      },
      orderBy: { created_at: 'desc' },
    });
  }

  async getById(id: number, empresaId: number) {
    const supplier = await prisma.supplier.findUnique({
      where: { id: id },
    });

    if (!supplier) {
      throw new Error('Proveedor no encontrado');
    }

    if (supplier.empresa_id !== empresaId) {
      throw new Error('No autorizado');
    }

    return supplier;
  }

  async update(id: number, empresaId: number, data: UpdateSupplierInput) {
    const supplier = await prisma.supplier.findUnique({
      where: { id: id },
    });

    if (!supplier) {
      throw new Error('Proveedor no encontrado');
    }

    if (supplier.empresa_id !== empresaId) {
      throw new Error('No autorizado');
    }

    return prisma.supplier.update({
      where: { id: id },
      data: {
        name: data.name !== undefined ? data.name : supplier.name,
        email: data.email !== undefined ? data.email : supplier.email,
        phone: data.phone !== undefined ? data.phone : supplier.phone,
        address: data.address !== undefined ? data.address : supplier.address,
        city: data.city !== undefined ? data.city : supplier.city,
      },
    });
  }

  async delete(id: number, empresaId: number) {
    const supplier = await prisma.supplier.findUnique({
      where: { id: id },
    });

    if (!supplier) {
      throw new Error('Proveedor no encontrado');
    }

    if (supplier.empresa_id !== empresaId) {
      throw new Error('No autorizado');
    }

    return prisma.supplier.delete({
      where: { id: id },
    });
  }

  async resolveSupplier(empresaId: number, identifier: SupplierIdentifier) {
    if (identifier.id !== undefined) {
      const supplier = await prisma.supplier.findUnique({ where: { id: identifier.id } });
      if (!supplier) {
        throw new Error('Proveedor no encontrado');
      }
      if (supplier.empresa_id !== empresaId) {
        throw new Error('No autorizado');
      }
      return supplier;
    }

    const name = identifier.name!.trim();
    const matches = await prisma.supplier.findMany({
      where: { empresa_id: empresaId, name: { equals: name, mode: 'insensitive' } },
    });

    if (matches.length === 0) {
      throw new Error('Proveedor no encontrado');
    }
    if (matches.length > 1) {
      throw new Error(
        `Se encontraron ${matches.length} proveedores con el nombre "${name}". Especifique el id.`
      );
    }
    return matches[0];
  }

  async updateByIdentifier(empresaId: number, identifier: SupplierIdentifier, data: UpdateSupplierInput) {
    const supplier = await this.resolveSupplier(empresaId, identifier);

    return prisma.supplier.update({
      where: { id: supplier.id },
      data: {
        name: data.name !== undefined ? data.name : supplier.name,
        email: data.email !== undefined ? data.email : supplier.email,
        phone: data.phone !== undefined ? data.phone : supplier.phone,
        address: data.address !== undefined ? data.address : supplier.address,
        city: data.city !== undefined ? data.city : supplier.city,
      },
    });
  }
}

export const supplierService = new SupplierService();
