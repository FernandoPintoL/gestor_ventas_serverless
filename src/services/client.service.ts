import { Prisma } from '@prisma/client';
import prisma from '../lib/prisma';
import { ClientIdentifier, CreateClientInput, UpdateClientInput } from '../schemas/client.schema';

const DUPLICATE_CI_MESSAGE = 'Ya existe un cliente con esa cédula/RIF en esta empresa';

function isUniqueConstraintError(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
}

export class ClientService {
  async create(empresaId: number, data: CreateClientInput) {
    try {
      return await prisma.client.create({
        data: {
          empresa_id: empresaId,
          name: data.name,
          ci: data.ci ?? null,
          phone: data.phone || null,
        },
      });
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new Error(DUPLICATE_CI_MESSAGE);
      }
      throw error;
    }
  }

  async getAll(empresaId: number) {
    return prisma.client.findMany({
      where: { empresa_id: empresaId },
      orderBy: { created_at: 'desc' },
    });
  }

  async search(empresaId: number, query: string) {
    return prisma.client.findMany({
      where: {
        empresa_id: empresaId,
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { ci: { contains: query, mode: 'insensitive' } },
        ],
      },
      orderBy: { created_at: 'desc' },
    });
  }

  async getById(id: number, empresaId: number) {
    const client = await prisma.client.findUnique({
      where: { id: id },
    });

    if (!client) {
      throw new Error('Cliente no encontrado');
    }

    if (client.empresa_id !== empresaId) {
      throw new Error('No autorizado');
    }

    return client;
  }

  async resolveClient(empresaId: number, identifier: ClientIdentifier) {
    if (identifier.id !== undefined) {
      const client = await prisma.client.findUnique({ where: { id: identifier.id } });
      if (!client) {
        throw new Error('Cliente no encontrado');
      }
      if (client.empresa_id !== empresaId) {
        throw new Error('No autorizado');
      }
      return client;
    }

    if (identifier.ci !== undefined) {
      const ci = identifier.ci.trim().toUpperCase();
      const client = await prisma.client.findFirst({
        where: { empresa_id: empresaId, ci },
      });
      if (!client) {
        throw new Error('Cliente no encontrado');
      }
      return client;
    }

    const name = identifier.name!.trim();
    const matches = await prisma.client.findMany({
      where: { empresa_id: empresaId, name: { equals: name, mode: 'insensitive' } },
    });

    if (matches.length === 0) {
      throw new Error('Cliente no encontrado');
    }
    if (matches.length > 1) {
      throw new Error(
        `Se encontraron ${matches.length} clientes con el nombre "${name}". Especifique ci o id.`
      );
    }
    return matches[0];
  }

  async update(id: number, empresaId: number, data: UpdateClientInput) {
    const client = await prisma.client.findUnique({
      where: { id: id },
    });

    if (!client) {
      throw new Error('Cliente no encontrado');
    }

    if (client.empresa_id !== empresaId) {
      throw new Error('No autorizado');
    }

    try {
      return await prisma.client.update({
        where: { id: id },
        data: {
          name: data.name !== undefined ? data.name : client.name,
          ci: data.ci !== undefined ? data.ci : client.ci,
          phone: data.phone !== undefined ? data.phone : client.phone,
        },
      });
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new Error(DUPLICATE_CI_MESSAGE);
      }
      throw error;
    }
  }

  async updateByIdentifier(empresaId: number, identifier: ClientIdentifier, data: UpdateClientInput) {
    const client = await this.resolveClient(empresaId, identifier);

    try {
      return await prisma.client.update({
        where: { id: client.id },
        data: {
          name: data.name !== undefined ? data.name : client.name,
          ci: data.ci !== undefined ? data.ci : client.ci,
          phone: data.phone !== undefined ? data.phone : client.phone,
        },
      });
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new Error(DUPLICATE_CI_MESSAGE);
      }
      throw error;
    }
  }

  async delete(id: number, empresaId: number) {
    const client = await prisma.client.findUnique({
      where: { id: id },
    });

    if (!client) {
      throw new Error('Cliente no encontrado');
    }

    if (client.empresa_id !== empresaId) {
      throw new Error('No autorizado');
    }

    return prisma.client.delete({
      where: { id: id },
    });
  }
}

export const clientService = new ClientService();
