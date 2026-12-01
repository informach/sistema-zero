import type { z } from 'zod'
import { ValidationError } from '../../domain/shared/errors'

/** Comandos comerciais chegam já autenticados; campo inválido vira erro de validação genérico. */
export function parseCommand<T>(schema: z.ZodType<T>, input: unknown): T {
  const parsed = schema.safeParse(input)
  if (!parsed.success)
    throw new ValidationError('Seleção comercial inválida; confira os campos e as quantidades.')
  return parsed.data
}
