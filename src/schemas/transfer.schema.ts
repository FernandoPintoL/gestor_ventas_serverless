import { z } from 'zod';

export const CreateTransferSchema = z.object({
  from_warehouse_id: z.coerce
    .number()
    .int()
    .positive('El almacén origen es requerido'),
  to_warehouse_id: z.coerce
    .number()
    .int()
    .positive('El almacén destino es requerido'),
  product_id: z.coerce.number().int().positive().optional(),
  product_name: z.string().trim().min(1).optional(),
  quantity: z.number().int().min(1, 'La cantidad debe ser positiva'),
  observations: z.string().optional().nullable(),
})
  .refine((val) => val.product_id !== undefined || val.product_name !== undefined, {
    message: 'Debe indicar product_id o product_name',
  })
  .refine((val) => val.from_warehouse_id !== val.to_warehouse_id, {
    message: 'Los almacenes origen y destino no pueden ser iguales',
    path: ['to_warehouse_id'],
  });

export const UpdateTransferStatusSchema = z.object({
  status: z.enum(['PENDIENTE', 'COMPLETADA', 'CANCELADA'], {
    errorMap: () => ({ message: 'Estado inválido. Debe ser: PENDIENTE, COMPLETADA o CANCELADA' }),
  }),
  observations: z.string().optional().nullable(),
});

export const StockAdjustmentSchema = z.object({
  warehouse_id: z.coerce.number().int().positive('El almacén es requerido'),
  product_id: z.coerce.number().int().positive().optional(),
  product_name: z.string().trim().min(1).optional(),
  type: z.enum(['ENTRADA', 'SALIDA'], {
    errorMap: () => ({ message: 'El tipo debe ser ENTRADA o SALIDA' }),
  }),
  quantity: z.number().int().min(1, 'La cantidad debe ser positiva'),
  reason: z.string().min(1, 'El motivo es requerido'),
  observations: z.string().optional().nullable(),
})
  .refine((val) => val.product_id !== undefined || val.product_name !== undefined, {
    message: 'Debe indicar product_id o product_name',
  });

export const TransferFilterSchema = z.object({
  status: z.enum(['PENDIENTE', 'COMPLETADA', 'CANCELADA']).optional(),
  from_warehouse_id: z.coerce.number().int().positive().optional(),
  to_warehouse_id: z.coerce.number().int().positive().optional(),
  product_id: z.coerce.number().int().positive().optional(),
  start_date: z.string().datetime().optional(),
  end_date: z.string().datetime().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50).optional(),
  offset: z.coerce.number().int().min(0).default(0).optional(),
});

export const AdjustmentFilterSchema = z.object({
  warehouse_id: z.coerce.number().int().positive().optional(),
  product_id: z.coerce.number().int().positive().optional(),
  type: z.enum(['ENTRADA', 'SALIDA']).optional(),
  start_date: z.string().datetime().optional(),
  end_date: z.string().datetime().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50).optional(),
  offset: z.coerce.number().int().min(0).default(0).optional(),
});

export type CreateTransferInput = z.infer<typeof CreateTransferSchema>;
export type UpdateTransferStatusInput = z.infer<typeof UpdateTransferStatusSchema>;
export type StockAdjustmentInput = z.infer<typeof StockAdjustmentSchema>;
export type TransferFilter = z.infer<typeof TransferFilterSchema>;
export type AdjustmentFilter = z.infer<typeof AdjustmentFilterSchema>;
