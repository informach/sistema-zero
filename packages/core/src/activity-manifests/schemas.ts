import { z } from 'zod'
import { ActivityInteractionDefinitionSchema } from '../activity-interactions'
import {
  ACTIVITY_REFLECTION_STATEMENT_MAX,
  ACTIVITY_REFLECTION_STATEMENTS_MAX,
} from '../activity-library/content'
import { type ActivityDraftContent, ActivityDraftContentSchema } from '../activity-library/drafts'
import { CreateActivityLibraryCommandSchema } from '../activity-library/library'
import { VersionSchema } from '../contracts'
import {
  ACTIVITY_MANIFEST_ACTIVITIES_MAX,
  ACTIVITY_MANIFEST_CONTENT_MAX_BYTES,
  ACTIVITY_MANIFEST_KEY_MAX,
  ACTIVITY_MANIFEST_MAX_BYTES,
  ACTIVITY_MANIFEST_SCHEMA_VERSION,
  activityManifestJsonBytes,
} from './limits'

export const ActivityManifestKeySchema = z
  .string()
  .min(1)
  .max(ACTIVITY_MANIFEST_KEY_MAX)
  .regex(
    /^[a-z][a-z0-9]*(?:[-_.][a-z0-9]+)*$/,
    'Use uma chave estável com letras minúsculas, números, ponto, hífen ou sublinhado.',
  )
export const ActivityManifestNamespaceSchema = ActivityManifestKeySchema
const unique = (values: readonly string[]) => new Set(values).size === values.length
const keys = z
  .array(ActivityManifestKeySchema)
  .max(40)
  .refine(unique, 'Uma referência aparece uma vez.')
  .readonly()
const empty = z.array(z.never()).max(0).readonly()
const draftFields = ActivityDraftContentSchema.unwrap().shape
const variantFields = draftFields.variants.unwrap().element.unwrap().shape
const stepFields = variantFields.steps.unwrap().element.unwrap().shape
const objectiveFields = draftFields.objectives.unwrap().element.unwrap().shape
const criterionFields = draftFields.criteria.unwrap().element.unwrap().shape

const PortableWorkspaceSchema = z
  .discriminatedUnion('kind', [
    z
      .strictObject({
        kind: z.literal('interactive'),
        interaction: ActivityInteractionDefinitionSchema,
      })
      .readonly(),
    z
      .strictObject({
        kind: z.literal('reflection'),
        statements: z
          .array(z.string().trim().min(1).max(ACTIVITY_REFLECTION_STATEMENT_MAX))
          .min(1)
          .max(ACTIVITY_REFLECTION_STATEMENTS_MAX)
          .refine(unique)
          .readonly()
          .optional(),
      })
      .readonly(),
  ])
  .readonly()

const PortableStepSchema = z
  .strictObject({
    key: ActivityManifestKeySchema,
    title: stepFields.title,
    learnerDocument: z.null({
      error: 'O manifesto V1 usa instruções inline, sem documento anexado.',
    }),
    workspace: PortableWorkspaceSchema,
    learning: stepFields.learning,
    criterionKeys: keys,
    assets: empty,
  })
  .readonly()

const PortableVariantSchema = z
  .strictObject({
    key: ActivityManifestKeySchema,
    title: variantFields.title,
    modality: z.literal('interactive', {
      error: 'O manifesto V1 aceita somente variantes interativas.',
    }),
    interactionPolicy: variantFields.interactionPolicy,
    audience: variantFields.audience,
    devices: variantFields.devices,
    format: z.literal('solve'),
    authorialContribution: variantFields.authorialContribution,
    requiredChanges: empty,
    baseline: z.null({ error: 'Projetos base ainda não são portáteis no manifesto V1.' }),
    solution: z.null({
      error: 'Soluções em arquivo de projeto ainda não são portáteis no manifesto V1.',
    }),
    estimatedMinutes: variantFields.estimatedMinutes,
    prerequisites: variantFields.prerequisites,
    supports: variantFields.supports,
    alternatives: variantFields.alternatives,
    steps: z.array(PortableStepSchema).min(1).max(64).readonly(),
  })
  .readonly()

const PortableActivityContentObjectSchema = z.strictObject({
  title: draftFields.title,
  description: draftFields.description,
  objectives: z
    .array(
      z
        .strictObject({
          key: ActivityManifestKeySchema,
          observableResult: objectiveFields.observableResult,
          criterionKeys: keys,
        })
        .readonly(),
    )
    .max(20)
    .readonly(),
  criteria: z
    .array(
      z
        .strictObject({
          key: ActivityManifestKeySchema,
          statement: criterionFields.statement,
          verification: z.enum(['interactive_check', 'editorial_observation']).nullable(),
          scope: z.literal('creator_action').nullable(),
          requiresAuthorialChange: z.literal(false),
          ruleRef: criterionFields.ruleRef,
        })
        .readonly(),
    )
    .max(40)
    .readonly(),
  skillsPracticed: draftFields.skillsPracticed,
  curricularReferences: draftFields.curricularReferences,
  startingInstructions: draftFields.startingInstructions,
  playtestProcedure: draftFields.playtestProcedure,
  homeGuide: z.null({
    error: 'O manifesto V1 usa orientação familiar inline, sem arquivo anexado.',
  }),
  professionalGuide: z.null({
    error: 'O manifesto V1 usa orientação profissional inline, sem arquivo anexado.',
  }),
  homeGuidance: draftFields.homeGuidance,
  professionalGuidance: draftFields.professionalGuidance,
  variants: z.array(PortableVariantSchema).min(1).max(24).readonly(),
  record: draftFields.record,
  learning: draftFields.learning,
})

type PortableActivityFields = z.infer<typeof PortableActivityContentObjectSchema>
export type ActivityManifestIdNode = Readonly<
  | { kind: 'objective' | 'criterion' | 'variant'; key: string }
  | { kind: 'step'; key: string; variantKey: string }
>
export type ActivityManifestKeyNode = Readonly<
  | { kind: 'objective' | 'criterion' | 'variant'; id: string }
  | { kind: 'step'; id: string; variantId: string }
>
export type ActivityManifestIdResolver = (node: ActivityManifestIdNode) => string
export type ActivityManifestKeyResolver = (node: ActivityManifestKeyNode) => string

/** O separador não é admitido nas chaves, evitando colisões entre identidade e escopo. */
export function activityManifestNodePath(node: ActivityManifestIdNode): string {
  return node.kind === 'step' ? `step:${node.variantKey}:${node.key}` : `${node.kind}:${node.key}`
}

/** Projeção única, também usada para medir o tamanho após trocar chaves por UUIDs. */
export function materializePortableActivityFields(
  content: PortableActivityFields,
  resolveId: ActivityManifestIdResolver,
): ActivityDraftContent {
  const { objectives, criteria, variants, ...fields } = content
  const criterionIds = (values: readonly string[]) =>
    values.map((key) => resolveId({ kind: 'criterion', key }))
  return {
    ...fields,
    objectives: objectives.map(({ key, criterionKeys, ...objective }) => ({
      ...objective,
      id: resolveId({ kind: 'objective', key }),
      criterionIds: criterionIds(criterionKeys),
    })),
    criteria: criteria.map(({ key, ...criterion }) => ({
      ...criterion,
      id: resolveId({ kind: 'criterion', key }),
    })),
    variants: variants.map(({ key, steps, ...variant }) => ({
      ...variant,
      id: resolveId({ kind: 'variant', key }),
      steps: steps.map(({ key: stepKey, criterionKeys, ...step }) => ({
        ...step,
        id: resolveId({ kind: 'step', key: stepKey, variantKey: key }),
        criterionIds: criterionIds(criterionKeys),
      })),
    })),
  }
}

export const PortableActivityContentSchema = PortableActivityContentObjectSchema.superRefine(
  (content, ctx) => {
    const issue = (path: (string | number)[], message: string) =>
      ctx.addIssue({ code: 'custom', path, message })
    for (const field of ['objectives', 'criteria', 'variants'] as const)
      if (!unique(content[field].map((item) => item.key)))
        issue([field], 'Cada item precisa de uma chave diferente dentro desta lista.')
    const criteria = new Set(content.criteria.map((criterion) => criterion.key))
    const checkReferences = (values: readonly string[], path: (string | number)[]) => {
      if (values.some((key) => !criteria.has(key)))
        issue(path, 'Uma referência aponta para um critério que não existe nesta atividade.')
    }
    for (const [index, objective] of content.objectives.entries())
      checkReferences(objective.criterionKeys, ['objectives', index, 'criterionKeys'])
    for (const [index, variant] of content.variants.entries()) {
      if (!unique(variant.steps.map((step) => step.key)))
        issue(['variants', index, 'steps'], 'As etapas da variante precisam de chaves diferentes.')
      if (!variant.steps.some((step) => step.workspace.kind === 'interactive'))
        issue(
          ['variants', index, 'steps'],
          'O manifesto V1 precisa de ao menos um desafio interativo em cada variante.',
        )
      for (const [stepIndex, step] of variant.steps.entries())
        checkReferences(step.criterionKeys, [
          'variants',
          index,
          'steps',
          stepIndex,
          'criterionKeys',
        ])
    }
    // Todos os UUIDs válidos têm o mesmo comprimento. A medição independe dos IDs do destino.
    const sized = materializePortableActivityFields(
      content,
      () => '00000000-0000-4000-8000-000000000000',
    )
    if (activityManifestJsonBytes(sized) > ACTIVITY_MANIFEST_CONTENT_MAX_BYTES)
      issue(
        [],
        'A atividade materializada é grande demais para a edição normal de 1 MiB. Reduza o conteúdo antes de importar.',
      )
  },
).readonly()
export type PortableActivityContent = z.infer<typeof PortableActivityContentSchema>

const libraryFields = CreateActivityLibraryCommandSchema.unwrap().shape
export const ActivityManifestMetadataSchema = z
  .strictObject({
    slug: libraryFields.slug,
    title: libraryFields.title,
    description: libraryFields.description,
    learner: libraryFields.learner,
    curriculumFramework: libraryFields.curriculumFramework,
  })
  .readonly()
export type ActivityManifestMetadata = z.infer<typeof ActivityManifestMetadataSchema>

const identity = {
  sourceNamespace: ActivityManifestNamespaceSchema,
  key: ActivityManifestKeySchema,
  contentVersion: VersionSchema,
}
export const ActivityManifestEntrySchema = z
  .strictObject({ ...identity, content: PortableActivityContentSchema })
  .readonly()
export type ActivityManifestEntry = z.infer<typeof ActivityManifestEntrySchema>

export function activityManifestEntryIdentity(
  value: Pick<ActivityManifestEntry, 'sourceNamespace' | 'key'>,
): string {
  return `${value.sourceNamespace}:${value.key}`
}

const ActivityManifestObjectSchema = z.discriminatedUnion('kind', [
  z
    .strictObject({
      schemaVersion: z.literal(ACTIVITY_MANIFEST_SCHEMA_VERSION),
      kind: z.literal('activity'),
      ...identity,
      content: PortableActivityContentSchema,
    })
    .readonly(),
  z
    .strictObject({
      schemaVersion: z.literal(ACTIVITY_MANIFEST_SCHEMA_VERSION),
      kind: z.literal('library'),
      ...identity,
      library: ActivityManifestMetadataSchema,
      activities: z
        .array(ActivityManifestEntrySchema)
        .min(1)
        .max(ACTIVITY_MANIFEST_ACTIVITIES_MAX)
        .refine(
          (entries) => unique(entries.map(activityManifestEntryIdentity)),
          'A mesma origem e chave de atividade aparece mais de uma vez.',
        )
        .readonly(),
    })
    .readonly(),
])

/** Limita JSON antes de percorrer schemas de conteúdo maiores. */
export function boundedActivityManifestJson(maxBytes: number, message: string) {
  return z.unknown().superRefine((value, ctx) => {
    try {
      if (activityManifestJsonBytes(value) > maxBytes) ctx.addIssue({ code: 'custom', message })
    } catch {
      ctx.addIssue({
        code: 'custom',
        message: 'O conteúdo precisa ser um objeto JSON válido, sem referências circulares.',
      })
    }
  })
}
export const ActivityManifestSchema = boundedActivityManifestJson(
  ACTIVITY_MANIFEST_MAX_BYTES,
  'O manifesto excede o limite de 2 MiB.',
).pipe(ActivityManifestObjectSchema)
export type ActivityManifest = z.infer<typeof ActivityManifestSchema>

export function activityManifestEntries(
  manifest: ActivityManifest,
): readonly ActivityManifestEntry[] {
  return manifest.kind === 'library'
    ? manifest.activities
    : [
        {
          sourceNamespace: manifest.sourceNamespace,
          key: manifest.key,
          contentVersion: manifest.contentVersion,
          content: manifest.content,
        },
      ]
}

export function parseActivityManifestJson(text: string): ActivityManifest {
  if (new TextEncoder().encode(text).byteLength > ACTIVITY_MANIFEST_MAX_BYTES)
    throw new Error('O arquivo de manifesto excede o limite de 2 MiB.')
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch {
    throw new Error('O arquivo não contém um JSON válido.')
  }
  return ActivityManifestSchema.parse(value)
}
