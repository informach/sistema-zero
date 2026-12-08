import { z } from 'zod'
import { InstantSchema, Sha256Schema, VersionSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'
import { type ActivityPublicationContent, ActivityPublicationContentSchema } from './content'
import type { ActivityDraftContent } from './drafts'
import type { ActivityLibraryPolicy } from './library'
import type { ActivityMaterialAudience } from './materials'
import type { EditorialCriterionObservation } from './reviews'
import { studioObjectiveAssociationIssues } from './studio-objectives'

/** Recusas que o próprio rascunho explica (prévia). */
export const ACTIVITY_DRAFT_DIAGNOSIS_CODES = [
  'LEARNER_DOCUMENT_REQUIRED',
  'SOLUTION_REQUIRED',
  'GUIDE_REQUIRED',
  'CURRICULAR_REFERENCE_REQUIRED',
  'RULE_REF_UNRESOLVED',
  'SCHEMA_INVALID',
] as const
/** Recusas da aprovação editorial: o revisor observou e a observação não qualifica a atividade. */
export const EDITORIAL_QUALIFICATION_CODES = [
  'REVIEW_CRITERIA_MISMATCH',
  'BASELINE_ALREADY_SATISFIES',
  'AUTHORIAL_GAP_MISSING',
  'SOLUTION_NOT_MEETING',
  'QUALIFICATION_INCONCLUSIVE',
] as const
/** Recusas que só o servidor decide, com o estado persistido. */
export const ACTIVITY_SERVER_REFUSAL_CODES = [
  'MATERIAL_UNVERIFIED',
  'ASSET_LICENSE_REQUIRED',
  'EDITORIAL_APPROVAL_MISSING',
  'SELF_REVIEW',
  'PREVIEW_STALE',
  'VERSION_CONFLICT',
  'LIBRARY_NOT_PUBLISHABLE',
] as const
export const ActivityPublicationIssueCodeSchema = z.enum([
  ...ACTIVITY_DRAFT_DIAGNOSIS_CODES,
  ...EDITORIAL_QUALIFICATION_CODES,
  ...ACTIVITY_SERVER_REFUSAL_CODES,
])
export const ActivityPublicationIssueSchema = z
  .strictObject({
    code: ActivityPublicationIssueCodeSchema,
    path: z
      .array(z.union([z.string().max(100), z.number().int().min(0)]))
      .max(12)
      .readonly(),
    message: z.string().min(1).max(500),
  })
  .readonly()
export const ActivityPreviewViewSchema = z
  .strictObject({
    id: IdentityUuidSchema,
    draftId: IdentityUuidSchema,
    draftVersion: VersionSchema,
    libraryVersion: VersionSchema,
    contentSha256: Sha256Schema,
    ready: z.boolean(),
    issues: z.array(ActivityPublicationIssueSchema).max(200).readonly(),
    createdAt: InstantSchema,
  })
  .readonly()
export type ActivityPublicationIssueCode = z.infer<typeof ActivityPublicationIssueCodeSchema>
export type ActivityPublicationIssue = z.infer<typeof ActivityPublicationIssueSchema>
export type ActivityPreviewView = z.infer<typeof ActivityPreviewViewSchema>

type Path = (string | number)[]
const MAX_ISSUES = 200
const issue = (code: ActivityPublicationIssueCode, path: Path, message: string) =>
  ActivityPublicationIssueSchema.parse({ code, path, message })
const pathKey = (path: readonly PropertyKey[]) => JSON.stringify(path.map(String))

/**
 * Diagnóstico puro do rascunho para a prévia: primeiro as faltas que a autoria precisa saber pelo
 * nome (documento da etapa, solução, guia, referência curricular da biblioteca, conferência
 * automática sem objetivo do Estúdio); o resto do
 * contrato de publicação sai como `SCHEMA_INVALID`, sem repetir o mesmo caminho.
 * Não confere materiais, licenças nem revisão: isso é do servidor.
 */
export function diagnoseActivityDraft(
  draft: ActivityDraftContent,
  library: ActivityLibraryPolicy,
): Readonly<{
  content: ActivityPublicationContent | null
  issues: readonly ActivityPublicationIssue[]
}> {
  const issues: ActivityPublicationIssue[] = []
  for (const [variantIndex, variant] of draft.variants.entries()) {
    for (const [stepIndex, step] of variant.steps.entries())
      if (step.learnerDocument === null && variant.modality !== 'interactive')
        issues.push(
          issue(
            'LEARNER_DOCUMENT_REQUIRED',
            ['variants', variantIndex, 'steps', stepIndex, 'learnerDocument'],
            'Cada etapa precisa do documento completo da criança.',
          ),
        )
    if (variant.solution === null && variant.modality !== 'interactive')
      issues.push(
        issue(
          'SOLUTION_REQUIRED',
          ['variants', variantIndex, 'solution'],
          'A variante precisa da solução de referência para a revisão.',
        ),
      )
  }
  if (
    draft.variants.some((variant) => variant.audience === 'home') &&
    !draft.homeGuide &&
    (draft.variants.some(
      (variant) => variant.audience === 'home' && variant.modality !== 'interactive',
    ) ||
      !draft.homeGuidance?.length)
  )
    issues.push(
      issue('GUIDE_REQUIRED', ['homeGuide'], 'A oferta doméstica precisa de guia para a família.'),
    )
  if (
    draft.variants.some((variant) => variant.audience === 'professional') &&
    !draft.professionalGuide &&
    (draft.variants.some(
      (variant) => variant.audience === 'professional' && variant.modality !== 'interactive',
    ) ||
      !draft.professionalGuidance?.length)
  )
    issues.push(
      issue(
        'GUIDE_REQUIRED',
        ['professionalGuide'],
        'A oferta profissional precisa de guia profissional.',
      ),
    )
  const framework = library.curriculumFramework
  if (
    framework !== null &&
    !draft.curricularReferences.some((reference) => reference.framework === framework)
  )
    issues.push(
      issue(
        'CURRICULAR_REFERENCE_REQUIRED',
        ['curricularReferences'],
        `Esta biblioteca exige ao menos uma referência ${framework} verificável.`,
      ),
    )
  if (draft.record && draft.record.primaryArea === null)
    issues.push(
      issue(
        'SCHEMA_INVALID',
        ['record', 'primaryArea'],
        'Escolha a área principal da ficha (ou retire a ficha).',
      ),
    )
  for (const association of studioObjectiveAssociationIssues(draft))
    issues.push(issue('RULE_REF_UNRESOLVED', association.path, association.message))
  const parsed = ActivityPublicationContentSchema.safeParse(draft)
  if (!parsed.success) {
    const known = new Set(issues.map((item) => pathKey(item.path)))
    for (const zodIssue of parsed.error.issues) {
      const key = pathKey(zodIssue.path)
      if (known.has(key)) continue
      known.add(key)
      issues.push(
        issue(
          'SCHEMA_INVALID',
          zodIssue.path
            .slice(0, 12)
            .map((part) => (typeof part === 'number' ? part : String(part).slice(0, 100))),
          (zodIssue.message || 'Campo inválido.').slice(0, 500),
        ),
      )
    }
  }
  return Object.freeze({
    content: parsed.success && issues.length === 0 ? parsed.data : null,
    issues: Object.freeze(issues.slice(0, MAX_ISSUES)),
  })
}

/**
 * Qualificação pura da observação editorial contra o conteúdo exato da prévia.
 * - toda variante × critério precisa de uma observação (`REVIEW_CRITERIA_MISMATCH`);
 * - partida que já cumpre todos os critérios não ensina nada (`BASELINE_ALREADY_SATISFIES`);
 * - critério de mudança autoral já cumprido na partida não tem lacuna (`AUTHORIAL_GAP_MISSING`);
 * - solução que não cumpre um critério (`SOLUTION_NOT_MEETING`);
 * - qualquer observação inconclusiva bloqueia (`QUALIFICATION_INCONCLUSIVE`).
 * Aprovação só vale sem nenhuma recusa; pedir mudanças pode ser gravado com recusas.
 */
export function qualifyEditorialReview(
  content: ActivityPublicationContent,
  observations: readonly EditorialCriterionObservation[],
): readonly ActivityPublicationIssue[] {
  const key = (variantId: string, criterionId: string) =>
    `${variantId.toLowerCase()}:${criterionId.toLowerCase()}`
  const expected = new Set(
    content.variants.flatMap((variant) =>
      content.criteria.map((criterion) => key(variant.id, criterion.id)),
    ),
  )
  const byKey = new Map<string, { item: EditorialCriterionObservation; index: number }>()
  for (const [index, item] of observations.entries())
    byKey.set(key(item.variantId, item.criterionId), { item, index })
  if (
    byKey.size !== observations.length ||
    byKey.size !== expected.size ||
    [...expected].some((k) => !byKey.has(k))
  )
    return Object.freeze([
      issue(
        'REVIEW_CRITERIA_MISMATCH',
        ['criteria'],
        'Observe cada critério em cada variante da prévia, sem repetir nem acrescentar.',
      ),
    ])
  const issues: ActivityPublicationIssue[] = []
  for (const variant of content.variants) {
    const rows = content.criteria.map((criterion) => {
      const found = byKey.get(key(variant.id, criterion.id))
      if (!found) throw new Error('Observação conferida ausente.')
      return { criterion, ...found }
    })
    if (rows.every((row) => row.item.baseline === 'met'))
      issues.push(
        issue(
          'BASELINE_ALREADY_SATISFIES',
          ['criteria'],
          variant.modality === 'interactive'
            ? `O desafio "${variant.title}" já começa com todos os critérios atendidos.`
            : `O projeto de partida de "${variant.title}" já cumpre todos os critérios.`,
        ),
      )
    for (const row of rows) {
      const path: Path = ['criteria', row.index]
      if (
        row.criterion.scope === 'artifact' &&
        row.criterion.requiresAuthorialChange &&
        row.item.baseline === 'met'
      )
        issues.push(
          issue(
            'AUTHORIAL_GAP_MISSING',
            path,
            'A mudança autoral já está pronta no projeto de partida.',
          ),
        )
      if (row.item.solution === 'not_met')
        issues.push(
          issue('SOLUTION_NOT_MEETING', path, 'A solução de referência não cumpre o critério.'),
        )
      if (row.item.baseline === 'inconclusive' || row.item.solution === 'inconclusive')
        issues.push(
          issue(
            'QUALIFICATION_INCONCLUSIVE',
            path,
            'Observação inconclusiva: confira de novo antes de aprovar.',
          ),
        )
    }
  }
  return Object.freeze(issues.slice(0, MAX_ISSUES))
}

export type ActivityMaterialBinding = Readonly<{
  materialId: string
  sha256: string
  audience: ActivityMaterialAudience
}>
/**
 * Todo material citado pelo conteúdo, com a audiência que o registro precisa ter. O servidor
 * confere cada um contra o registro confirmado (hash, audiência e licença) antes da prévia valer.
 */
export function activityMaterialBindings(
  content: ActivityPublicationContent,
): readonly ActivityMaterialBinding[] {
  const bindings = new Map<string, ActivityMaterialBinding>()
  const add = (
    ref: Readonly<{ materialId: string; sha256: string }> | null,
    audience: ActivityMaterialAudience,
  ) => {
    if (!ref) return
    const binding = { materialId: ref.materialId, sha256: ref.sha256, audience }
    bindings.set(`${audience}:${ref.materialId}:${ref.sha256}`, Object.freeze(binding))
  }
  add(content.homeGuide, 'guardian')
  add(content.professionalGuide, 'professional')
  for (const variant of content.variants) {
    add(variant.baseline, 'learner')
    add(variant.solution, 'reviewer')
    for (const step of variant.steps) {
      add(step.learnerDocument, 'learner')
      for (const asset of step.assets) add(asset, 'learner')
      if (step.workspace.kind === 'project' && step.workspace.start.kind === 'material')
        add(step.workspace.start.project, 'learner')
    }
  }
  return Object.freeze([...bindings.values()])
}
