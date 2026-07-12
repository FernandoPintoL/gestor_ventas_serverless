import { z } from 'zod';

export const CreateProductSchema = z.object({
  name: z.string().min(1, 'Nombre requerido').optional(),
  nombre: z.string().min(1, 'Nombre requerido').optional(),
  codigo: z.string().optional(),
  codigo_barra: z.string().optional(),
  precio_compra: z.number().min(0, 'Precio de compra debe ser positivo').optional(),
  precio_venta: z.number().min(0, 'Precio de venta debe ser positivo').optional(),
  precio: z.number().min(0, 'Precio debe ser positivo').optional(),
}).refine(
  (data) => data.name || data.nombre,
  { message: 'Nombre del producto es requerido', path: ['nombre'] }
);

export const UpdateProductSchema = z.object({
  name: z.string().min(1, 'Nombre requerido').optional(),
  codigo: z.string().min(1, 'Código requerido').optional(),
  codigo_barra: z.string().optional().nullable(),
  precio_compra: z.number().min(0, 'Precio de compra debe ser positivo').optional(),
  precio_venta: z.number().min(0, 'Precio de venta debe ser positivo').optional(),
});

export const SearchProductQuerySchema = z.object({
  q: z.string().trim().min(1, 'Parámetro de búsqueda (q) requerido'),
});

export const ProductIdentifierSchema = z
  .object({
    id: z.coerce.number().int().positive().optional(),
    name: z.string().trim().min(1).optional(),
  })
  .refine((val) => val.id !== undefined || val.name !== undefined, {
    message: 'Debe indicar id o name para identificar al producto',
  });

export const FlexibleUpdateProductSchema = ProductIdentifierSchema.and(
  z.object({
    data: UpdateProductSchema.refine((val) => Object.keys(val).length > 0, {
      message: 'Debe indicar al menos un dato a actualizar',
    }),
  })
);

export type CreateProductInput = z.infer<typeof CreateProductSchema>;
export type UpdateProductInput = z.infer<typeof UpdateProductSchema>;
export type ProductIdentifier = z.infer<typeof ProductIdentifierSchema>;
export type FlexibleUpdateProductInput = z.infer<typeof FlexibleUpdateProductSchema>;
