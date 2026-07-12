import { z } from 'zod';

export const CreateSupplierSchema = z.object({
  name: z.string().min(1, 'Nombre requerido'),
  email: z.string().email('Email inválido').optional().nullable(),
  phone: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  city: z.string().optional().nullable(),
});

export const UpdateSupplierSchema = z.object({
  name: z.string().min(1, 'Nombre requerido').optional(),
  email: z.string().email('Email inválido').optional().nullable(),
  phone: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  city: z.string().optional().nullable(),
});

export const SearchSupplierQuerySchema = z.object({
  q: z.string().trim().min(1, 'Parámetro de búsqueda (q) requerido'),
});

export const SupplierIdentifierSchema = z
  .object({
    id: z.coerce.number().int().positive().optional(),
    name: z.string().trim().min(1).optional(),
  })
  .refine((val) => val.id !== undefined || val.name !== undefined, {
    message: 'Debe indicar id o name para identificar al proveedor',
  });

export const FlexibleUpdateSupplierSchema = SupplierIdentifierSchema.and(
  z.object({
    data: UpdateSupplierSchema.refine((val) => Object.keys(val).length > 0, {
      message: 'Debe indicar al menos un dato a actualizar',
    }),
  })
);

export type CreateSupplierInput = z.infer<typeof CreateSupplierSchema>;
export type UpdateSupplierInput = z.infer<typeof UpdateSupplierSchema>;
export type SupplierIdentifier = z.infer<typeof SupplierIdentifierSchema>;
export type FlexibleUpdateSupplierInput = z.infer<typeof FlexibleUpdateSupplierSchema>;
