import { z } from 'zod';

export const CreateWarehouseSchema = z.object({
  name: z.string().min(1, 'Nombre requerido'),
});

export const UpdateWarehouseSchema = z.object({
  name: z.string().min(1, 'Nombre requerido').optional(),
});

export const SetStockSchema = z
  .object({
    product_id: z.coerce.number().int().positive().optional(),
    product_name: z.string().trim().min(1).optional(),
    quantity: z.number().int().min(0, 'La cantidad no puede ser negativa'),
  })
  .refine((val) => val.product_id !== undefined || val.product_name !== undefined, {
    message: 'Debe indicar product_id o product_name',
  });

export type CreateWarehouseInput = z.infer<typeof CreateWarehouseSchema>;
export type UpdateWarehouseInput = z.infer<typeof UpdateWarehouseSchema>;
export type SetStockInput = z.infer<typeof SetStockSchema>;
