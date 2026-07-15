import { z } from 'zod';

export const CreateSaleItemSchema = z.object({
  product_name: z.string().min(1, 'Nombre de producto requerido').optional(),
  product_id: z.number().min(1, 'Producto requerido').optional(),
  product_id_or_name: z.union([z.string(), z.number()]).optional(),
  quantity: z.number().min(1, 'Cantidad debe ser mayor a 0'),
  unit_price: z.number().min(0, 'Precio unitario debe ser positivo').optional(),
})
  .transform((data) => {
    if (!data.product_name && !data.product_id && data.product_id_or_name !== undefined) {
      const value = data.product_id_or_name;
      const isNumeric = typeof value === 'number' || /^\d+$/.test(value.trim());
      return isNumeric
        ? { ...data, product_id: Number(value) }
        : { ...data, product_name: String(value).trim() };
    }
    return data;
  })
  .refine(
    (data) => data.product_name || data.product_id,
    { message: 'Se requiere product_name, product_id o product_id_or_name', path: ['product_name'] }
  );

export const CreateSaleSchema = z.object({
  client_name: z.string().min(1, 'Nombre de cliente requerido').optional(),
  client_id: z.number().min(1, 'Cliente requerido').optional(),
  sale_number: z.string().optional().nullable(),
  sale_date: z.string().datetime().optional(),
  observations: z.string().optional().nullable(),
  items: z.array(CreateSaleItemSchema).min(1, 'Al menos un item requerido'),
}).refine(
  (data) => data.client_name || data.client_id,
  { message: 'Se requiere client_name o client_id', path: ['client_name'] }
);

export const SearchSaleQuerySchema = z
  .object({
    sale_number: z.string().trim().min(1).optional(),
    client_id: z.coerce.number().int().positive().optional(),
    client_name: z.string().trim().min(1).optional(),
    date_from: z.string().datetime().optional(),
    date_to: z.string().datetime().optional(),
    status: z.enum(['APROBADO', 'ANULADO']).optional(),
  })
  .refine(
    (val) =>
      val.sale_number !== undefined ||
      val.client_id !== undefined ||
      val.client_name !== undefined ||
      val.date_from !== undefined ||
      val.date_to !== undefined ||
      val.status !== undefined,
    { message: 'Debe indicar al menos un filtro: sale_number, client_id, client_name, date_from, date_to o status' }
  );

export type CreateSaleItemInput = z.infer<typeof CreateSaleItemSchema>;
export type CreateSaleInput = z.infer<typeof CreateSaleSchema>;
export type SearchSaleQueryInput = z.infer<typeof SearchSaleQuerySchema>;
