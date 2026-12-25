import { z } from 'zod'
import { TrainingGameSchema, trainingGameOf } from '../activity-games/jogos-de-matematica'
import {
  type ActivityAlternatePath,
  ActivityAlternatePathSchema,
  type ActivityComparison,
  ActivityComparisonSchema,
  ActivityErrorKindSchema,
  type ActivityEstimateBand,
  ActivityEstimateBandSchema,
  type ActivityInvestigate,
  ActivityInvestigateSchema,
  type ActivityVariation,
  ActivityVariationSchema,
  LearnerActivityInteractionSchema,
  toLearnerActivityInteraction,
} from '../activity-interactions'
import { AgeBandSchema } from '../age-bands'
import { IdentityUuidSchema } from '../identity'
import {
  LearnerPedagogicalClassificationsSchema,
  toLearnerPedagogicalClassifications,
} from '../learning-difficulty'
import {
  ActivityModalitySchema,
  ActivityPublicationContentSchema,
  ActivityStepSchema,
  ActivityVariantSchema,
} from './content'
import { ActivityProjectRefSchema } from './materials'
import { ActivityLevelRangeSchema } from './record'
import { ActivityVariantStudioSchema } from './studio-config'

const variant = ActivityVariantSchema.unwrap().shape
const step = ActivityStepSchema.unwrap().shape
const workspaces = step.workspace.unwrap().options
/** Explicit allowlist: the editorial interaction contains a private solution. */
export const LearnerActivityWorkspaceSchema = z
  .discriminatedUnion('kind', [
    workspaces[0],
    workspaces[1],
    z.strictObject({
      kind: z.literal('interactive'),
      interaction: LearnerActivityInteractionSchema,
    }),
    workspaces[3],
  ])
  .readonly()

/** The student response is a separate allowlist, not an editorial document with fields hidden in CSS. */
export const LearnerActivityContentSchema = z
  .strictObject({
    title: z.string().trim().min(1).max(160),
    variantId: IdentityUuidSchema,
    variantTitle: variant.title,
    modality: ActivityModalitySchema.optional(),
    interactionPolicy: variant.interactionPolicy,
    assessmentSubject: z.literal('computacao').optional(),
    devices: variant.devices,
    format: variant.format,
    estimatedMinutes: variant.estimatedMinutes,
    /** Referência curricular histórica, mantida para clientes anteriores; não é dificuldade. */
    levels: ActivityLevelRangeSchema.nullable(),
    /** A faixa de referência do conteúdo; não descreve a faixa ou a capacidade da pessoa. */
    ageBand: AgeBandSchema.nullable().optional(),
    pedagogicalClassifications: LearnerPedagogicalClassificationsSchema.optional(),
    startingInstructions: z.string().trim().min(1).max(4_000),
    objectives: z
      .array(
        z
          .strictObject({
            id: IdentityUuidSchema,
            observableResult: z.string().trim().min(1).max(4_000),
          })
          .readonly(),
      )
      .min(1)
      .max(20)
      .readonly(),
    criteria: z
      .array(
        z
          .strictObject({ id: IdentityUuidSchema, statement: z.string().trim().min(1).max(4_000) })
          .readonly(),
      )
      .min(1)
      .max(40)
      .readonly(),
    baseline: ActivityProjectRefSchema.nullable(),
    /** O Estúdio da variante (paleta, extensões, montador); ausente = o Estúdio de sempre. */
    studio: ActivityVariantStudioSchema.optional(),
    steps: z
      .array(
        z
          .strictObject({
            id: step.id,
            title: step.title,
            learnerDocument: step.learnerDocument,
            workspace: LearnerActivityWorkspaceSchema,
            criterionIds: step.criterionIds,
            assets: step.assets,
          })
          .readonly(),
      )
      .min(1)
      .max(64)
      .readonly(),
  })
  .readonly()
export type LearnerActivityContent = z.infer<typeof LearnerActivityContentSchema>

/** Caller must first resolve publication, license, audience, variant and current learner policy. */
export function toLearnerActivityContent(
  input: unknown,
  variantId: string,
  options: Readonly<{ revealAssessmentHints?: boolean }> = {},
): LearnerActivityContent | null {
  const content = ActivityPublicationContentSchema.parse(input),
    selectedId = IdentityUuidSchema.parse(variantId)
  const selected = content.variants.find((item) => item.id === selectedId)
  if (!selected) return null
  const classifications = toLearnerPedagogicalClassifications(
    content.record?.pedagogicalClassifications,
    content.record?.ageBand ?? null,
  )
  return LearnerActivityContentSchema.parse({
    title: content.title,
    variantId: selected.id,
    variantTitle: selected.title,
    ...(selected.modality ? { modality: selected.modality } : {}),
    ...(selected.interactionPolicy ? { interactionPolicy: selected.interactionPolicy } : {}),
    ...(selected.interactionPolicy?.mode === 'assessment' &&
    content.record?.learningArea === 'computacao'
      ? { assessmentSubject: 'computacao' as const }
      : {}),
    devices: selected.devices,
    format: selected.format,
    estimatedMinutes: selected.estimatedMinutes,
    levels: content.record?.levels ?? null,
    ...(classifications.length > 0
      ? {
          ageBand: content.record?.ageBand ?? null,
          pedagogicalClassifications: classifications,
        }
      : {}),
    startingInstructions: content.startingInstructions,
    objectives: content.objectives.map(({ id, observableResult }) => ({ id, observableResult })),
    criteria: content.criteria.map(({ id, statement }) => ({ id, statement })),
    baseline: selected.baseline,
    ...(selected.studio ? { studio: selected.studio } : {}),
    steps: selected.steps.map(
      ({ id, title, learnerDocument, workspace, criterionIds, assets }) => ({
        id,
        title,
        learnerDocument,
        workspace:
          workspace.kind === 'interactive'
            ? {
                kind: 'interactive',
                interaction: {
                  ...toLearnerActivityInteraction(workspace.interaction),
                  ...(selected.interactionPolicy?.mode === 'assessment' &&
                  !options.revealAssessmentHints
                    ? { hints: [] }
                    : {}),
                },
              }
            : workspace,
        criterionIds,
        assets,
      }),
    ),
  })
}

/**
 * A correção de uma prova JÁ ENCERRADA: por passo de escolha, a alternativa certa, o caminho
 * ("como pensar") e a chave do assunto do passo. Só pode ser chamada para uma tentativa de
 * avaliação completa; antes disso o gabarito não sai do servidor.
 */
export const ActivityAssessmentReviewSchema = z
  .array(
    z
      .strictObject({
        stepId: IdentityUuidSchema,
        /** A alternativa certa (escolha); null na questão de número. */
        answerId: z
          .string()
          .regex(/^[a-z][a-z0-9_-]{0,59}$/)
          .nullable(),
        /** A resposta certa escrita (numérica, "55 cm"); ausente na escolha. */
        answerText: z.string().trim().min(1).max(160).optional(),
        explanation: z.string().trim().min(1).max(4_000),
        skillKey: z.string().trim().min(1).max(120).nullable(),
        assessmentWeight: z.union([z.literal(3), z.literal(4), z.literal(5)]).optional(),
        /** Educação financeira: a missão do Básico da faixa que treina esta questão. */
        trainingMission: z.number().int().min(1).max(48).optional(),
        /** Matemática: o nível e o jogo do mapa da faixa que treinam esta questão. */
        trainingGame: TrainingGameSchema.optional(),
        /** A questão explicada (justificativa): um jeito de resolver e a rubrica do adulto. */
        sampleResponse: z.string().trim().min(1).max(4_000).optional(),
        rubric: z.array(z.string().trim().min(1).max(1_600)).min(1).max(6).readonly().optional(),
        /** Arquiteto: o porquê de cada errada (para "Por que as outras não") e o tipo do engano. */
        feedbackByChoiceId: z
          .record(z.string().regex(/^[a-z][a-z0-9_-]{0,59}$/), z.string().trim().min(1).max(4_000))
          .readonly()
          .optional(),
        errorKindByChoiceId: z
          .record(z.string().regex(/^[a-z][a-z0-9_-]{0,59}$/), ActivityErrorKindSchema)
          .readonly()
          .optional(),
        /** Arquiteto: os erros típicos da questão de número, com o tipo do engano. */
        misreads: z
          .array(
            z
              .strictObject({
                value: z.number().finite(),
                feedback: z.string().trim().min(1).max(4_000),
                kind: ActivityErrorKindSchema.optional(),
              })
              .readonly(),
          )
          .max(6)
          .readonly()
          .optional(),
        alternatePath: ActivityAlternatePathSchema.optional(),
        variation: ActivityVariationSchema.optional(),
        comparison: ActivityComparisonSchema.optional(),
        /** Visionário: a faixa da estimativa em que a certa está (as faixas são da questão). */
        estimateBand: ActivityEstimateBandSchema.optional(),
        /** Visionário: o valor para mexer na correção. */
        investigate: ActivityInvestigateSchema.optional(),
        /** Realizador: "Onde isso aparece". */
        whereItAppears: z.string().trim().min(1).max(400).optional(),
      })
      .readonly(),
  )
  .max(64)
  .readonly()
export type ActivityAssessmentReview = z.infer<typeof ActivityAssessmentReviewSchema>

export function toActivityAssessmentReview(
  input: unknown,
  variantId: string,
): ActivityAssessmentReview {
  const content = ActivityPublicationContentSchema.parse(input),
    selectedId = IdentityUuidSchema.parse(variantId)
  const selected = content.variants.find((item) => item.id === selectedId)
  if (selected?.interactionPolicy?.mode !== 'assessment') return []
  return ActivityAssessmentReviewSchema.parse(
    selected.steps.flatMap<ActivityAssessmentReview[number]>((item) => {
      if (item.workspace.kind !== 'interactive') return []
      const interaction = item.workspace.interaction
      const skillKey = item.learning?.skillKey ?? null
      const trainingGame = trainingGameOf(item.learning?.problemFamilyKey)
      const treino = trainingGame ? { trainingGame } : {}
      const extras = (solution: {
        alternatePath?: ActivityAlternatePath
        variation?: ActivityVariation
        comparison?: ActivityComparison
        estimateBand?: ActivityEstimateBand
        investigate?: ActivityInvestigate
        whereItAppears?: string
      }) => ({
        ...(solution.alternatePath ? { alternatePath: solution.alternatePath } : {}),
        ...(solution.variation ? { variation: solution.variation } : {}),
        ...(solution.comparison ? { comparison: solution.comparison } : {}),
        ...(solution.estimateBand !== undefined ? { estimateBand: solution.estimateBand } : {}),
        ...(solution.investigate ? { investigate: solution.investigate } : {}),
        ...(solution.whereItAppears ? { whereItAppears: solution.whereItAppears } : {}),
      })
      if (interaction.kind === 'choice') {
        const family = item.learning?.problemFamilyKey ?? ''
        const financas =
          /^simulado-[a-z]+:educacao-financeira:[^:]+:peso-([345])(?::missao-(\d{1,2}))?$/.exec(
            family,
          )
        const weight = Number(financas?.[1])
        const mission = Number(financas?.[2])
        return [
          {
            stepId: item.id,
            ...(weight === 3 || weight === 4 || weight === 5 ? { assessmentWeight: weight } : {}),
            ...(mission >= 1 && mission <= 48 ? { trainingMission: mission } : {}),
            ...treino,
            answerId: interaction.solution.answerId,
            explanation: interaction.solution.explanation,
            skillKey,
            // O porquê de cada alternativa: vai com o tipo de engano (Matemática) e no simulado de
            // Computação, que não separa os enganos por tipo.
            ...(interaction.solution.errorKindByChoiceId ||
            /^simulado-[a-z]+:computacao:/.test(family)
              ? { feedbackByChoiceId: interaction.solution.feedbackByChoiceId }
              : {}),
            ...(interaction.solution.errorKindByChoiceId
              ? { errorKindByChoiceId: interaction.solution.errorKindByChoiceId }
              : {}),
            ...extras(interaction.solution),
          },
        ]
      }
      if (interaction.kind === 'numeric') {
        const value = interaction.solution.value.toLocaleString('pt-BR', {
          maximumFractionDigits: 6,
        })
        const unit = interaction.config.unit?.symbol
        return [
          {
            stepId: item.id,
            answerId: null,
            answerText: unit ? `${value} ${unit}` : value,
            explanation: interaction.solution.explanation,
            skillKey,
            ...treino,
            ...(interaction.solution.misreads.some((misread) => misread.kind)
              ? { misreads: interaction.solution.misreads }
              : {}),
            ...extras(interaction.solution),
          },
        ]
      }
      if (interaction.kind === 'justification')
        return [
          {
            stepId: item.id,
            answerId: null,
            explanation: interaction.solution.explanation,
            skillKey,
            ...treino,
            ...(interaction.solution.sampleResponse
              ? { sampleResponse: interaction.solution.sampleResponse }
              : {}),
            rubric: interaction.solution.rubric,
            ...extras(interaction.solution),
          },
        ]
      return []
    }),
  )
}
