import { z } from 'zod'
import {
  MultiplayerEngineSelectionSchema,
  MultiplayerManifestSchema,
  MultiplayerMinimumPlayersSchema,
} from '../multiplayer/manifest-schema'
import { StudioSha256Schema } from './project-environment'
import {
  STUDIO_PROJECT_MULTIPLAYER_ENGINE_SWITCH_MAP_VERSION,
  STUDIO_PROJECT_MULTIPLAYER_ENGINE_SWITCH_VERSION,
  STUDIO_PROJECT_MULTIPLAYER_VERSION,
} from './project-multiplayer-format'

/**
 * O registro Multiplayer do documento (formato 3, MP-31).
 *
 * - `minimumPlayers` e `engine` são a escolha de quem cria. Não dependem de compilar.
 * - `rules`, `rulesHash` e `manifest` são uma CÓPIA da última compilação. A fonte das regras é o
 *   código do projeto: esta cópia não autoriza publicação, sala nem hospedagem, e a publicação
 *   recompila o documento.
 * - Não há autoria, sala, convite, sessão nem limite próprio: o objeto é estrito.
 * - Versão 2 (troca de motor): os mesmos campos e mais `engineSwitch`, com o motor de antes e o de
 *   agora, o mapa explícito dos ids e a cópia exata do registro anterior (o desfazer). A versão 1
 *   continua lida e gravada como sempre.
 *
 * ⚠️ O conteúdo de `rules` é conferido pelo Estúdio (`validateRules` e o hash). Aqui ele só
 * precisa ser um objeto: o tipo recursivo das regras pesaria em todo leitor do documento. Pela
 * mesma razão, a correspondência do mapa com as regras é conferida no Estúdio
 * (`assertMultiplayerRecord`); aqui ficam só a forma e a coerência entre os motores.
 */
const recordFields = {
  minimumPlayers: MultiplayerMinimumPlayersSchema,
  engine: MultiplayerEngineSelectionSchema,
  rules: z
    .custom<Readonly<Record<string, unknown>>>(
      (value) => typeof value === 'object' && value !== null && !Array.isArray(value),
    )
    .optional(),
  rulesHash: StudioSha256Schema.optional(),
  manifest: MultiplayerManifestSchema.optional(),
}

type RecordFields = {
  minimumPlayers: number
  engine: { engineId: string; language: string; engineVersion: string }
  rules?: unknown
  rulesHash?: string
  manifest?: z.infer<typeof MultiplayerManifestSchema>
}

function refineRecord(value: RecordFields, context: z.RefinementCtx): void {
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
}

const StudioProjectMultiplayerV1Schema = z
  .strictObject({ version: z.literal(STUDIO_PROJECT_MULTIPLAYER_VERSION), ...recordFields })
  .superRefine(refineRecord)

/** Um id das regras (o mesmo formato do `RuleId` do contrato). */
const RuleIdSchema = z
  .string()
  .min(1)
  .max(64)
  .regex(/^[a-z][a-z0-9_-]*$/)
const InstanceIdSchema = z.number().int().min(1).max(0xffff_ffff)
const SlotSchema = z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)])
/** Teto da lista de cada parte; a correspondência exata com as regras vem no Estúdio. */
const MAP_ENTRIES = 4096

function pairs<T extends z.ZodType<string | number>>(id: T) {
  return z.array(z.tuple([id, id])).max(MAP_ENTRIES)
}
function ids<T extends z.ZodType<string | number>>(id: T) {
  return z.array(id).max(MAP_ENTRIES)
}

/**
 * O mapa explícito da troca: cada id do registro anterior tem um par no registro novo (`ids`) ou
 * está em `removed`, porque era do motor antigo (a aventura do Jogo 2D Avançado, o mapa do Mundo
 * 3D) e não existe no novo. As vagas também são listadas: elas não dependem do motor.
 */
export const StudioProjectMultiplayerEngineSwitchIdsSchema = z.strictObject({
  entities: pairs(RuleIdSchema),
  instances: pairs(InstanceIdSchema),
  actions: pairs(RuleIdSchema),
  globals: pairs(RuleIdSchema),
  objectives: pairs(RuleIdSchema),
  phases: pairs(RuleIdSchema),
  teams: pairs(RuleIdSchema),
  assets: pairs(RuleIdSchema),
  slots: z.array(z.tuple([SlotSchema, SlotSchema])).max(4),
})

export const StudioProjectMultiplayerEngineSwitchRemovedSchema = z.strictObject({
  entities: ids(RuleIdSchema),
  instances: ids(InstanceIdSchema),
  actions: ids(RuleIdSchema),
  globals: ids(RuleIdSchema),
  objectives: ids(RuleIdSchema),
  phases: ids(RuleIdSchema),
  teams: ids(RuleIdSchema),
  assets: ids(RuleIdSchema),
})

const engineSwitchFields = {
  version: z.literal(STUDIO_PROJECT_MULTIPLAYER_ENGINE_SWITCH_MAP_VERSION),
  from: MultiplayerEngineSelectionSchema,
  to: MultiplayerEngineSelectionSchema,
  ids: StudioProjectMultiplayerEngineSwitchIdsSchema,
  removed: StudioProjectMultiplayerEngineSwitchRemovedSchema,
}

type EngineSwitchFields = {
  from: RecordFields['engine']
  to: RecordFields['engine']
  ids: z.infer<typeof StudioProjectMultiplayerEngineSwitchIdsSchema>
  removed: z.infer<typeof StudioProjectMultiplayerEngineSwitchRemovedSchema>
}

const sameEngine = (a: RecordFields['engine'], b: RecordFields['engine']) =>
  a.engineId === b.engineId && a.language === b.language && a.engineVersion === b.engineVersion

function refineEngineSwitch(
  value: RecordFields & { engineSwitch: EngineSwitchFields & { previous?: RecordFields } },
  context: z.RefinementCtx,
): void {
  refineRecord(value, context)
  const { from, to, ids: map, removed, previous } = value.engineSwitch
  const issue = (path: (string | number)[], message: string) =>
    context.addIssue({ code: 'custom', path: ['engineSwitch', ...path], message })
  if (!sameEngine(to, value.engine)) issue(['to'], 'O motor da troca não é o motor do registro.')
  if (sameEngine(from, to)) issue(['from'], 'Uma troca de motor precisa de dois motores.')
  if (from.language !== to.language)
    issue(['to', 'language'], 'A troca de motor não muda a linguagem do projeto.')
  for (const [key, list] of Object.entries(map) as [string, readonly (readonly unknown[])[]][]) {
    const sources = new Set(list.map((pair) => pair[0]))
    const targets = new Set(list.map((pair) => pair[1]))
    const gone = new Set<unknown>((removed as Record<string, readonly unknown[]>)[key] ?? [])
    if (
      sources.size !== list.length ||
      targets.size !== list.length ||
      [...sources].some((id) => gone.has(id)) ||
      gone.size !== ((removed as Record<string, readonly unknown[]>)[key]?.length ?? 0)
    )
      issue(['ids', key], 'Cada id aparece uma vez só no mapa da troca.')
  }
  if (map.slots.some(([before, after]) => before !== after))
    issue(['ids', 'slots'], 'As vagas não mudam com o motor.')
  if (!previous) return
  if (!sameEngine(previous.engine, from))
    issue(['previous', 'engine'], 'O registro anterior não é o do motor de antes.')
  if (previous.minimumPlayers !== value.minimumPlayers)
    issue(['previous', 'minimumPlayers'], 'A troca de motor não muda o número de jogadores.')
}

/** O registro de uma troca guardado DENTRO de outra troca: sem o anterior dele (um passo só). */
const StudioProjectMultiplayerV2NestedSchema = z
  .strictObject({
    version: z.literal(STUDIO_PROJECT_MULTIPLAYER_ENGINE_SWITCH_VERSION),
    ...recordFields,
    engineSwitch: z.strictObject(engineSwitchFields),
  })
  .superRefine(refineEngineSwitch)

const StudioProjectMultiplayerV2Schema = z
  .strictObject({
    version: z.literal(STUDIO_PROJECT_MULTIPLAYER_ENGINE_SWITCH_VERSION),
    ...recordFields,
    engineSwitch: z.strictObject({
      ...engineSwitchFields,
      /**
       * A cópia exata do registro de antes da troca: voltar ao motor anterior devolve este objeto
       * como estava. Falta só quando o próprio registro já veio de um desfazer.
       */
      previous: z
        .discriminatedUnion('version', [
          StudioProjectMultiplayerV1Schema,
          StudioProjectMultiplayerV2NestedSchema,
        ])
        .optional(),
    }),
  })
  .superRefine(refineEngineSwitch)

export const StudioProjectMultiplayerSchema = z.discriminatedUnion('version', [
  StudioProjectMultiplayerV1Schema,
  StudioProjectMultiplayerV2Schema,
])

export type StudioProjectMultiplayer = z.infer<typeof StudioProjectMultiplayerSchema>
export type StudioProjectMultiplayerEngineSwitch = Extract<
  StudioProjectMultiplayer,
  { version: 2 }
>['engineSwitch']
