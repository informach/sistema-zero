import { z } from 'zod'
import {
  MultiplayerEngineSelectionSchema,
  MultiplayerManifestSchema,
  MultiplayerMinimumPlayersSchema,
} from '../multiplayer/manifest-schema'
import { StudioSha256Schema } from './project-environment'
import { STUDIO_PROJECT_MULTIPLAYER_VERSION } from './project-multiplayer-format'

/**
 * O registro Multiplayer do documento (formato 3, MP-31).
 *
 * - `minimumPlayers` e `engine` são a escolha de quem cria. Não dependem de compilar.
 * - `rules`, `rulesHash` e `manifest` são uma CÓPIA da última compilação. A fonte das regras é o
 *   código do projeto: esta cópia não autoriza publicação, sala nem hospedagem, e a publicação
 *   recompila o documento.
 * - Não há autoria, sala, convite, sessão nem limite próprio: o objeto é estrito.
 *
 * ⚠️ O conteúdo de `rules` é conferido pelo Estúdio (`validateRules` e o hash). Aqui ele só
 * precisa ser um objeto: o tipo recursivo das regras pesaria em todo leitor do documento.
 */
export const StudioProjectMultiplayerSchema = z
  .strictObject({
    version: z.literal(STUDIO_PROJECT_MULTIPLAYER_VERSION),
    minimumPlayers: MultiplayerMinimumPlayersSchema,
    engine: MultiplayerEngineSelectionSchema,
    rules: z
      .custom<Readonly<Record<string, unknown>>>(
        (value) => typeof value === 'object' && value !== null && !Array.isArray(value),
      )
      .optional(),
    rulesHash: StudioSha256Schema.optional(),
    manifest: MultiplayerManifestSchema.optional(),
  })
  .superRefine((value, context) => {
    if ((value.rules === undefined) !== (value.rulesHash === undefined))
      context.addIssue({
        code: 'custom',
        path: ['rulesHash'],
        message: 'As regras e o hash delas precisam estar juntos.',
      })
    const manifest = value.manifest
    if (!manifest) return
    if (
      manifest.rulesHash !== value.rulesHash ||
      manifest.minimumPlayers !== value.minimumPlayers ||
      manifest.engine.engineId !== value.engine.engineId ||
      manifest.engine.language !== value.engine.language ||
      manifest.engine.engineVersion !== value.engine.engineVersion
    )
      context.addIssue({
        code: 'custom',
        path: ['manifest'],
        message: 'O manifesto não corresponde às regras e à configuração do projeto.',
      })
  })

export type StudioProjectMultiplayer = z.infer<typeof StudioProjectMultiplayerSchema>
