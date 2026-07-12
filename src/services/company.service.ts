import prisma from '../lib/prisma';
import { CompanyIdentifier, CreateCompanyInput, UpdateCompanyInput } from '../schemas/company.schema';

export class CompanyService {
  async create(data: CreateCompanyInput) {
    return prisma.company.create({
      data: {
        ...data,
        email: data.email || null,
        phone: data.phone || null,
        address: data.address || null,
        city: data.city || null,
      },
    });
  }

  async getAll() {
    return prisma.company.findMany({
      where: { active: true },
      include: {
        users: {
          select: {
            id: true,
            name: true,
            email: true,
            activo: true,
          },
        },
      },
      orderBy: { created_at: 'desc' },
    });
  }

  async search(query: string) {
    return prisma.company.findMany({
      where: {
        active: true,
        name: { contains: query, mode: 'insensitive' },
      },
      orderBy: { created_at: 'desc' },
    });
  }

  async getById(id: number) {
    const company = await prisma.company.findUnique({
      where: { id },
      include: {
        users: {
          select: {
            id: true,
            name: true,
            email: true,
            usernick: true,
            activo: true,
            roles: true,
          },
        },
      },
    });

    if (!company) {
      throw new Error('Empresa no encontrada');
    }

    return company;
  }

  async update(id: number, data: UpdateCompanyInput) {
    const company = await prisma.company.findUnique({
      where: { id },
    });

    if (!company) {
      throw new Error('Empresa no encontrada');
    }

    return prisma.company.update({
      where: { id },
      data: {
        ...data,
        email: data.email === null ? null : (data.email || company.email),
        phone: data.phone === null ? null : (data.phone || company.phone),
        address: data.address === null ? null : (data.address || company.address),
        city: data.city === null ? null : (data.city || company.city),
      },
    });
  }

  async resolveCompany(identifier: CompanyIdentifier) {
    if (identifier.id !== undefined) {
      const company = await prisma.company.findUnique({ where: { id: identifier.id } });
      if (!company) {
        throw new Error('Empresa no encontrada');
      }
      return company;
    }

    const name = identifier.name!.trim();
    const matches = await prisma.company.findMany({
      where: { name: { equals: name, mode: 'insensitive' } },
    });

    if (matches.length === 0) {
      throw new Error('Empresa no encontrada');
    }
    if (matches.length > 1) {
      throw new Error(
        `Se encontraron ${matches.length} empresas con el nombre "${name}". Especifique el id.`
      );
    }
    return matches[0];
  }

  async updateByIdentifier(identifier: CompanyIdentifier, data: UpdateCompanyInput) {
    const company = await this.resolveCompany(identifier);

    return prisma.company.update({
      where: { id: company.id },
      data: {
        ...data,
        email: data.email === null ? null : (data.email || company.email),
        phone: data.phone === null ? null : (data.phone || company.phone),
        address: data.address === null ? null : (data.address || company.address),
        city: data.city === null ? null : (data.city || company.city),
      },
    });
  }

  async delete(id: number) {
    const company = await prisma.company.findUnique({
      where: { id },
      include: { users: true },
    });

    if (!company) {
      throw new Error('Empresa no encontrada');
    }

    if (company.users.length > 0) {
      throw new Error('No se puede eliminar una empresa con usuarios asociados');
    }

    return prisma.company.delete({
      where: { id },
    });
  }

  async toggleActive(id: number) {
    const company = await prisma.company.findUnique({
      where: { id },
    });

    if (!company) {
      throw new Error('Empresa no encontrada');
    }

    return prisma.company.update({
      where: { id },
      data: { active: !company.active },
    });
  }
}

export const companyService = new CompanyService();
