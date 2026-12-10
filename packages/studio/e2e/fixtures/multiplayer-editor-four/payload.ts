import { z } from 'zod'

/** Local qualification inventory only. This is neither a release admission nor an online licence. */
export const payloadSchema = z.strictObject({
  project: z.unknown(),
  rules: z.unknown(),
  declarationRules: z.unknown(),
  kernelHash: z.string().regex(/^[a-f0-9]{64}$/),
  rulesHash: z.string().regex(/^[a-f0-9]{64}$/),
})
export const SAVED_MARKER = '\n// Projeto conferido depois de descarregar o editor.\n'
