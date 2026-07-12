import { z } from 'zod';

export const CreateCompanySchema = z.object({
  name: z.string().min(1, 'Nombre requerido'),
  email: z.string().email('Email inválido').optional().nullable(),
  phone: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  city: z.string().optional().nullable(),
});

export const SearchCompanyQuerySchema = z.object({
  q: z.string().trim().min(1, 'Parámetro de búsqueda (q) requerido'),
});

export const UpdateCompanySchema = z.object({
  name: z.string().min(1, 'Nombre requerido').optional(),
  email: z.string().email('Email inválido').optional().nullable(),
  phone: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  city: z.string().optional().nullable(),
  active: z.boolean().optional(),
});

export const CompanyIdentifierSchema = z
  .object({
    id: z.coerce.number().int().positive().optional(),
    name: z.string().trim().min(1).optional(),
  })
  .refine((val) => val.id !== undefined || val.name !== undefined, {
    message: 'Debe indicar id o name para identificar la empresa',
  });

export const FlexibleUpdateCompanySchema = CompanyIdentifierSchema.and(
  z.object({
    data: UpdateCompanySchema.refine((val) => Object.keys(val).length > 0, {
      message: 'Debe indicar al menos un dato a actualizar',
    }),
  })
);

export type CreateCompanyInput = z.infer<typeof CreateCompanySchema>;
export type UpdateCompanyInput = z.infer<typeof UpdateCompanySchema>;
export type CompanyIdentifier = z.infer<typeof CompanyIdentifierSchema>;
export type FlexibleUpdateCompanyInput = z.infer<typeof FlexibleUpdateCompanySchema>;
