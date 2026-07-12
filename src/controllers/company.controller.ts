import { Request, Response } from 'express';
import { companyService } from '../services/company.service';
import {
  CreateCompanySchema,
  FlexibleUpdateCompanySchema,
  SearchCompanyQuerySchema,
  UpdateCompanySchema,
} from '../schemas/company.schema';
import { handleControllerError, sendError, sendSuccess } from '../lib/http';

function statusForError(message: string): number {
  if (message === 'Empresa no encontrada') return 404;
  if (message.startsWith('Se encontraron')) return 409;
  return 400;
}

export class CompanyController {
  async create(req: Request, res: Response): Promise<void> {
    try {
      const validated = CreateCompanySchema.parse(req.body);
      const company = await companyService.create(validated);
      sendSuccess(res, company, 201);
    } catch (error) {
      handleControllerError(res, error, 'Error al crear empresa');
    }
  }

  async getAll(req: Request, res: Response): Promise<void> {
    try {
      const companies = await companyService.getAll();
      sendSuccess(res, companies);
    } catch (error) {
      sendError(res, 500, 'Error al obtener empresas');
    }
  }

  async search(req: Request, res: Response): Promise<void> {
    try {
      const { q } = SearchCompanyQuerySchema.parse(req.query);
      const companies = await companyService.search(q);
      sendSuccess(res, companies);
    } catch (error) {
      handleControllerError(res, error, 'Error al buscar empresas');
    }
  }

  async getById(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const company = await companyService.getById(parseInt(id));
      sendSuccess(res, company);
    } catch (error) {
      handleControllerError(res, error, 'Error al obtener empresa', () => 404);
    }
  }

  async update(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const validated = UpdateCompanySchema.parse(req.body);
      const company = await companyService.update(parseInt(id), validated);
      sendSuccess(res, company);
    } catch (error) {
      handleControllerError(res, error, 'Error al actualizar empresa');
    }
  }

  async updateFlexible(req: Request, res: Response): Promise<void> {
    try {
      const validated = FlexibleUpdateCompanySchema.parse(req.body);
      const company = await companyService.updateByIdentifier(
        { id: validated.id, name: validated.name },
        validated.data
      );
      sendSuccess(res, company);
    } catch (error) {
      handleControllerError(res, error, 'Error al actualizar empresa', statusForError);
    }
  }

  async delete(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      await companyService.delete(parseInt(id));
      sendSuccess(res, null, 200, 'Empresa eliminada');
    } catch (error) {
      handleControllerError(res, error, 'Error al eliminar empresa');
    }
  }

  async toggleActive(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const company = await companyService.toggleActive(parseInt(id));
      sendSuccess(res, company);
    } catch (error) {
      handleControllerError(res, error, 'Error al cambiar estado de empresa', () => 404);
    }
  }
}

export const companyController = new CompanyController();
