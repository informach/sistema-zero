/**
 * L0: oferta e apresentação recebem a autorização pronta; nunca concedem uma capacidade.
 * Não há leitura de documento, idade, licença, escola ou armazenamento neste módulo puro.
 */
import { z } from 'zod'

/** Identidades da apresentação, separadas do CreativeTool legado (`estudio-completo`). */
export const CREATOR_PRESENTATION_TOOLS = [
  'studio',
  'pinta',
  'molda',
  'molda-cenarios',
  'pensa',
] as const
export type CreatorPresentationTool = (typeof CREATOR_PRESENTATION_TOOLS)[number]
export const CreatorPresentationToolSchema = z.enum(CREATOR_PRESENTATION_TOOLS)

const resourceId = z.string().trim().min(1).max(128)

/** `only: []` significa nenhum; nunca significa todos por convenção de um editor. */
export type CreatorResourceSelection =
  | { readonly mode: 'all' }
  | { readonly mode: 'none' }
  | { readonly mode: 'only'; readonly ids: readonly string[] }

export const CreatorResourceSelectionSchema = z.discriminatedUnion('mode', [
  z.strictObject({ mode: z.literal('all') }),
  z.strictObject({ mode: z.literal('none') }),
  z.strictObject({ mode: z.literal('only'), ids: z.array(resourceId).max(10_000) }),
]) satisfies z.ZodType<CreatorResourceSelection>

export const CreatorPresentationPresetRefSchema = z.strictObject({
  id: z
    .string()
    .min(1)
    .max(128)
    .regex(/^[a-z][a-z0-9-]*$/),
  version: z.number().int().positive().max(2_147_483_647),
})
export type CreatorPresentationPresetRef = Readonly<
  z.infer<typeof CreatorPresentationPresetRefSchema>
>

export const CreatorPresentationSupportsSchema = z.strictObject({
  words: z.boolean().optional(),
  narration: z.boolean().optional(),
  largeControls: z.boolean().optional(),
  reducedMotion: z.boolean().optional(),
})
export type CreatorPresentationSupports = Readonly<
  z.infer<typeof CreatorPresentationSupportsSchema>
>

export const CreatorToolPreferenceSchema = z.strictObject({
  presetRef: CreatorPresentationPresetRefSchema,
  detail: z.enum(['initial', 'expanded']),
  supports: CreatorPresentationSupportsSchema.optional(),
})
export type CreatorToolPreference = Readonly<z.infer<typeof CreatorToolPreferenceSchema>>

export interface CreatorToolPreferences {
  readonly version: 1
  readonly tools: Readonly<Partial<Record<CreatorPresentationTool, CreatorToolPreference>>>
}
export const CreatorToolPreferencesSchema = z.strictObject({
  version: z.literal(1),
  tools: z.partialRecord(CreatorPresentationToolSchema, CreatorToolPreferenceSchema),
}) satisfies z.ZodType<CreatorToolPreferences>

/** O dono vem da sessão/contexto autorizado; não faz parte do comando de preferência. */
export const CreatorToolPreferencePatchSchema = z.strictObject({
  tool: CreatorPresentationToolSchema,
  preference: CreatorToolPreferenceSchema.nullable(),
})
export type CreatorToolPreferencePatch = z.infer<typeof CreatorToolPreferencePatchSchema>
export const CreatorToolPreferenceUpdateSchema = CreatorToolPreferencePatchSchema
export type CreatorToolPreferenceUpdate = CreatorToolPreferencePatch

/** Leitura tolerante de campos futuros; o comando de escrita acima continua estrito. */
const storedPreferenceSchema = z.object({
  presetRef: CreatorPresentationPresetRefSchema.strip(),
  detail: z.enum(['initial', 'expanded']),
  supports: CreatorPresentationSupportsSchema.strip().optional(),
})

/** Ausência, formato inválido ou versão futura não muda o armazenamento nem vira autorização. */
export function readCreatorToolPreferences(value: unknown): CreatorToolPreferences {
  if (!value || typeof value !== 'object') return { version: 1, tools: {} }
  const envelope = value as { version?: unknown; tools?: unknown }
  // Não interpretar uma semântica futura como v1. O storage deve recusar escrita, sem downgrade.
  if (envelope.version !== 1 || !envelope.tools || typeof envelope.tools !== 'object')
    return { version: 1, tools: {} }
  const tools: Partial<Record<CreatorPresentationTool, CreatorToolPreference>> = {}
  for (const tool of CREATOR_PRESENTATION_TOOLS) {
    const parsed = storedPreferenceSchema.safeParse(
      (envelope.tools as Record<string, unknown>)[tool],
    )
    if (parsed.success) tools[tool] = parsed.data
  }
  return { version: 1, tools }
}

/** Atualiza só a ferramenta pedida; `null` volta ao padrão sem apagar outras preferências. */
export function withCreatorToolPreference(
  preferences: CreatorToolPreferences,
  tool: CreatorPresentationTool,
  preference: CreatorToolPreference | null,
): CreatorToolPreferences {
  const current = CreatorToolPreferencesSchema.parse(preferences)
  const change = CreatorToolPreferenceUpdateSchema.parse({ tool, preference })
  const tools = { ...current.tools }
  if (change.preference === null) delete tools[change.tool]
  else tools[change.tool] = change.preference
  return { version: 1, tools }
}

export interface CreatorResourceReplacement {
  readonly from: string
  readonly to: string
}
const replacementSchema = z.strictObject({ from: resourceId, to: resourceId })

export interface CreatorPresentationPreset {
  readonly schemaVersion: 1
  readonly ref: CreatorPresentationPresetRef
  readonly tool: CreatorPresentationTool
  readonly initialResources: CreatorResourceSelection
  readonly defaultSupports: CreatorPresentationSupports
  /** Só uma referência escolhida explicitamente ou a atividade aplica estas substituições. */
  readonly replacements?: readonly CreatorResourceReplacement[]
}
export const CreatorPresentationPresetSchema = z.strictObject({
  schemaVersion: z.literal(1),
  ref: CreatorPresentationPresetRefSchema,
  tool: CreatorPresentationToolSchema,
  initialResources: CreatorResourceSelectionSchema,
  defaultSupports: CreatorPresentationSupportsSchema,
  replacements: z.array(replacementSchema).max(128).optional(),
}) satisfies z.ZodType<CreatorPresentationPreset>

/** Último fallback conhecido: preserva requisitos autorizados e não inventa oferta inicial. */
export function safeCreatorPresentationPreset(
  tool: CreatorPresentationTool,
): CreatorPresentationPreset {
  return Object.freeze({
    schemaVersion: 1,
    ref: Object.freeze({ id: `${tool}-safe-entry`, version: 1 }),
    tool,
    initialResources: Object.freeze({ mode: 'none' }),
    defaultSupports: Object.freeze({
      words: true,
      narration: true,
      largeControls: false,
      reducedMotion: false,
    }),
  })
}

function sameRef(a: CreatorPresentationPresetRef, b: CreatorPresentationPresetRef): boolean {
  return a.id === b.id && a.version === b.version
}

/** O registro é do host. Uma preferência nunca pode trazer a definição de um preset. */
export function selectCreatorPresentationPreset(input: {
  readonly tool: CreatorPresentationTool
  readonly presets: readonly CreatorPresentationPreset[]
  readonly fallbackPreset: CreatorPresentationPreset
  readonly reference?: CreatorPresentationPresetRef
}): { readonly preset: CreatorPresentationPreset; readonly usedFallback: boolean } {
  const selected = input.reference
    ? input.presets.find(
        (preset) => preset.tool === input.tool && sameRef(preset.ref, input.reference!),
      )
    : undefined
  if (selected) return { preset: selected, usedFallback: false }
  const fallback =
    input.fallbackPreset.tool === input.tool
      ? input.fallbackPreset
      : safeCreatorPresentationPreset(input.tool)
  return {
    preset: fallback,
    usedFallback: input.reference !== undefined || fallback !== input.fallbackPreset,
  }
}

function unique(ids: readonly string[]): string[] {
  return [...new Set(ids)]
}

/** `only` respeita a ordem editorial; `all` preserva a ordem dos candidatos. */
export function selectCreatorResourceIds(
  candidates: readonly string[],
  selection: CreatorResourceSelection,
): readonly string[] {
  if (selection.mode === 'none') return []
  if (selection.mode === 'all') return unique(candidates)
  const available = new Set(candidates)
  return unique(selection.ids).filter((id) => available.has(id))
}

export interface CreatorPresentationInput {
  readonly tool: CreatorPresentationTool
  /** Resultado já conferido: licença, IA, escola, linguagem, repertório e contexto, quando aplicáveis. */
  readonly authorizedIds: readonly string[]
  /** Oferta vigente, independente da preferência. Não recebe ganho implícito de um preset. */
  readonly offer: CreatorResourceSelection
  readonly presets: readonly CreatorPresentationPreset[]
  readonly fallbackPreset: CreatorPresentationPreset
  readonly preference?: CreatorToolPreference
  /** Curadoria, não autorização. Restrições obrigatórias já precisam estar em authorizedIds. */
  readonly activity?: {
    readonly resources: CreatorResourceSelection
    readonly replacements?: readonly CreatorResourceReplacement[]
  }
  /** IDs extraídos do projeto, não uma concessão. O documento não é entrada mutável do resolver. */
  readonly projectRequiredIds?: readonly string[]
}

export interface CreatorPresentationResolution {
  readonly authorizedIds: readonly string[]
  readonly offeredIds: readonly string[]
  readonly initialIds: readonly string[]
  readonly visibleIds: readonly string[]
  /** Recursos adicionais, mesmo quando detail=expanded já os deixa visíveis. */
  readonly moreIds: readonly string[]
  readonly projectRequiredIds: readonly string[]
  readonly requiredButDeniedIds: readonly string[]
  /** Saíram apenas dos destaques; continuam em offeredIds/moreIds, sem perda de direito. */
  readonly suppressedIds: readonly string[]
  readonly presetRef: CreatorPresentationPresetRef
  readonly detail: 'initial' | 'expanded'
  readonly supports: CreatorPresentationSupports
  readonly usedFallback: boolean
}

function mergeSupports(
  defaults: CreatorPresentationSupports,
  overrides: CreatorPresentationSupports | undefined,
): CreatorPresentationSupports {
  const result = { ...defaults }
  for (const key of ['words', 'narration', 'largeControls', 'reducedMotion'] as const) {
    const value = overrides?.[key]
    if (typeof value === 'boolean') result[key] = value
  }
  return result
}

/**
 * Nenhuma união pode ultrapassar authorizedIds. Um recurso necessário mas negado fica diagnosticado;
 * o host conserva o conteúdo e trata a indisponibilidade, em vez de saneá-lo ou conceder um direito.
 */
export function resolveCreatorPresentation(
  input: CreatorPresentationInput,
): CreatorPresentationResolution {
  const authorizedIds = unique(input.authorizedIds)
  const authorized = new Set(authorizedIds)
  const selected = selectCreatorPresentationPreset({
    tool: input.tool,
    presets: input.presets,
    fallbackPreset: input.fallbackPreset,
    ...(input.preference ? { reference: input.preference.presetRef } : {}),
  })
  const detail = input.preference?.detail ?? 'initial'
  const bandOffer = selectCreatorResourceIds(authorizedIds, input.offer)
  const offeredIds = input.activity
    ? selectCreatorResourceIds(bandOffer, input.activity.resources)
    : bandOffer
  const offered = new Set(offeredIds)
  let initialIds = input.activity
    ? [...offeredIds]
    : [...selectCreatorResourceIds(offeredIds, selected.preset.initialResources)]
  // Abrir Mais recursos não escolhe outro motor. Só o preset escolhido ou a atividade fazem isso.
  const replacements =
    input.activity?.replacements ??
    (input.preference && !selected.usedFallback ? selected.preset.replacements : undefined) ??
    []
  const suppressedIds: string[] = []
  for (const { from, to } of replacements) {
    if (from === to || !offered.has(to)) continue
    const index = initialIds.indexOf(from)
    if (index < 0) continue
    initialIds = initialIds.filter((id) => id !== from && id !== to)
    initialIds.splice(Math.min(index, initialIds.length), 0, to)
    suppressedIds.push(from)
  }
  const initial = new Set(initialIds)
  const projectRequiredIds = unique(input.projectRequiredIds ?? [])
  const allowedRequirements = projectRequiredIds.filter((id) => authorized.has(id))
  return {
    authorizedIds,
    offeredIds,
    initialIds,
    visibleIds: unique([
      ...(detail === 'expanded' ? offeredIds : initialIds),
      ...allowedRequirements,
    ]),
    moreIds: offeredIds.filter((id) => !initial.has(id)),
    projectRequiredIds,
    requiredButDeniedIds: projectRequiredIds.filter((id) => !authorized.has(id)),
    suppressedIds: unique(suppressedIds),
    presetRef: { ...selected.preset.ref },
    detail,
    supports: mergeSupports(selected.preset.defaultSupports, input.preference?.supports),
    usedFallback: selected.usedFallback,
  }
}
