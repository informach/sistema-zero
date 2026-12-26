import { z } from 'zod'
import {
  ACTIVITY_INTERACTION_REQUEST_MAX_BYTES,
  ActivityInteractionMarksSchema,
  ActivityInteractionReviewSchema,
  ActivityInteractionStateSchema,
  ActivityInteractionSupportSchema,
} from '../activity-interactions'
import {
  ActivityAssessmentReviewSchema,
  type ActivityPublicationContent,
  ActivityToolSchema,
  LearnerActivityContentSchema,
} from '../activity-library'
import { ContentRefSchema, InstantSchema, Sha256Schema, VersionSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'
import {
  ActivityOriginSchema,
  JourneyExecutionSchema,
  LearningContextSchema,
} from '../learning-context'
import { ACTIVITY_CATALOGUE_PAGE_LIMIT, ActivityCatalogueQuerySchema } from './catalogue-page'

/**
 * P1-11: tentativa de atividade de biblioteca e execução contextual da Jornada.
 *
 * A tentativa fixa revisão, variante e origem no início; nunca muda de variante (trocar cria
 * sucessora). A conclusão é decidida no servidor pela política derivada da variante publicada:
 * o navegador envia o trabalho e as declarações da criança, nunca um resultado aprovado.
 * Os comandos não recebem recompensas: os efeitos da conclusão pertencem ao serviço autorizado.
 */
export const ACTIVITY_ATTEMPT_POLICY_VERSION = 'sz-activity-attempt-v1'
export const INTERACTIVE_ACTIVITY_ATTEMPT_POLICY_VERSION = 'sz-activity-attempt-v2'
export const FLEXIBLE_ACTIVITY_ATTEMPT_POLICY_VERSION = 'sz-activity-attempt-v3'

// Janela de retomada da página inicial. O mapa completo usa o progresso por biblioteca.
export const RECENT_ACTIVITY_ATTEMPTS_LIMIT = 50

export const ACTIVITY_ATTEMPT_STATES = [
  'created',
  'in_progress',
  'paused',
  'ready_for_review',
  'completed',
  'closed_pending_validation',
  'abandoned',
  'blocked_by_policy',
] as const
export const ActivityAttemptStateSchema = z.enum(ACTIVITY_ATTEMPT_STATES)
export type ActivityAttemptState = z.infer<typeof ActivityAttemptStateSchema>
/** Estados em que a criança ainda trabalha (retomar, salvar, conferir, declarar). */
export const OPEN_ATTEMPT_STATES = ['created', 'in_progress', 'paused', 'ready_for_review'] as const
export const isOpenAttemptState = (state: ActivityAttemptState) =>
  (OPEN_ATTEMPT_STATES as readonly string[]).includes(state)

export const ActivityStageSchema = z.enum(['explore', 'create', 'test', 'play', 'close'])
export type ActivityStage = z.infer<typeof ActivityStageSchema>
export const CompletionModeSchema = z.enum(['independent', 'with_support'])
export type CompletionMode = z.infer<typeof CompletionModeSchema>

export const ActivityAttemptSchema = z
  .strictObject({
    id: IdentityUuidSchema,
    profileId: IdentityUuidSchema,
    activityId: IdentityUuidSchema,
    libraryId: IdentityUuidSchema,
    revisionId: IdentityUuidSchema,
    variantId: IdentityUuidSchema,
    origin: ActivityOriginSchema,
    state: ActivityAttemptStateSchema,
    version: VersionSchema,
    startedAt: InstantSchema,
    completedAt: InstantSchema.nullable(),
    completionMode: CompletionModeSchema.nullable(),
    predecessorAttemptId: IdentityUuidSchema.nullable(),
    sharedSessionId: IdentityUuidSchema.nullable(),
    continuationEndsAt: InstantSchema.nullable(),
    exportEndsAt: InstantSchema.nullable(),
  })
  .superRefine((attempt, ctx) => {
    const completed = attempt.state === 'completed'
    if (completed !== (attempt.completedAt !== null))
      ctx.addIssue({
        code: 'custom',
        path: ['completedAt'],
        message: 'Só a tentativa concluída tem data de conclusão.',
      })
    if (completed !== (attempt.completionMode !== null))
      ctx.addIssue({
        code: 'custom',
        path: ['completionMode'],
        message: 'O modo de conclusão é atributo da tentativa concluída.',
      })
  })
  .readonly()
export type ActivityAttempt = z.infer<typeof ActivityAttemptSchema>

// ── Comandos (o navegador só indica; o servidor resolve licença, origem e destinatário) ──────

const operationId = IdentityUuidSchema
export const StartActivityAttemptCommandSchema = z
  .strictObject({
    operationId,
    revisionId: IdentityUuidSchema,
    variantId: IdentityUuidSchema,
    origin: z.discriminatedUnion('kind', [
      z.strictObject({ kind: z.literal('family_library'), libraryLicenseId: IdentityUuidSchema }),
      z.strictObject({ kind: z.literal('assignment'), recipientId: IdentityUuidSchema }),
      z.strictObject({
        kind: z.literal('workshop_enrollment'),
        enrollmentId: IdentityUuidSchema,
        contentItemId: IdentityUuidSchema,
      }),
    ]),
  })
  .readonly()
export type StartActivityAttemptCommand = z.infer<typeof StartActivityAttemptCommandSchema>

export const AttemptVersionCommandSchema = z
  .strictObject({ operationId, expectedVersion: VersionSchema })
  .readonly()
export type AttemptVersionCommand = z.infer<typeof AttemptVersionCommandSchema>

/** Recomeçar cria outra tentativa; a anterior fica preservada como abandonada. */
export const RestartAttemptCommandSchema = z
  .strictObject({
    operationId,
    expectedVersion: VersionSchema,
    reason: z.enum(['learner_restart', 'start_over_after_close']),
  })
  .readonly()
export type RestartAttemptCommand = z.infer<typeof RestartAttemptCommandSchema>

/** Trocar de variante cria sucessora com ponto de partida novo; nenhuma evidência é copiada. */
export const VariantSuccessorCommandSchema = z
  .strictObject({ operationId, expectedVersion: VersionSchema, variantId: IdentityUuidSchema })
  .readonly()
export type VariantSuccessorCommand = z.infer<typeof VariantSuccessorCommandSchema>

/** Teto de um projeto salvo pelo player (o BFF guarda os bytes; o Members guarda o hash). */
/**
 * Teto de um projeto salvo pelo player. Fica abaixo do limite de corpo das rotas do Estúdio no
 * Members (`MAX_STUDIO_BODY_BYTES`, 2 MiB), porque a conferência leva o projeto inteiro.
 */
export const ATTEMPT_PROJECT_MAX_BYTES = 2_000_000

/**
 * Confirmação de uma revisão salva. O BFF grava os bytes no bucket privado, pela chave que o
 * Members deriva (`attemptProjectKey`), e informa o hash e o tamanho medidos por ele.
 */
export const CommitAttemptProjectCommandSchema = z
  .strictObject({
    operationId,
    expectedRevision: z.number().int().min(0).max(100_000),
    sha256: Sha256Schema,
    bytes: z.number().int().min(2).max(ATTEMPT_PROJECT_MAX_BYTES),
  })
  .readonly()
export type CommitAttemptProjectCommand = z.infer<typeof CommitAttemptProjectCommandSchema>

/** Chave do projeto salvo: pelo conteúdo, nunca escolhida pelo navegador. */
export const attemptProjectKey = (ownerId: string, stepId: string, sha256: string) =>
  `activity-attempts/${ownerId}/${stepId}/${sha256}.json`

/**
 * Conferência: o projeto vai junto (o mesmo objeto salvo) e o Members confere que
 * `JSON.stringify(project)` tem o hash da revisão salva mais recente antes de rodar o avaliador
 * real. Objeto, não texto escapado: o corpo fica do tamanho do projeto.
 */
export const VerifyAttemptCommandSchema = z
  .strictObject({
    operationId,
    stepId: IdentityUuidSchema,
    revision: z.number().int().min(1).max(100_000),
    project: z.unknown().refine((value) => value !== undefined, 'Projeto ausente.'),
  })
  .readonly()
export type VerifyAttemptCommand = z.infer<typeof VerifyAttemptCommandSchema>

export const PARTICIPATION_STATEMENT_MAX = 2_000
/**
 * Declaração da criança numa etapa. `projectRevision` liga jogar e observar à revisão que ela
 * tinha na tela; o servidor só aceita a mais recente. "Tive ajuda" nunca reduz o mérito.
 */
export const RecordParticipationCommandSchema = z
  .strictObject({
    operationId,
    stepId: IdentityUuidSchema,
    criterionId: IdentityUuidSchema.nullable(),
    projectRevision: z.number().int().min(1).max(100_000).nullable(),
    statement: z.string().trim().max(PARTICIPATION_STATEMENT_MAX),
    withSupport: z.boolean(),
  })
  .readonly()
export type RecordParticipationCommand = z.infer<typeof RecordParticipationCommandSchema>

/** Save retains partial work; submit asks the server to evaluate the pinned definition. */
export const RecordActivityInteractionCommandSchema = z
  .strictObject({
    operationId,
    expectedVersion: VersionSchema,
    stepId: IdentityUuidSchema,
    action: z.enum(['save', 'submit']),
    state: ActivityInteractionStateSchema,
    withSupport: z.boolean(),
    support: ActivityInteractionSupportSchema.optional(),
  })
  .refine(
    (command) =>
      new TextEncoder().encode(JSON.stringify(command)).byteLength <=
      ACTIVITY_INTERACTION_REQUEST_MAX_BYTES,
    'A resposta ultrapassa o limite de tamanho permitido.',
  )
  .readonly()
export type RecordActivityInteractionCommand = z.infer<
  typeof RecordActivityInteractionCommandSchema
>

/** Quantas respostas cabem numa entrega (a prova mais longa tem 30 questões). */
export const ACTIVITY_SUBMISSION_ITEMS_MAX = 60
/**
 * A entrega da prova: várias respostas num pedido só, pela mesma rota do `interactions` e com UMA
 * operação e UMA versão. O servidor grava todas ou nenhuma. Uma a uma, 25 questões levavam 25
 * idas ao servidor (uns 15 segundos na tela) e quase metade do limite de 60 por minuto.
 */
export const SubmitActivityInteractionsCommandSchema = z
  .strictObject({
    operationId,
    expectedVersion: VersionSchema,
    action: z.literal('submit'),
    items: z
      .array(
        z.strictObject({
          stepId: IdentityUuidSchema,
          state: ActivityInteractionStateSchema,
          withSupport: z.boolean(),
          support: ActivityInteractionSupportSchema.optional(),
        }),
      )
      .min(1)
      .max(ACTIVITY_SUBMISSION_ITEMS_MAX),
  })
  .refine(
    (command) => new Set(command.items.map((item) => item.stepId)).size === command.items.length,
    'Cada questão entra uma vez só na entrega.',
  )
  .refine(
    (command) =>
      new TextEncoder().encode(JSON.stringify(command)).byteLength <=
      ACTIVITY_INTERACTION_REQUEST_MAX_BYTES,
    'A entrega ultrapassa o limite de tamanho permitido.',
  )
  .readonly()
export type SubmitActivityInteractionsCommand = z.infer<
  typeof SubmitActivityInteractionsCommandSchema
>

export const ActivityInteractionViewSchema = z
  .strictObject({
    stepId: IdentityUuidSchema,
    state: ActivityInteractionStateSchema,
    support: ActivityInteractionSupportSchema.optional(),
    result: z.enum(['saved', 'passed', 'not_yet', 'recorded', 'pending']),
    submitted: z.boolean().optional(),
    review: ActivityInteractionReviewSchema.optional(),
    marks: ActivityInteractionMarksSchema.optional(),
    feedback: z.string().max(4_000),
    summary: z.string().max(4_000),
    withSupport: z.boolean(),
    recordedAt: InstantSchema,
  })
  .readonly()
export type ActivityInteractionView = z.infer<typeof ActivityInteractionViewSchema>

// ── Política de conclusão (derivada da variante publicada) ─────────────────────────────────

export const CompletionRequirementSchema = z
  .discriminatedUnion('kind', [
    /** A criança salvou uma revisão diferente do ponto de partida (contribuição autoral). */
    z.strictObject({ kind: z.literal('authored_revision'), stepId: IdentityUuidSchema }),
    /** A resposta mais recente da própria tentativa passou pelo avaliador da etapa. */
    z.strictObject({
      kind: z.literal('interactive_response'),
      stepId: IdentityUuidSchema,
      acceptance: z.enum(['correct', 'submitted', 'recorded']).optional(),
    }),
    /** Critério `native_check`: avaliador real sobre a revisão mais recente do projeto. */
    z.strictObject({
      kind: z.literal('system_check'),
      stepId: IdentityUuidSchema,
      projectStepId: IdentityUuidSchema,
      criterionId: IdentityUuidSchema,
      ruleRef: ContentRefSchema,
    }),
    /** Jogar a revisão mais recente do projeto, depois da última edição. */
    z.strictObject({
      kind: z.literal('playtest'),
      stepId: IdentityUuidSchema,
      projectStepId: IdentityUuidSchema,
    }),
    /** A criança declara (variante doméstica; decisão da direção de 03/12/2026). */
    z.strictObject({
      kind: z.literal('learner_declaration'),
      stepId: IdentityUuidSchema,
      stage: ActivityStageSchema,
      criterionId: IdentityUuidSchema.nullable(),
      projectStepId: IdentityUuidSchema.nullable(),
    }),
    /** Confirmação de quem tem o papel (variante profissional: oficina e F2). */
    z.strictObject({
      kind: z.literal('authorized_confirmation'),
      stepId: IdentityUuidSchema,
      criterionId: IdentityUuidSchema,
      roles: z
        .array(z.enum(['guardian', 'teacher', 'professional']))
        .min(1)
        .readonly(),
    }),
  ])
  .readonly()
export type CompletionRequirement = z.infer<typeof CompletionRequirementSchema>

export const AttemptPolicyStepSchema = z
  .strictObject({
    stepId: IdentityUuidSchema,
    stage: ActivityStageSchema,
    workspace: z.enum(['project', 'playtest', 'reflection', 'interactive']),
    tool: ActivityToolSchema.nullable(),
    /** Projeto que a etapa usa: o próprio (`project`) ou o jogado (`playtest`). */
    projectStepId: IdentityUuidSchema.nullable(),
    /** Começo do projeto: material fixado ou a revisão mais recente de uma etapa anterior. */
    start: z
      .discriminatedUnion('kind', [
        z.strictObject({
          kind: z.literal('material'),
          materialId: ContentRefSchema,
          sha256: Sha256Schema,
        }),
        z.strictObject({ kind: z.literal('previous_step'), stepId: IdentityUuidSchema }),
      ])
      .nullable(),
  })
  .readonly()
export type AttemptPolicyStep = z.infer<typeof AttemptPolicyStepSchema>

export const ActivityCompletionPolicySchema = z
  .strictObject({
    policyVersion: z.enum([
      ACTIVITY_ATTEMPT_POLICY_VERSION,
      INTERACTIVE_ACTIVITY_ATTEMPT_POLICY_VERSION,
      FLEXIBLE_ACTIVITY_ATTEMPT_POLICY_VERSION,
    ]),
    variantId: IdentityUuidSchema,
    audience: z.enum(['home', 'professional']),
    interactionMode: z.enum(['mastery', 'practice', 'assessment']).optional(),
    steps: z.array(AttemptPolicyStepSchema).min(1).max(64).readonly(),
    requirements: z.array(CompletionRequirementSchema).min(1).max(400).readonly(),
  })
  .superRefine((policy, ctx) => {
    if (
      policy.policyVersion === ACTIVITY_ATTEMPT_POLICY_VERSION &&
      (policy.steps.length < 2 ||
        policy.steps.some((step) => step.workspace === 'interactive') ||
        policy.requirements.some((requirement) => requirement.kind === 'interactive_response'))
    )
      ctx.addIssue({
        code: 'custom',
        path: ['policyVersion'],
        message: 'A política de projeto mantém suas etapas e requisitos originais.',
      })
    if (
      policy.policyVersion !== ACTIVITY_ATTEMPT_POLICY_VERSION &&
      (!policy.steps.some((step) => step.workspace === 'interactive') ||
        policy.steps.some((step) => step.workspace === 'project' || step.workspace === 'playtest'))
    )
      ctx.addIssue({
        code: 'custom',
        path: ['steps'],
        message: 'A política interativa usa desafios e reflexão.',
      })
    if (
      policy.policyVersion !== FLEXIBLE_ACTIVITY_ATTEMPT_POLICY_VERSION &&
      (policy.interactionMode !== undefined ||
        policy.requirements.some(
          (item) => item.kind === 'interactive_response' && item.acceptance !== undefined,
        ))
    )
      ctx.addIssue({
        code: 'custom',
        path: ['policyVersion'],
        message: 'Políticas anteriores conservam os requisitos de acerto.',
      })
    if (policy.policyVersion !== ACTIVITY_ATTEMPT_POLICY_VERSION) {
      const interactiveSteps = policy.steps.filter((step) => step.workspace === 'interactive')
      const responseRequirements = policy.requirements.filter(
        (item) => item.kind === 'interactive_response',
      )
      if (
        interactiveSteps.some(
          (step) => responseRequirements.filter((item) => item.stepId === step.stepId).length !== 1,
        ) ||
        responseRequirements.some(
          (item) => !interactiveSteps.some((step) => step.stepId === item.stepId),
        ) ||
        policy.requirements.some(
          (item) =>
            item.kind === 'authored_revision' ||
            item.kind === 'system_check' ||
            item.kind === 'playtest',
        )
      )
        ctx.addIssue({
          code: 'custom',
          path: ['requirements'],
          message: 'Cada desafio exige a sua resposta conferida, sem requisitos de projeto.',
        })
    }
  })
  .readonly()
export type ActivityCompletionPolicy = z.infer<typeof ActivityCompletionPolicySchema>

/**
 * Política da variante. Etapa `project` → construir (os `native_check` dela viram conferência);
 * `playtest` → jogar; `reflection` → fechar. Observação editorial: a criança declara na variante
 * doméstica; na profissional, só quem tem o papel confirma. Devolve `null` se a variante não
 * existe na revisão.
 */
export function deriveCompletionPolicy(
  content: ActivityPublicationContent,
  variantId: string,
): ActivityCompletionPolicy | null {
  const variant = content.variants.find((item) => item.id === variantId)
  if (!variant) return null
  const flexible =
    variant.modality === 'interactive' &&
    (variant.interactionPolicy !== undefined ||
      variant.steps.some(
        (step) =>
          step.workspace.kind === 'interactive' &&
          ['justification', 'lab', 'pieces'].includes(step.workspace.interaction.kind),
      ))
  const mode = variant.interactionPolicy?.mode ?? 'mastery'
  const criteria = new Map(content.criteria.map((criterion) => [criterion.id, criterion]))
  const steps: AttemptPolicyStep[] = []
  const requirements: CompletionRequirement[] = []
  for (const step of variant.steps) {
    const workspace = step.workspace
    const projectStepId =
      workspace.kind === 'project'
        ? step.id
        : workspace.kind === 'playtest'
          ? workspace.projectStepId
          : null
    steps.push({
      stepId: step.id,
      stage:
        workspace.kind === 'project'
          ? 'create'
          : workspace.kind === 'playtest'
            ? 'play'
            : workspace.kind === 'interactive'
              ? 'explore'
              : 'close',
      workspace: workspace.kind,
      tool: workspace.kind === 'project' ? workspace.tool : null,
      projectStepId,
      start:
        workspace.kind !== 'project'
          ? null
          : workspace.start.kind === 'material'
            ? {
                kind: 'material',
                materialId: workspace.start.project.materialId,
                sha256: workspace.start.project.sha256,
              }
            : { kind: 'previous_step', stepId: workspace.start.stepId },
    })
    if (workspace.kind === 'project')
      requirements.push({ kind: 'authored_revision', stepId: step.id })
    if (workspace.kind === 'interactive')
      requirements.push({
        kind: 'interactive_response',
        stepId: step.id,
        ...(flexible
          ? {
              acceptance:
                workspace.interaction.kind === 'justification' ||
                (workspace.interaction.kind === 'lab' && mode === 'mastery')
                  ? ('recorded' as const)
                  : mode === 'mastery'
                    ? ('correct' as const)
                    : ('submitted' as const),
            }
          : {}),
      })
    if (workspace.kind === 'playtest')
      requirements.push({
        kind: 'playtest',
        stepId: step.id,
        projectStepId: workspace.projectStepId,
      })
    if (workspace.kind === 'reflection')
      requirements.push({
        kind: 'learner_declaration',
        stepId: step.id,
        stage: 'close',
        criterionId: null,
        projectStepId: null,
      })
    for (const criterionId of step.criterionIds) {
      const criterion = criteria.get(criterionId)
      if (!criterion) continue
      if (criterion.verification === 'interactive_check') {
        if (workspace.kind !== 'interactive') return null
        continue
      }
      if (criterion.verification === 'native_check' && !projectStepId) return null
      if (criterion.verification === 'native_check' && projectStepId)
        requirements.push({
          kind: 'system_check',
          stepId: step.id,
          projectStepId,
          criterionId,
          ruleRef: criterion.ruleRef,
        })
      else if (variant.audience === 'home')
        requirements.push({
          kind: 'learner_declaration',
          stepId: step.id,
          stage:
            workspace.kind === 'project'
              ? 'create'
              : workspace.kind === 'playtest'
                ? 'play'
                : 'close',
          criterionId,
          projectStepId,
        })
      else
        requirements.push({
          kind: 'authorized_confirmation',
          stepId: step.id,
          criterionId,
          roles: ['professional'],
        })
    }
  }
  return ActivityCompletionPolicySchema.parse({
    policyVersion: flexible
      ? FLEXIBLE_ACTIVITY_ATTEMPT_POLICY_VERSION
      : variant.modality === 'interactive'
        ? INTERACTIVE_ACTIVITY_ATTEMPT_POLICY_VERSION
        : ACTIVITY_ATTEMPT_POLICY_VERSION,
    variantId: variant.id,
    audience: variant.audience,
    ...(flexible ? { interactionMode: mode } : {}),
    steps,
    requirements,
  })
}

// ── Decisão de conclusão (pura) ─────────────────────────────────────────────────────────────

export type AttemptProjectFact = Readonly<{
  stepId: string
  revision: number
  sha256: string
  /** Perfil que salvou a revisão (na dupla, quem estava na vez). */
  writerProfileId: string
}>
export type AttemptCheckFact = Readonly<{
  stepId: string
  criterionId: string
  revision: number
  result: 'passed' | 'not_yet' | 'technical_unavailable'
}>
export type AttemptDeclarationFact = Readonly<{
  stepId: string
  criterionId: string | null
  projectRevision: number | null
  withSupport: boolean
}>
export type AttemptConfirmationFact = Readonly<{
  stepId: string
  criterionId: string
  role: 'guardian' | 'teacher' | 'professional'
  result: 'confirmed' | 'not_yet'
}>
export type AttemptInteractionFact = Readonly<{
  stepId: string
  result: 'saved' | 'passed' | 'not_yet' | 'recorded' | 'pending'
  submitted?: boolean
  /** A evidência da entrega distingue pular a explicação de não a ter registrado ainda. */
  blankJustification?: boolean
  withSupport: boolean
}>
export type AttemptCompletionFacts = Readonly<{
  /** Perfil dono da tentativa: só a contribuição dele conta para ele (dupla). */
  profileId: string
  /** Hash do começo de cada etapa de projeto (material ou revisão herdada). */
  startSha256: Readonly<Record<string, string | null>>
  projects: readonly AttemptProjectFact[]
  checks: readonly AttemptCheckFact[]
  declarations: readonly AttemptDeclarationFact[]
  confirmations: readonly AttemptConfirmationFact[]
  /** Own latest response per step, read from authoritative evidence; absent in v1. */
  interactions?: readonly AttemptInteractionFact[]
  /** Há alguém com o papel exigido que ainda possa confirmar? (falso = encerrar sem concluir) */
  confirmerAvailable: boolean
}>
export type MissingRequirement = Readonly<{
  kind: CompletionRequirement['kind']
  stepId: string
  criterionId: string | null
}>
export type AttemptCompletionDecision =
  | Readonly<{ kind: 'complete'; mode: CompletionMode }>
  | Readonly<{ kind: 'incomplete'; missing: readonly MissingRequirement[] }>
  | Readonly<{ kind: 'pending_validation'; missing: readonly MissingRequirement[] }>

function latestRevision(projects: readonly AttemptProjectFact[], stepId: string) {
  let latest: AttemptProjectFact | null = null
  for (const project of projects)
    if (project.stepId === stepId && (!latest || project.revision > latest.revision))
      latest = project
  return latest
}

/**
 * Concluir exige cada requisito da política. Conferência e jogar só valem para a revisão mais
 * recente do projeto: editar depois de jogar pede jogar de novo, e check aprovado não substitui
 * jogar obrigatório. Falta só confirmação autorizada e ninguém pode confirmar → encerra sem
 * concluir (`pending_validation`), nunca aprova nem reprova por decurso de prazo.
 */
export function decideAttemptCompletion(
  policy: ActivityCompletionPolicy,
  facts: AttemptCompletionFacts,
): AttemptCompletionDecision {
  const missing: MissingRequirement[] = []
  let withSupport = false
  for (const requirement of policy.requirements) {
    const criterionId = 'criterionId' in requirement ? requirement.criterionId : null
    const miss = () =>
      missing.push({ kind: requirement.kind, stepId: requirement.stepId, criterionId })
    if (requirement.kind === 'interactive_response') {
      let latest: AttemptInteractionFact | undefined
      for (const response of facts.interactions ?? [])
        if (response.stepId === requirement.stepId) latest = response
      const accepted =
        latest &&
        (requirement.acceptance === 'submitted'
          ? latest.submitted === true && latest.result !== 'saved'
          : requirement.acceptance === 'recorded'
            ? latest.submitted === true &&
              (latest.result === 'recorded' ||
                (policy.interactionMode === 'assessment' &&
                  latest.blankJustification === true &&
                  latest.result === 'not_yet'))
            : latest.result === 'passed')
      if (!accepted) miss()
      else if (latest?.withSupport) withSupport = true
      continue
    }
    if (requirement.kind === 'authored_revision') {
      const start = facts.startSha256[requirement.stepId] ?? null
      const authored = facts.projects.some(
        (project) =>
          project.stepId === requirement.stepId &&
          project.writerProfileId === facts.profileId &&
          project.sha256 !== start,
      )
      if (!authored) miss()
      continue
    }
    if (requirement.kind === 'system_check') {
      const latest = latestRevision(facts.projects, requirement.projectStepId)
      const passed =
        latest !== null &&
        facts.checks.some(
          (check) =>
            check.stepId === requirement.projectStepId &&
            check.criterionId === requirement.criterionId &&
            check.revision === latest.revision &&
            check.result === 'passed',
        )
      if (!passed) miss()
      continue
    }
    if (requirement.kind === 'playtest' || requirement.kind === 'learner_declaration') {
      const projectStepId = requirement.projectStepId
      const latest = projectStepId ? latestRevision(facts.projects, projectStepId) : null
      const wanted = requirement.kind === 'playtest' ? null : requirement.criterionId
      const declaration = facts.declarations.find(
        (item) =>
          item.stepId === requirement.stepId &&
          item.criterionId === wanted &&
          (projectStepId === null || (latest !== null && item.projectRevision === latest.revision)),
      )
      if (!declaration) miss()
      else if (declaration.withSupport) withSupport = true
      continue
    }
    const confirmed = facts.confirmations.some(
      (item) =>
        item.stepId === requirement.stepId &&
        item.criterionId === requirement.criterionId &&
        requirement.roles.includes(item.role) &&
        item.result === 'confirmed',
    )
    if (!confirmed) miss()
  }
  if (!missing.length)
    return { kind: 'complete', mode: withSupport ? 'with_support' : 'independent' }
  if (missing.every((item) => item.kind === 'authorized_confirmation') && !facts.confirmerAvailable)
    return { kind: 'pending_validation', missing }
  return { kind: 'incomplete', missing }
}

// ── Visões ─────────────────────────────────────────────────────────────────────────────────

export const AttemptStepProgressSchema = z
  .strictObject({
    stepId: IdentityUuidSchema,
    stage: ActivityStageSchema,
    latestRevision: z.number().int().min(0),
    done: z.boolean(),
  })
  .readonly()

export const MissingRequirementSchema = z
  .strictObject({
    kind: z.enum([
      'authored_revision',
      'system_check',
      'playtest',
      'learner_declaration',
      'authorized_confirmation',
      'interactive_response',
    ]),
    stepId: IdentityUuidSchema,
    criterionId: IdentityUuidSchema.nullable(),
  })
  .readonly()

export const AttemptCheckViewSchema = z
  .strictObject({
    stepId: IdentityUuidSchema,
    criterionId: IdentityUuidSchema,
    revision: z.number().int().min(1),
    result: z.enum(['passed', 'not_yet', 'technical_unavailable']),
  })
  .readonly()

/** Tudo que o player da criança precisa; sem solução, guia nem regra de conferência. */
export const ActivityPlayerViewSchema = z
  .strictObject({
    attempt: ActivityAttemptSchema,
    activityTitle: z.string(),
    revisionNumber: z.number().int().min(1),
    /** Retirada que não bloqueia: segue na versão aberta, com aviso. */
    revisionWithdrawn: z.boolean(),
    content: LearnerActivityContentSchema,
    steps: z.array(AttemptStepProgressSchema).readonly(),
    checks: z.array(AttemptCheckViewSchema).readonly(),
    interactions: z.array(ActivityInteractionViewSchema).max(64).readonly().optional(),
    /** Só em prova (modo avaliação) já encerrada: a certa e o caminho de cada questão. */
    assessmentReview: ActivityAssessmentReviewSchema.optional(),
    missing: z.array(MissingRequirementSchema).readonly(),
    context: LearningContextSchema,
  })
  .readonly()
export type ActivityPlayerView = z.infer<typeof ActivityPlayerViewSchema>

export const ActivityAttemptCardSchema = z
  .strictObject({
    attemptId: IdentityUuidSchema,
    activityId: IdentityUuidSchema,
    libraryId: IdentityUuidSchema,
    activityTitle: z.string(),
    state: ActivityAttemptStateSchema,
    sharedSessionId: IdentityUuidSchema.nullable(),
    updatedAt: InstantSchema,
    /**
     * A forma que a pessoa fez. Só vem no histórico de uma atividade (`history=true`), que quem
     * pede já sabe ler: esta ficha é fechada, e um app antigo recusaria o campo novo.
     */
    variantId: IdentityUuidSchema.optional(),
  })
  .readonly()
export type ActivityAttemptCard = z.infer<typeof ActivityAttemptCardSchema>

export const LearnerLibraryCardSchema = z
  .strictObject({
    libraryId: IdentityUuidSchema,
    slug: z.string().optional(),
    title: z.string(),
    description: z.string(),
    label: z.string().optional(),
    /** Concessão que cobre a biblioteca, para o pedido de início (o servidor confere de novo). */
    libraryLicenseId: IdentityUuidSchema,
  })
  .readonly()
export type LearnerLibraryCard = z.infer<typeof LearnerLibraryCardSchema>

/** Onde o BFF busca os bytes do começo de uma etapa (o Members já autorizou). */
export const AttemptProjectSourceSchema = z
  .discriminatedUnion('kind', [
    z.strictObject({
      kind: z.literal('material'),
      materialId: ContentRefSchema,
      sha256: Sha256Schema,
      revision: z.literal(0),
    }),
    z.strictObject({
      kind: z.literal('saved'),
      storageKey: z.string().min(1).max(300),
      sha256: Sha256Schema,
      revision: z.number().int().min(1),
    }),
  ])
  .readonly()
export type AttemptProjectSource = z.infer<typeof AttemptProjectSourceSchema>

// ── Dupla (sessão compartilhada da família) ────────────────────────────────────────────────

export const SharedParticipantStatusSchema = z.enum(['invited', 'active', 'withdrawn'])
export const SharedLearningSessionViewSchema = z
  .strictObject({
    id: IdentityUuidSchema,
    libraryId: IdentityUuidSchema,
    activityId: IdentityUuidSchema,
    activityTitle: z.string(),
    revisionId: IdentityUuidSchema,
    variantId: IdentityUuidSchema,
    /** A família fica fixada quando a primeira criança entra (a sessão de estudo a atesta). */
    owner: z.strictObject({ kind: z.literal('family'), familyId: IdentityUuidSchema.nullable() }),
    operatorProfileId: IdentityUuidSchema.nullable(),
    version: VersionSchema,
    participants: z
      .array(
        z
          .strictObject({
            profileId: IdentityUuidSchema,
            attemptId: IdentityUuidSchema.nullable(),
            status: SharedParticipantStatusSchema,
          })
          .readonly(),
      )
      .length(2)
      .readonly(),
    createdAt: InstantSchema,
  })
  .readonly()
export type SharedLearningSessionView = z.infer<typeof SharedLearningSessionViewSchema>

/** Navigation only: exact scan position, scoped to one profile and parental/learner purpose. */
export const SharedLearningSessionCursorSchema = z.strictObject({
  kind: z.enum(['guardian_sessions', 'learner_sessions']),
  profileId: IdentityUuidSchema,
  createdAt: z.iso.datetime({ precision: 6 }),
  id: IdentityUuidSchema,
})
export type SharedLearningSessionCursor = z.infer<typeof SharedLearningSessionCursorSchema>
export const SharedLearningSessionPageQuerySchema = ActivityCatalogueQuerySchema
export type SharedLearningSessionPageQuery = z.infer<typeof SharedLearningSessionPageQuerySchema>
export const SharedLearningSessionListSchema = z
  .strictObject({
    sessions: z.array(SharedLearningSessionViewSchema).max(ACTIVITY_CATALOGUE_PAGE_LIMIT),
    nextCursor: SharedLearningSessionCursorSchema.nullable(),
    hasMore: z.boolean(),
  })
  .refine((page) => page.hasMore === (page.nextCursor !== null), 'Continuação inconsistente.')
export type SharedLearningSessionList = z.infer<typeof SharedLearningSessionListSchema>

export const CreateSharedSessionCommandSchema = z
  .strictObject({
    operationId,
    revisionId: IdentityUuidSchema,
    variantId: IdentityUuidSchema,
    profileIds: z
      .array(IdentityUuidSchema)
      .length(2)
      .refine((ids) => ids[0] !== ids[1], { message: 'Escolha duas crianças diferentes.' })
      .readonly(),
  })
  .readonly()
export type CreateSharedSessionCommand = z.infer<typeof CreateSharedSessionCommandSchema>

export const JoinSharedSessionCommandSchema = z
  .strictObject({ operationId, libraryLicenseId: IdentityUuidSchema })
  .readonly()

// ── Jornada ────────────────────────────────────────────────────────────────────────────────

/** Manifesto fixado no início da execução: revisão de estrutura de cada aula publicada. */
export const JourneyManifestSchema = z
  .array(
    z
      .strictObject({
        lessonId: IdentityUuidSchema,
        structureRevision: z.string().min(1).max(64).nullable(),
      })
      .readonly(),
  )
  .max(500)
  .readonly()
export const JourneyExecutionViewSchema = z
  .strictObject({ execution: JourneyExecutionSchema, manifest: JourneyManifestSchema })
  .readonly()
export type JourneyExecutionView = z.infer<typeof JourneyExecutionViewSchema>

// ── Erros ──────────────────────────────────────────────────────────────────────────────────

/**
 * Códigos próprios da tentativa. Acesso reaproveita os da P1-10: `ACTIVITY_ACCESS_DENIED` 403
 * (sem licença, vencida ou bloqueada), `ACTIVITY_ACCESS_UNAVAILABLE` 503 (Auth ou licença fora)
 * e `ACTIVITY_REVISION_WITHDRAWN` 410 (retirada por segurança).
 */
export const ACTIVITY_ATTEMPT_ERROR_STATUS = {
  ATTEMPT_NOT_FOUND: 404,
  ACTIVITY_ORIGIN_UNAVAILABLE: 503,
  ACTIVITY_REVISION_NOT_CURRENT: 409,
  ATTEMPT_VERSION_CONFLICT: 409,
  ATTEMPT_CLOSED: 409,
  ATTEMPT_OPERATION_CONFLICT: 409,
  ATTEMPT_PROJECT_CONFLICT: 409,
  ATTEMPT_PROJECT_MISMATCH: 422,
  ATTEMPT_STEP_INVALID: 422,
  ATTEMPT_INCOMPLETE: 422,
  VERIFICATION_UNAVAILABLE: 503,
  SHARED_SESSION_NOT_FOUND: 404,
  SHARED_SESSION_CLOSED: 409,
  JOURNEY_NOT_FOUND: 404,
  /** Sugestão de atividade do responsável (bibliotecas no Família). */
  ACTIVITY_SUGGESTION_NOT_FOUND: 404,
  /** Demonstração do responsável ("Experimentar como adulto"). */
  ACTIVITY_DEMO_NOT_FOUND: 404,
} as const
export type ActivityAttemptErrorCode = keyof typeof ACTIVITY_ATTEMPT_ERROR_STATUS

export * from './catalogue-page'
export * from './measurements'
export * from './private-objects'
