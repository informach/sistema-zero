import { z } from 'zod'
import { StudioExactVersionSchema, StudioSha256Schema } from '../studio/project-environment'
import { MULTIPLAYER_ENGINE_LANGUAGES, type MultiplayerMode } from './types'

/**
 * O esquema do manifesto, num arquivo só dele: o documento do projeto usa este mesmo esquema sem
 * carregar comandos, erros nem as regras.
 */
const mode = z.enum(['cooperative', 'turn-based', 'competitive-action'])
const engineId = z.enum(
  Object.keys(MULTIPLAYER_ENGINE_LANGUAGES) as [
    keyof typeof MULTIPLAYER_ENGINE_LANGUAGES,
    ...Array<keyof typeof MULTIPLAYER_ENGINE_LANGUAGES>,
  ],
)

export const MultiplayerMinimumPlayersSchema = z.union([z.literal(2), z.literal(3), z.literal(4)])

const engineSelection = {
  engineId,
  language: z.enum(['javascript', 'python']),
  engineVersion: StudioExactVersionSchema,
}

/** A escolha de autoria (`EngineSelection`): sem hash e sem versão do adaptador. */
export const MultiplayerEngineSelectionSchema = z
  .strictObject(engineSelection)
  .superRefine((value, context) => {
    if (MULTIPLAYER_ENGINE_LANGUAGES[value.engineId] !== value.language)
      context.addIssue({ code: 'custom', path: ['language'], message: 'language' })
  })

export function dominantMultiplayerMode(modes: readonly MultiplayerMode[]): MultiplayerMode | null {
  if (modes.includes('competitive-action')) return 'competitive-action'
  if (modes.includes('cooperative')) return 'cooperative'
  return modes.includes('turn-based') ? 'turn-based' : null
}

export const MultiplayerManifestSchema = z
  .strictObject({
    formatVersion: z.literal(1),
    mode,
    enabledModes: z.array(mode).min(1).max(3),
    minimumPlayers: MultiplayerMinimumPlayersSchema,
    engine: z.strictObject({
      ...engineSelection,
      adapterVersion: StudioExactVersionSchema,
      engineHash: StudioSha256Schema,
      protocolVersion: z.literal(1),
    }),
    rulesHash: StudioSha256Schema,
    kernelHash: StudioSha256Schema,
    protocolVersion: z.literal(1),
    limitsVersion: z.literal(1),
  })
  .superRefine((value, context) => {
    if (MULTIPLAYER_ENGINE_LANGUAGES[value.engine.engineId] !== value.engine.language)
      context.addIssue({ code: 'custom', path: ['engine', 'language'], message: 'language' })
    if (new Set(value.enabledModes).size !== value.enabledModes.length)
      context.addIssue({ code: 'custom', path: ['enabledModes'], message: 'duplicate' })
    if (dominantMultiplayerMode(value.enabledModes) !== value.mode)
      context.addIssue({ code: 'custom', path: ['mode'], message: 'dominant' })
  })
