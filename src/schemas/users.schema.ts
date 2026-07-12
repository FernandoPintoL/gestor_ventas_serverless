import { z } from 'zod';

export const CreateUserSchema = z.object({
  name: z.string().min(1, 'Nombre requerido'),
  email: z.string().email('Email inválido').optional(),
  usernick: z.string().min(3, 'Usuario debe tener al menos 3 caracteres'),
  password: z.string().min(6, 'Contraseña debe tener al menos 6 caracteres'),
  empresa_id: z.number().optional(),
  can_access_web: z.boolean().optional().default(true),
  can_access_mobile: z.boolean().optional().default(true),
});

export const UpdateUserSchema = z.object({
  name: z.string().min(1, 'Nombre requerido').optional(),
  email: z.string().email('Email inválido').optional(),
  usernick: z.string().min(3, 'Usuario debe tener al menos 3 caracteres').optional(),
  password: z.string().min(6, 'Contraseña debe tener al menos 6 caracteres').optional(),
  empresa_id: z.number().optional(),
  activo: z.boolean().optional(),
  can_access_web: z.boolean().optional(),
  can_access_mobile: z.boolean().optional(),
});

export const AssignRoleSchema = z.object({
  role_name: z.string().min(1, 'Nombre de rol requerido'),
});

export const AssignPermissionSchema = z.object({
  permission_name: z.string().min(1, 'Nombre de permiso requerido'),
});

export const PaginationSchema = z.object({
  page: z.string().optional().default('1'),
  limit: z.string().optional().default('10'),
  search: z.string().optional(),
});

export type CreateUserInput = z.infer<typeof CreateUserSchema>;
export type UpdateUserInput = z.infer<typeof UpdateUserSchema>;
export type AssignRoleInput = z.infer<typeof AssignRoleSchema>;
export type AssignPermissionInput = z.infer<typeof AssignPermissionSchema>;
export type PaginationInput = z.infer<typeof PaginationSchema>;
