import { Response } from 'express';
import { z } from 'zod';

/**
 * Envoltorio único de respuesta para toda la API:
 *   éxito: { success: true, data, message? }
 *   error: { success: false, error: { message, details? } }
 */

export function sendSuccess<T>(res: Response, data: T, status = 200, message?: string): void {
  res.status(status).json({
    success: true,
    ...(message !== undefined ? { message } : {}),
    data,
  });
}

export function sendError(res: Response, status: number, message: string, details?: unknown): void {
  res.status(status).json({
    success: false,
    error: {
      message,
      ...(details !== undefined ? { details } : {}),
    },
  });
}

/**
 * Maneja el catch(error) de un controller de forma uniforme:
 * - ZodError -> 400 con el mensaje y el detalle de issues
 * - Error de negocio -> status resuelto por `statusForMessage` (default 400) con su mensaje
 * - Cualquier otra cosa -> 500 con `fallbackMessage`
 */
export function handleControllerError(
  res: Response,
  error: unknown,
  fallbackMessage: string,
  statusForMessage?: (message: string) => number
): void {
  if (error instanceof z.ZodError) {
    sendError(res, 400, 'Error de validación', error.errors);
    return;
  }

  if (error instanceof Error) {
    const status = statusForMessage ? statusForMessage(error.message) : 400;
    sendError(res, status, error.message);
    return;
  }

  sendError(res, 500, fallbackMessage);
}
