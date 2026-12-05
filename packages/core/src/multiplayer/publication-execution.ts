import { z } from 'zod'
import { parseMultiplayerManifest } from './schemas'

const manifest = z.unknown().transform((value, ctx) => {
  const parsed = parseMultiplayerManifest(value)
  if (parsed.ok) return parsed.value
  ctx.addIssue({ code: 'custom', message: 'Manifesto de execução inválido.' })
  return z.NEVER
})
/** Reader before writer: MP-31 must bind this envelope into the immutable published artifact. */
export const PublicationExecutionSchema = z.discriminatedUnion('mode', [
  z.strictObject({ version: z.literal(1), mode: z.literal('individual'), manifest: z.null() }),
  z.strictObject({ version: z.literal(1), mode: z.literal('multiplayer'), manifest }),
])
export type PublicationExecution = z.infer<typeof PublicationExecutionSchema>
export function readPublicationExecution(value: unknown): PublicationExecution {
  // Only an absent field denotes a legacy individual revision. Invalid/null/future data fails.
  return value === undefined
    ? { version: 1, mode: 'individual', manifest: null }
    : PublicationExecutionSchema.parse(value)
}
