import { z } from 'zod'
import { IdentityUuidSchema } from '../identity'
import { type MultiplayerErrorCode, multiplayerErrorView } from './errors'
import { MULTIPLAYER_LIMITS_V1 as limits } from './limits'
import { MultiplayerManifestSchema } from './manifest-schema'
import type { MultiplayerManifest, ParseResult, PlayerInput, RuleCommand } from './types'

export { dominantMultiplayerMode, MultiplayerManifestSchema } from './manifest-schema'

const uint32 = z.number().int().min(0).max(limits.maxUint32)
const action = z
  .string()
  .min(1)
  .max(limits.maxActionIdChars)
  .regex(/^[a-z][a-z0-9_-]*$/)
const values = z
  .array(z.number().min(-limits.maxNumericMagnitude).max(limits.maxNumericMagnitude))
  .max(limits.maxActionValues)
const playerInputSchema = z.strictObject({ seq: uint32, tick: uint32, action, values })
const ruleCommandSchema = z.strictObject({
  operationId: IdentityUuidSchema,
  expectedRevision: uint32,
  action,
  entityId: uint32.nullable(),
  values,
})

function diagnostic(code: MultiplayerErrorCode, path: string) {
  return { code, path, message: multiplayerErrorView(code, 'child').message }
}

function parseBoundary<T>(schema: z.ZodType<T>, input: unknown): ParseResult<T> {
  const result = schema.safeParse(input)
  if (!result.success)
    return {
      ok: false,
      diagnostics: result.error.issues.map((issue) => {
        const last = issue.path.at(-1)
        const code =
          last === 'protocolVersion' || last === 'formatVersion' || last === 'limitsVersion'
            ? 'PROTOCOL_MISMATCH'
            : 'RULES_INVALID'
        return diagnostic(
          code,
          `$${issue.path.map((part) => (typeof part === 'number' ? `[${part}]` : `.${String(part)}`)).join('')}`,
        )
      }),
    }
  // Só serializar depois do schema limitado. Nenhum campo arbitrário ou coleção enorme chega aqui.
  if (
    new TextEncoder().encode(JSON.stringify(result.data)).byteLength >
    limits.maxControlEnvelopeBytes
  )
    return { ok: false, diagnostics: [diagnostic('RULES_INVALID', '$')] }
  return { ok: true, value: result.data }
}

/** Estrutura e coerência; hashes aprovados, identidade e direito exigem prova na aplicação. */
export function parseMultiplayerManifest(input: unknown): ParseResult<MultiplayerManifest> {
  return parseBoundary(MultiplayerManifestSchema, input)
}

export function parsePlayerInput(input: unknown): ParseResult<PlayerInput> {
  return parseBoundary(playerInputSchema, input)
}

export interface RuleCommandContext {
  /** Referências autorizadas pelo estado atual, nunca uma lista enviada pelo participante. */
  allowedEntityIds: ReadonlySet<number>
}

export function parseRuleCommand(
  input: unknown,
  context?: RuleCommandContext,
): ParseResult<RuleCommand> {
  const result = parseBoundary(ruleCommandSchema, input)
  if (
    result.ok &&
    result.value.entityId !== null &&
    context &&
    !context.allowedEntityIds.has(result.value.entityId)
  )
    return { ok: false, diagnostics: [diagnostic('RULES_INVALID', '$.entityId')] }
  return result
}
