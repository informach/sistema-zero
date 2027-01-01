import { z } from 'zod'
import {
  ACTIVITY_CATALOGUE_PAGE_LIMIT,
  ActivityAttemptStateSchema,
  ActivityCatalogueQuerySchema,
} from '../activity-attempts'
import {
  ActivityCurricularPracticeSchema,
  ActivityDeviceSchema,
  ActivityFormatSchema,
  ActivityModalitySchema,
  ActivityPublicationContentSchema,
  ActivityRecordViewSchema,
  ActivityToolSchema,
  LearnerActivityContentSchema,
  toActivityRecordView,
} from '../activity-library'
import { InstantSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'

/**
 * Bibliotecas de atividades no Família (proposta Família, Etapa 3).
 *
 * O responsável escolhe um filho com direito, consulta o catálogo, lê o guia de mediação e
 * SUGERE uma atividade sem entrar na conta da criança. A sugestão não concede licença, não
 * começa tentativa e não vira tarefa obrigatória: a criança a encontra em Kids → Atividades →
 * Para fazer, e o começo passa pela mesma conferência de licença do player (P1-11).
 * O corpo nunca informa família, criança aceita sem conferência nem autoria: o perfil vem da
 * rota e é conferido no Auth (`organize_activities`), a cobertura na licença atual (P1-03).
 * O catálogo de uma criança usa `GuardianCatalogueQuerySchema`/`GuardianCataloguePageSchema` da
 * dupla (`@sistemazero/core/activity-attempts`), com um perfil só.
 */

/** Sugerir a revisão vista no catálogo. A variante é opcional: a criança pode escolher. */
export const SuggestActivityCommandSchema = z.strictObject({
  operationId: IdentityUuidSchema,
  revisionId: IdentityUuidSchema,
  variantId: IdentityUuidSchema.nullable().default(null),
})
export type SuggestActivityCommand = z.infer<typeof SuggestActivityCommandSchema>

export const WithdrawActivitySuggestionCommandSchema = z.strictObject({
  operationId: IdentityUuidSchema,
})

/** Navigation is scoped to the profile; exact PostgreSQL timestamps preserve scan position. */
export const ActivitySuggestionCursorSchema = z.strictObject({
  profileId: IdentityUuidSchema,
  createdAt: z.iso.datetime({ precision: 6 }),
  id: IdentityUuidSchema,
})
export type ActivitySuggestionCursor = z.infer<typeof ActivitySuggestionCursorSchema>
export const ActivitySuggestionPageQuerySchema = ActivityCatalogueQuerySchema
export type ActivitySuggestionPageQuery = z.infer<typeof ActivitySuggestionPageQuerySchema>

export const ACTIVITY_SUGGESTION_STATES = ['open', 'withdrawn'] as const
export const ActivitySuggestionStateSchema = z.enum(ACTIVITY_SUGGESTION_STATES)

/**
 * Andamento lido das tentativas da própria criança, nunca gravado na sugestão: a sugestão não
 * é o registro do trabalho. `completed` é a conclusão decidida pelo servidor no player.
 */
export const ActivitySuggestionProgressSchema = z.enum(['not_started', 'in_progress', 'completed'])
export type ActivitySuggestionProgress = z.infer<typeof ActivitySuggestionProgressSchema>

/** O que o responsável vê das sugestões de um filho. `mine` separa as próprias das do outro adulto. */
export const GuardianActivitySuggestionSchema = z.strictObject({
  suggestionId: IdentityUuidSchema,
  profileId: IdentityUuidSchema,
  libraryId: IdentityUuidSchema,
  activityId: IdentityUuidSchema,
  revisionId: IdentityUuidSchema,
  variantId: IdentityUuidSchema.nullable(),
  activityTitle: z.string().max(160),
  state: ActivitySuggestionStateSchema,
  progress: ActivitySuggestionProgressSchema,
  mine: z.boolean(),
  /**
   * Como os adultos da família veem quem sugeriu (Mesa da família, lote 3, 16/12/2026): o
   * apelido público do adulto ou, sem apelido, o primeiro nome. `null` quando o nome não pôde
   * ser lido; opcional para o Members antigo.
   */
  suggestedByName: z.string().trim().min(1).max(64).nullable().optional(),
  suggestedAt: z.iso.datetime(),
})
export type GuardianActivitySuggestion = z.infer<typeof GuardianActivitySuggestionSchema>
export const GuardianActivitySuggestionListSchema = z
  .strictObject({
    suggestions: z.array(GuardianActivitySuggestionSchema).max(ACTIVITY_CATALOGUE_PAGE_LIMIT),
    nextCursor: ActivitySuggestionCursorSchema.nullable(),
    hasMore: z.boolean(),
  })
  .refine((page) => page.hasMore === (page.nextCursor !== null), 'Continuação inconsistente.')

/**
 * "Para fazer" da criança: só sugestões abertas cuja biblioteca a licença atual ainda cobre,
 * apontando para a revisão VIGENTE da atividade (a sugerida pode ter sido substituída). Sem
 * nome nem conta do adulto que sugeriu, sem preço.
 */
export const LearnerActivitySuggestionSchema = z.strictObject({
  suggestionId: IdentityUuidSchema,
  libraryId: IdentityUuidSchema,
  activityId: IdentityUuidSchema,
  revisionId: IdentityUuidSchema,
  variantId: IdentityUuidSchema.nullable(),
  activityTitle: z.string().max(160),
  suggestedAt: z.iso.datetime(),
  attempt: z
    .strictObject({ attemptId: IdentityUuidSchema, state: ActivityAttemptStateSchema })
    .nullable(),
})
export type LearnerActivitySuggestion = z.infer<typeof LearnerActivitySuggestionSchema>
export const LearnerActivitySuggestionListSchema = z
  .strictObject({
    suggestions: z.array(LearnerActivitySuggestionSchema).max(ACTIVITY_CATALOGUE_PAGE_LIMIT),
    nextCursor: ActivitySuggestionCursorSchema.nullable(),
    hasMore: z.boolean(),
  })
  .refine((page) => page.hasMore === (page.nextCursor !== null), 'Continuação inconsistente.')

const text = z.string().max(4_000)
const texts = z.array(text).max(40)

/**
 * Guia de mediação: o que o responsável precisa para acompanhar, projetado do conteúdo
 * publicado (P1-10). Só variantes domésticas; nunca a solução, o projeto base nem a regra
 * executável. Objetivo, requisitos, apoios, construção esperada e como acompanhar.
 */
export const ActivityMediationGuideSchema = z.strictObject({
  libraryId: IdentityUuidSchema,
  activityId: IdentityUuidSchema,
  revisionId: IdentityUuidSchema,
  title: z.string().max(160),
  description: text,
  objectives: texts,
  criteria: z.array(
    z.strictObject({
      statement: text,
      scope: z.enum(['artifact', 'creator_action']),
      requiresAuthorialChange: z.boolean(),
    }),
  ),
  curricularReferences: z
    .array(
      z.strictObject({
        framework: z.string().max(200),
        code: z.string().max(200),
        /** Praticado ao jogar ou exercitado ao construir; `null` na revisão sem a marcação. */
        practice: ActivityCurricularPracticeSchema.nullable(),
      }),
    )
    .max(40),
  /** Ficha para o adulto: nível com a referência BNCC, idade como sugestão e áreas. */
  record: ActivityRecordViewSchema.nullable(),
  startingInstructions: text,
  playtestProcedure: texts,
  /** Existe um guia em documento para a família (o arquivo em si é servido à parte). */
  hasHomeGuideDocument: z.boolean(),
  /** Orientações inline só dos desafios interativos, sem gabarito. */
  homeGuidance: z.array(text).max(40).optional(),
  variants: z
    .array(
      z.strictObject({
        variantId: IdentityUuidSchema,
        title: z.string().max(160),
        modality: ActivityModalitySchema.optional(),
        format: ActivityFormatSchema,
        tool: ActivityToolSchema.nullable(),
        devices: z.array(ActivityDeviceSchema).max(3),
        estimatedMinutes: z.number().int().min(1).max(240),
        authorialContribution: text,
        requiredChanges: texts,
        prerequisites: texts,
        supports: texts,
        alternatives: texts,
        steps: z
          .array(
            z.strictObject({
              title: z.string().max(160),
              kind: z.enum(['project', 'playtest', 'reflection', 'interactive']),
            }),
          )
          .max(64),
      }),
    )
    .max(24),
})
export type ActivityMediationGuide = z.infer<typeof ActivityMediationGuideSchema>

/**
 * Projeta o guia de mediação do conteúdo publicado (P1-10): só as variantes `home`. Sem variante
 * doméstica, `null` (a família não tem o que acompanhar). Nunca leva solução, projeto base,
 * documentos da criança nem a regra executável dos critérios.
 */
export function toActivityMediationGuide(
  input: unknown,
  ref: Readonly<{ libraryId: string; activityId: string; revisionId: string }>,
): ActivityMediationGuide | null {
  const content = ActivityPublicationContentSchema.parse(input)
  const variants = content.variants.filter((variant) => variant.audience === 'home')
  if (variants.length === 0) return null
  return ActivityMediationGuideSchema.parse({
    ...ref,
    title: content.title,
    description: content.description,
    objectives: content.objectives.map((objective) => objective.observableResult),
    criteria: content.criteria.map(({ statement, scope, requiresAuthorialChange }) => ({
      statement,
      scope,
      requiresAuthorialChange,
    })),
    curricularReferences: content.curricularReferences.map(({ framework, code, practice }) => ({
      framework,
      code,
      practice: practice ?? null,
    })),
    record: content.record ? toActivityRecordView(content.record) : null,
    startingInstructions: content.startingInstructions,
    playtestProcedure: content.playtestProcedure,
    hasHomeGuideDocument: content.homeGuide !== null,
    ...(content.homeGuidance ? { homeGuidance: content.homeGuidance } : {}),
    variants: variants.map((variant) => ({
      variantId: variant.id,
      title: variant.title,
      ...(variant.modality ? { modality: variant.modality } : {}),
      format: variant.format,
      tool: variant.baseline?.tool ?? null,
      devices: variant.devices,
      estimatedMinutes: variant.estimatedMinutes,
      authorialContribution: variant.authorialContribution,
      requiredChanges: variant.requiredChanges,
      prerequisites: variant.prerequisites,
      supports: variant.supports,
      alternatives: variant.alternatives,
      steps: variant.steps.map(({ title, workspace }) => ({ title, kind: workspace.kind })),
    })),
  })
}

// ── Experimentar como adulto ─────────────────────────────────────────────────────────────────

/**
 * "Experimentar como adulto" (proposta Família, Etapa 3): o responsável constrói, testa, joga e
 * guarda a SUA demonstração de uma atividade, dentro do contexto da biblioteca que a licença atual
 * de um filho cobre. A demonstração é do adulto (uma por conta, revisão e variante): não é
 * tentativa, não gera conclusão, XP nem registro em nome da criança e não aparece no progresso
 * dela. Só a variante para casa e só o material da criança; nunca a solução, o guia nem a regra
 * que confere. Não concede criação livre: o Estúdio abre só o projeto da atividade.
 *
 * Abrir de novo a mesma revisão e variante devolve a demonstração que já existe. Sem variante,
 * a primeira versão para casa.
 */
export const OpenGuardianActivityDemoCommandSchema = z.strictObject({
  operationId: IdentityUuidSchema,
  revisionId: IdentityUuidSchema,
  variantId: IdentityUuidSchema.nullable().default(null),
})
export type OpenGuardianActivityDemoCommand = z.infer<typeof OpenGuardianActivityDemoCommandSchema>

/** A demonstração aberta: o conteúdo da criança da variante e a revisão salva de cada etapa. */
export const ActivityDemoCapabilitiesSchema = z.strictObject({
  state: z.enum(['active', 'continuity', 'expired', 'legacy_unqualified', 'security']),
  canEdit: z.boolean(),
  canExecute: z.boolean(),
  canRead: z.boolean(),
  canExport: z.boolean(),
  editUntil: InstantSchema.nullable(),
  readUntil: InstantSchema.nullable(),
  lastCoverageEnd: InstantSchema.nullable(),
  retentionEligibleAt: InstantSchema.nullable(),
  noticeState: z.enum(['not_required', 'not_notified', 'notified']),
  noticeDeliveredAt: InstantSchema.nullable(),
  cleanupNotBefore: InstantSchema.nullable(),
})
export type ActivityDemoCapabilities = z.infer<typeof ActivityDemoCapabilitiesSchema>

export const GuardianActivityDemoSchema = z.strictObject({
  demoId: IdentityUuidSchema,
  libraryId: IdentityUuidSchema,
  activityId: IdentityUuidSchema,
  revisionId: IdentityUuidSchema,
  variantId: IdentityUuidSchema,
  /** A revisão deixou de ser a vigente (substituída ou retirada sem bloqueio): segue, com aviso. */
  revisionCurrent: z.boolean(),
  capabilities: ActivityDemoCapabilitiesSchema,
  content: LearnerActivityContentSchema,
  steps: z
    .array(
      z.strictObject({
        stepId: IdentityUuidSchema,
        kind: z.enum(['project', 'playtest', 'reflection', 'interactive']),
        /** Etapa de projeto (a própria) ou a jogada (`playtest`); `null` na reflexão. */
        projectStepId: IdentityUuidSchema.nullable(),
        latestRevision: z.number().int().min(0),
      }),
    )
    .max(64),
})
export type GuardianActivityDemo = z.infer<typeof GuardianActivityDemoSchema>

/** Leitura de uma demonstração já iniciada. Só uma resposta explícita sem trabalho
 * autoriza o cliente a solicitar a abertura pelo comando idempotente. */
export const ResumeGuardianDemoQuerySchema = z.strictObject({
  resume: IdentityUuidSchema,
  variantId: IdentityUuidSchema.optional(),
})
export const ResumeGuardianDemoResultSchema = z.strictObject({
  demo: GuardianActivityDemoSchema.nullable(),
})

/** Chave do projeto salvo da demonstração: pelo conteúdo, nunca escolhida pelo navegador. */
export const activityDemoProjectKey = (demoId: string, stepId: string, sha256: string) =>
  `activity-demos/${demoId}/${stepId}/${sha256}.json`
