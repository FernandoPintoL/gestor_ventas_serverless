import { z } from 'zod';

export const CreatePurchaseItemSchema = z.object({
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

export const CreatePurchaseSchema = z.object({
  supplier_name: z.string().min(1, 'Nombre de proveedor requerido').optional(),
  supplier_id: z.number().min(1, 'Proveedor requerido').optional(),
  warehouse_id: z.number().min(1, 'Almacén requerido').optional(),
  purchase_number: z.string().optional().nullable(),
  purchase_date: z.string().datetime().optional(),
  observations: z.string().optional().nullable(),
  items: z.array(CreatePurchaseItemSchema).min(1, 'Al menos un item requerido'),
}).refine(
  (data) => data.supplier_name || data.supplier_id,
  { message: 'Se requiere supplier_name o supplier_id', path: ['supplier_name'] }
);

export const SearchPurchaseQuerySchema = z
  .object({
    purchase_number: z.string().trim().min(1).optional(),
    supplier_id: z.coerce.number().int().positive().optional(),
    supplier_name: z.string().trim().min(1).optional(),
    date_from: z.string().datetime().optional(),
    date_to: z.string().datetime().optional(),
    status: z.enum(['APROBADO', 'ANULADO']).optional(),
  })
  .refine(
    (val) =>
      val.purchase_number !== undefined ||
      val.supplier_id !== undefined ||
      val.supplier_name !== undefined ||
      val.date_from !== undefined ||
      val.date_to !== undefined ||
      val.status !== undefined,
    { message: 'Debe indicar al menos un filtro: purchase_number, supplier_id, supplier_name, date_from, date_to o status' }
  );

export type CreatePurchaseItemInput = z.infer<typeof CreatePurchaseItemSchema>;
export type CreatePurchaseInput = z.infer<typeof CreatePurchaseSchema>;
export type SearchPurchaseQueryInput = z.infer<typeof SearchPurchaseQuerySchema>;
