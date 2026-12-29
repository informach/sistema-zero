import { z } from 'zod'
import { ActivityInteractionDefinitionSchema } from '../activity-interactions'
import { ContentRefSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'
import { TrailBadgeSchema } from '../trail-badge'
import { ActivityCriterionSchema, INTERACTIVE_CRITERION_RULE_REF } from './criteria'
import {
  ActivityInteractionPolicySchema,
  ActivityLearningSchema,
  ActivityStepLearningSchema,
} from './learning'
import {
  ActivityAssetRefSchema,
  ActivityDeviceSchema,
  ActivityFormatSchema,
  ActivityProjectRefSchema,
  ActivityToolSchema,
  HomeActivityGuideRefSchema,
  LearnerDocumentRefSchema,
  ProfessionalActivityGuideRefSchema,
} from './materials'
import { ActivityCurricularPracticeSchema, ActivityRecordSchema } from './record'
import { ActivityVariantStudioSchema } from './studio-config'
import { ActivityStudioObjectivesSchema } from './studio-objectives'

const title = z.string().trim().min(1).max(160)
/** Frases do Contar: poucas e curtas (a criança lê cada uma num cartão). */
export const ACTIVITY_REFLECTION_STATEMENTS_MAX = 6
export const ACTIVITY_REFLECTION_STATEMENT_MAX = 160
const description = z.string().trim().min(1).max(4_000)
const notes = z.array(description).max(40).readonly()
/** Ausente nas revisões anteriores: equivale a projeto sem mudar o JSON publicado. */
export const ActivityModalitySchema = z.enum(['project', 'interactive'])
export const ActivityObjectiveSchema = z
  .strictObject({
    id: IdentityUuidSchema,
    observableResult: description,
    criterionIds: z
      .array(IdentityUuidSchema)
      .min(1)
      .max(40)
      .refine((ids) => new Set(ids).size === ids.length)
      .readonly(),
  })
  .readonly()
const workspace = z
  .discriminatedUnion('kind', [
    z.strictObject({
      kind: z.literal('project'),
      tool: ActivityToolSchema,
      start: z
        .discriminatedUnion('kind', [
          z.strictObject({ kind: z.literal('material'), project: ActivityProjectRefSchema }),
          z.strictObject({ kind: z.literal('previous_step'), stepId: IdentityUuidSchema }),
        ])
        .readonly(),
      importFromSteps: z
        .array(IdentityUuidSchema)
        .max(12)
        .refine((ids) => new Set(ids).size === ids.length)
        .readonly(),
    }),
    z.strictObject({ kind: z.literal('playtest'), projectStepId: IdentityUuidSchema }),
    z.strictObject({
      kind: z.literal('interactive'),
      interaction: ActivityInteractionDefinitionSchema,
    }),
    z.strictObject({
      kind: z.literal('reflection'),
      /**
       * Frases de autoria que a criança pode escolher no Contar ("Escolha o que vale para você"),
       * além das próprias palavras. Ausente = só o texto livre.
       */
      statements: z
        .array(z.string().trim().min(1).max(ACTIVITY_REFLECTION_STATEMENT_MAX))
        .min(1)
        .max(ACTIVITY_REFLECTION_STATEMENTS_MAX)
        .refine((items) => new Set(items).size === items.length)
        .readonly()
        .optional(),
    }),
  ])
  .readonly()
export const ActivityStepSchema = z
  .strictObject({
    id: IdentityUuidSchema,
    title,
    learnerDocument: LearnerDocumentRefSchema.nullable(),
    workspace,
    learning: ActivityStepLearningSchema.optional(),
    criterionIds: z
      .array(IdentityUuidSchema)
      .max(40)
      .refine((ids) => new Set(ids).size === ids.length)
      .readonly(),
    assets: z.array(ActivityAssetRefSchema).max(100).readonly(),
  })
  .readonly()
export type ActivityStep = z.infer<typeof ActivityStepSchema>

export const ActivityVariantSchema = z
  .strictObject({
    id: IdentityUuidSchema,
    title,
    modality: ActivityModalitySchema.optional(),
    interactionPolicy: ActivityInteractionPolicySchema.optional(),
    audience: z.enum(['home', 'professional']),
    devices: z
      .array(ActivityDeviceSchema)
      .min(1)
      .max(3)
      .refine((values) => new Set(values).size === values.length)
      .readonly(),
    format: ActivityFormatSchema,
    authorialContribution: description,
    requiredChanges: z.array(description).max(30).readonly(),
    baseline: ActivityProjectRefSchema.nullable(),
    solution: ActivityProjectRefSchema.nullable(),
    estimatedMinutes: z.number().int().min(1).max(240),
    prerequisites: notes,
    supports: notes,
    alternatives: z.array(description).min(1).max(20).readonly(),
    steps: z.array(ActivityStepSchema).min(1).max(64).readonly(),
    /** Objetivos do Estúdio conferidos pelos critérios `native_check` (P1-11 F3). */
    studioObjectives: ActivityStudioObjectivesSchema.optional(),
    /** O Estúdio da variante: paleta, extensões e montador (Jogo de Treino). */
    studio: ActivityVariantStudioSchema.optional(),
  })
  .superRefine((variant, ctx) => {
    const issue = (path: (string | number)[], message: string) =>
      ctx.addIssue({ code: 'custom', path, message })
    if (variant.modality === 'interactive') {
      if (variant.format !== 'solve')
        issue(['format'], 'O desafio interativo usa o formato Resolver.')
      if (variant.baseline !== null || variant.solution !== null)
        issue(['baseline'], 'O desafio interativo não usa projeto base nem solução de projeto.')
      if (variant.studio || variant.studioObjectives)
        issue(
          ['studio'],
          'O desafio interativo não usa a configuração nem os objetivos do Estúdio.',
        )
      if (variant.requiredChanges.length)
        issue(
          ['requiredChanges'],
          'O desafio interativo usa critérios de resposta, não mudanças no projeto.',
        )
      if (!variant.steps.some((step) => step.workspace.kind === 'interactive'))
        issue(['steps'], 'Inclua ao menos um desafio interativo.')
      const ids = new Set<string>()
      for (const [index, step] of variant.steps.entries()) {
        if (ids.has(step.id)) issue(['steps', index, 'id'], 'Etapa repetida.')
        ids.add(step.id)
        if (step.workspace.kind !== 'interactive' && step.workspace.kind !== 'reflection')
          issue(
            ['steps', index, 'workspace'],
            'Esta modalidade aceita desafios interativos e reflexão.',
          )
      }
      return
    }
    if (variant.interactionPolicy)
      issue(['interactionPolicy'], 'A política de respostas exige modalidade interativa.')
    if (variant.format === 'solve')
      issue(['format'], 'O formato Resolver exige modalidade interativa.')
    if (!variant.requiredChanges.length)
      issue(['requiredChanges'], 'O projeto precisa declarar ao menos uma mudança autoral.')
    if (variant.steps.length < 2)
      issue(['steps'], 'A atividade de projeto precisa de construção e experimentação.')
    for (const [index, step] of variant.steps.entries()) {
      if (!step.learnerDocument)
        issue(
          ['steps', index, 'learnerDocument'],
          'Cada etapa de projeto precisa do documento da criança.',
        )
      if (step.workspace.kind === 'interactive')
        issue(['steps', index, 'workspace'], 'O desafio interativo exige modalidade interativa.')
    }
    const baseline = variant.baseline,
      solution = variant.solution
    if (!baseline || !solution) {
      if (!baseline) issue(['baseline'], 'O projeto precisa de um ponto de partida.')
      if (!solution) issue(['solution'], 'O projeto precisa de uma solução de referência.')
      return
    }
    if (variant.studio && baseline.tool !== 'studio')
      ctx.addIssue({
        code: 'custom',
        path: ['studio'],
        message: 'A configuração do Estúdio só vale para um projeto base do Estúdio.',
      })
    if (baseline.tool !== solution.tool)
      ctx.addIssue({
        code: 'custom',
        path: ['solution'],
        message: 'A solução precisa pertencer à ferramenta do projeto base.',
      })
    if (baseline.sha256 === solution.sha256 || baseline.materialId === solution.materialId)
      ctx.addIssue({
        code: 'custom',
        path: ['baseline'],
        message: 'O projeto base não pode ser a solução pronta.',
      })
    const previous = new Map<string, ActivityStep>()
    let mainProjectStarted = false
    let latestMainProjectId: string | null = null,
      lastMainEdit = -1,
      lastMainPlaytest = -1
    let authored = false,
      playtested = false
    for (const [index, step] of variant.steps.entries()) {
      const location = ['steps', index, 'workspace']
      if (previous.has(step.id))
        ctx.addIssue({ code: 'custom', path: ['steps', index, 'id'], message: 'Etapa repetida.' })
      const field = step.workspace
      if (field.kind === 'project') {
        authored = true
        if (field.tool === baseline.tool) {
          latestMainProjectId = step.id
          lastMainEdit = index
        }
        if (!mainProjectStarted && field.tool === baseline.tool) {
          mainProjectStarted = true
          if (
            field.start.kind !== 'material' ||
            field.start.project.materialId !== baseline.materialId ||
            field.start.project.sha256 !== baseline.sha256
          )
            ctx.addIssue({
              code: 'custom',
              path: location,
              message: 'O projeto principal precisa começar pelo baseline declarado.',
            })
        }
        if (
          field.start.kind === 'material' &&
          (field.start.project.materialId === solution.materialId ||
            field.start.project.sha256 === solution.sha256)
        )
          ctx.addIssue({
            code: 'custom',
            path: location,
            message: 'A solução não pode ser entregue como ponto de partida.',
          })
        if (field.start.kind === 'material' && field.start.project.tool !== field.tool)
          ctx.addIssue({
            code: 'custom',
            path: location,
            message: 'Projeto inicial de outra ferramenta.',
          })
        if (field.start.kind === 'previous_step') {
          const source = previous.get(field.start.stepId)?.workspace
          if (source?.kind !== 'project' || source.tool !== field.tool)
            ctx.addIssue({
              code: 'custom',
              path: location,
              message: 'A continuação exige um projeto anterior da mesma ferramenta.',
            })
        }
        for (const sourceId of field.importFromSteps)
          if (previous.get(sourceId)?.workspace.kind !== 'project')
            ctx.addIssue({
              code: 'custom',
              path: location,
              message: 'A importação exige um projeto de uma etapa anterior.',
            })
      }
      if (field.kind === 'playtest') {
        const target = previous.get(field.projectStepId)?.workspace
        if (target?.kind !== 'project')
          ctx.addIssue({
            code: 'custom',
            path: location,
            message: 'A partida exige o projeto de uma etapa anterior.',
          })
        else if (target.tool === baseline.tool) {
          playtested = true
          lastMainPlaytest = index
          if (field.projectStepId !== latestMainProjectId)
            ctx.addIssue({
              code: 'custom',
              path: location,
              message: 'A experimentação precisa usar a etapa mais recente do projeto principal.',
            })
        }
      }
      previous.set(step.id, step)
    }
    if (!authored || !playtested || !mainProjectStarted || lastMainPlaytest < lastMainEdit)
      ctx.addIssue({
        code: 'custom',
        path: ['steps'],
        message: 'A atividade precisa de construção e de experimentação do projeto.',
      })
  })
  .readonly()
export type ActivityVariant = z.infer<typeof ActivityVariantSchema>

/**
 * Complete editorial content. This schema is not a publication or a proof of pedagogical quality.
 * The library owns the activity (and its curricular policy); the content does not name it.
 */
export const ActivityPublicationContentSchema = z
  .strictObject({
    title,
    description,
    objectives: z.array(ActivityObjectiveSchema).min(1).max(20).readonly(),
    criteria: z.array(ActivityCriterionSchema).min(1).max(40).readonly(),
    skillsPracticed: z
      .array(ContentRefSchema)
      .min(1)
      .max(20)
      .refine((ids) => new Set(ids).size === ids.length)
      .readonly(),
    curricularReferences: z
      .array(
        z
          .strictObject({
            framework: ContentRefSchema,
            code: ContentRefSchema,
            sourceDocument: ContentRefSchema,
            /** Ao jogar ou ao construir; ausente nas revisões anteriores à ficha. */
            practice: ActivityCurricularPracticeSchema.optional(),
          })
          .readonly(),
      )
      .max(40)
      .readonly(),
    startingInstructions: description,
    playtestProcedure: z.array(description).max(30).readonly(),
    homeGuide: HomeActivityGuideRefSchema.nullable(),
    professionalGuide: ProfessionalActivityGuideRefSchema.nullable(),
    /** Guias inline dos desafios; ausência preserva a revisão legada e seu hash. */
    homeGuidance: notes.optional(),
    professionalGuidance: notes.optional(),
    variants: z.array(ActivityVariantSchema).min(1).max(24).readonly(),
    /** Ficha: nível, idade sugerida e áreas. Opcional (revisões anteriores não têm). */
    record: ActivityRecordSchema.optional(),
    trailBadge: TrailBadgeSchema,
    learning: ActivityLearningSchema.optional(),
  })
  .superRefine((content, ctx) => {
    const authorialCriteria = content.criteria.filter(
      (criterion) => criterion.scope === 'artifact' && criterion.requiresAuthorialChange,
    )
    const projectVariants = content.variants.filter((variant) => variant.modality !== 'interactive')
    if (projectVariants.length && !content.playtestProcedure.length)
      ctx.addIssue({
        code: 'custom',
        path: ['playtestProcedure'],
        message: 'Descreva como experimentar o projeto.',
      })
    if (projectVariants.length && !authorialCriteria.length)
      ctx.addIssue({
        code: 'custom',
        path: ['criteria'],
        message: 'É necessário ao menos um critério de mudança autoral no projeto.',
      })
    for (const [index, variant] of content.variants.entries()) {
      if (variant.modality === 'interactive') {
        for (const [stepIndex, step] of variant.steps.entries()) {
          const linkedCriteria = step.criterionIds.map((id) =>
            content.criteria.find((item) => item.id === id),
          )
          if (
            step.workspace.kind === 'interactive' &&
            (linkedCriteria.length !== 1 || linkedCriteria[0]?.verification !== 'interactive_check')
          )
            ctx.addIssue({
              code: 'custom',
              path: ['variants', index, 'steps', stepIndex, 'criterionIds'],
              message: 'Cada desafio precisa de um critério de resposta interativa.',
            })
          if (
            step.workspace.kind !== 'interactive' &&
            linkedCriteria.some((item) => item?.verification === 'interactive_check')
          )
            ctx.addIssue({
              code: 'custom',
              path: ['variants', index, 'steps', stepIndex, 'criterionIds'],
              message: 'O critério de resposta precisa estar ligado a um desafio interativo.',
            })
          if (
            linkedCriteria.some(
              (item) => item?.verification === 'native_check' || item?.requiresAuthorialChange,
            )
          )
            ctx.addIssue({
              code: 'custom',
              path: ['variants', index, 'steps', stepIndex, 'criterionIds'],
              message:
                'O desafio usa critérios de resposta ou reflexão, sem conferência de projeto.',
            })
        }
        continue
      }
      const linked = new Set(
        variant.steps
          .filter(
            (step) =>
              step.workspace.kind === 'project' && step.workspace.tool === variant.baseline?.tool,
          )
          .flatMap((step) => step.criterionIds),
      )
      if (authorialCriteria.some((criterion) => !linked.has(criterion.id)))
        ctx.addIssue({
          code: 'custom',
          path: ['variants', index, 'steps'],
          message: 'A mudança autoral precisa estar ligada à construção do projeto principal.',
        })
    }
    for (const [index, criterion] of content.criteria.entries()) {
      if (
        criterion.verification === 'interactive_check' &&
        (criterion.ruleRef !== INTERACTIVE_CRITERION_RULE_REF ||
          criterion.scope !== 'creator_action' ||
          criterion.requiresAuthorialChange)
      )
        ctx.addIssue({
          code: 'custom',
          path: ['criteria', index],
          message:
            'O critério interativo usa a conferência de resposta publicada, sem mudança autoral.',
        })
      if (criterion.verification === 'interactive_check' && projectVariants.length)
        ctx.addIssue({
          code: 'custom',
          path: ['criteria', index],
          message: 'Não misture critérios interativos com variantes de projeto.',
        })
    }
    if (
      content.variants.some((variant) => variant.audience === 'home') &&
      !content.homeGuide &&
      (projectVariants.some((variant) => variant.audience === 'home') ||
        !content.homeGuidance?.length)
    )
      ctx.addIssue({
        code: 'custom',
        path: ['homeGuide'],
        message: 'A oferta doméstica precisa de guia para a família.',
      })
    if (
      content.variants.some((variant) => variant.audience === 'professional') &&
      !content.professionalGuide &&
      (projectVariants.some((variant) => variant.audience === 'professional') ||
        !content.professionalGuidance?.length)
    )
      ctx.addIssue({
        code: 'custom',
        path: ['professionalGuide'],
        message: 'A oferta profissional precisa de guia profissional.',
      })
    const solutionIds = new Set(
        content.variants.flatMap((variant) =>
          variant.solution ? [variant.solution.materialId] : [],
        ),
      ),
      solutionHashes = new Set(
        content.variants.flatMap((variant) => (variant.solution ? [variant.solution.sha256] : [])),
      )
    for (const [variantIndex, variant] of content.variants.entries()) {
      const learnerMaterials = [
        variant.baseline,
        ...variant.steps.flatMap((step) => [
          step.learnerDocument,
          ...step.assets,
          ...(step.workspace.kind === 'project' && step.workspace.start.kind === 'material'
            ? [step.workspace.start.project]
            : []),
        ]),
      ]
      if (
        learnerMaterials.some(
          (material) =>
            material !== null &&
            (solutionIds.has(material.materialId) || solutionHashes.has(material.sha256)),
        )
      )
        ctx.addIssue({
          code: 'custom',
          path: ['variants', variantIndex],
          message:
            'O material da criança não pode entregar a solução de nenhuma variante da revisão.',
        })
    }
    const materialBindings = new Map<string, string>()
    const materials = [
      content.homeGuide,
      content.professionalGuide,
      ...content.variants.flatMap((variant) => [
        variant.baseline,
        variant.solution,
        ...variant.steps.flatMap((step) => [
          step.learnerDocument,
          ...step.assets,
          ...(step.workspace.kind === 'project' && step.workspace.start.kind === 'material'
            ? [step.workspace.start.project]
            : []),
        ]),
      ]),
    ]
    for (const material of materials) {
      if (!material) continue
      const signature = JSON.stringify(material),
        prior = materialBindings.get(material.materialId)
      if (prior !== undefined && prior !== signature)
        ctx.addIssue({
          code: 'custom',
          message: 'Um material não pode mudar de conteúdo ou finalidade dentro da revisão.',
        })
      materialBindings.set(material.materialId, signature)
    }
    const criteria = new Set(content.criteria.map((criterion) => criterion.id))
    if (
      criteria.size !== content.criteria.length ||
      new Set(content.objectives.map((objective) => objective.id)).size !==
        content.objectives.length ||
      new Set(content.variants.map((variant) => variant.id)).size !== content.variants.length
    )
      ctx.addIssue({ code: 'custom', message: 'Identificações editoriais repetidas.' })
    const referenced = new Set<string>()
    for (const [index, objective] of content.objectives.entries())
      for (const criterionId of objective.criterionIds) {
        if (!criteria.has(criterionId))
          ctx.addIssue({
            code: 'custom',
            path: ['objectives', index, 'criterionIds'],
            message: 'Critério inexistente.',
          })
        referenced.add(criterionId)
      }
    if ([...criteria].some((id) => !referenced.has(id)))
      ctx.addIssue({
        code: 'custom',
        path: ['criteria'],
        message: 'Todo critério precisa corresponder a um objetivo observável.',
      })
    for (const [variantIndex, variant] of content.variants.entries()) {
      const covered = new Set<string>()
      for (const [stepIndex, step] of variant.steps.entries())
        for (const criterionId of step.criterionIds) {
          if (!criteria.has(criterionId))
            ctx.addIssue({
              code: 'custom',
              path: ['variants', variantIndex, 'steps', stepIndex, 'criterionIds'],
              message: 'Critério inexistente.',
            })
          covered.add(criterionId)
        }
      if ([...criteria].some((id) => !covered.has(id)))
        ctx.addIssue({
          code: 'custom',
          path: ['variants', variantIndex, 'steps'],
          message: 'A variante precisa trabalhar todos os critérios definidos.',
        })
    }
  })
  .readonly()
export type ActivityPublicationContent = z.infer<typeof ActivityPublicationContentSchema>
