import { z } from 'zod';

const ciField = z
  .string()
  .trim()
  .transform((val) => (val === '' ? null : val.toUpperCase()))
  .nullable()
  .optional();

export const CreateClientSchema = z.object({
  name: z.string().trim().min(1, 'Nombre requerido'),
  ci: ciField,
  phone: z.string().trim().optional().nullable(),
});

export const UpdateClientSchema = z.object({
  name: z.string().trim().min(1, 'Nombre requerido').optional(),
  ci: ciField,
  phone: z.string().trim().optional().nullable(),
});

export const SearchClientQuerySchema = z.object({
  q: z.string().trim().min(1, 'Parámetro de búsqueda (q) requerido'),
});

export const ClientIdentifierSchema = z
  .object({
    id: z.coerce.number().int().positive().optional(),
    ci: z.string().trim().min(1).optional(),
    name: z.string().trim().min(1).optional(),
  })
  .refine((val) => val.id !== undefined || val.ci !== undefined || val.name !== undefined, {
    message: 'Debe indicar id, ci o name para identificar al cliente',
  });

export const FlexibleUpdateClientSchema = ClientIdentifierSchema.and(
  z.object({
    data: UpdateClientSchema.refine((val) => Object.keys(val).length > 0, {
      message: 'Debe indicar al menos un dato a actualizar',
    }),
  })
);

export type CreateClientInput = z.infer<typeof CreateClientSchema>;
export type UpdateClientInput = z.infer<typeof UpdateClientSchema>;
export type ClientIdentifier = z.infer<typeof ClientIdentifierSchema>;
export type FlexibleUpdateClientInput = z.infer<typeof FlexibleUpdateClientSchema>;
