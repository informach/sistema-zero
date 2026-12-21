import { z } from 'zod'
import { InstantSchema, VersionSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'

export * from './profile-affiliations'

/**
 * Ajuda, recados e canais próprios (P1-14). O navegador só indica a referência de origem e o tema;
 * o servidor confere a origem, os vínculos atuais e decide o destino. Nunca há dono, instituição,
 * profissional ou equipe escolhidos pelo cliente. Plano, pagamento ou compra avulsa não entram na
 * decisão: a entrada desta função não tem esses campos.
 */
export const HELP_ROUTING_POLICY_VERSION = 'sz-help-routing-v1'

/** Sujeito do atendimento formal: canais próprios não exigem perfil infantil. */
export const SupportSubjectSchema = z
  .discriminatedUnion('kind', [
    z.strictObject({ kind: z.literal('profile'), profileId: IdentityUuidSchema }),
    z.strictObject({ kind: z.literal('family'), familyId: IdentityUuidSchema }),
    z.strictObject({ kind: z.literal('institution'), institutionId: IdentityUuidSchema }),
    z.strictObject({ kind: z.literal('order'), orderId: IdentityUuidSchema }),
    z.strictObject({ kind: z.literal('account'), accountId: IdentityUuidSchema }),
    z.strictObject({ kind: z.literal('security_case'), caseId: IdentityUuidSchema }),
  ])
  .readonly()
export type SupportSubject = z.infer<typeof SupportSubjectSchema>

export const HELP_PURPOSES = [
  'activity_help',
  'general_help',
  'financial',
  'privacy',
  'safety',
] as const
export const HelpPurposeSchema = z.enum(HELP_PURPOSES)
export type HelpPurpose = z.infer<typeof HelpPurposeSchema>
/** Ajuda pedagógica: fica nos recados do Members, visível ao responsável autorizado. */
export const PEDAGOGICAL_PURPOSES = ['activity_help', 'general_help'] as const
export type PedagogicalPurpose = (typeof PEDAGOGICAL_PURPOSES)[number]
/** Canais formais do atendimento (Helpdesk), acessíveis antes de existir perfil. */
export const FORMAL_PURPOSES = ['financial', 'privacy', 'safety'] as const
export type FormalPurpose = (typeof FORMAL_PURPOSES)[number]
/** Casos protegidos: público restrito, sem IA e sem conteúdo no aviso por e-mail. */
export const PROTECTED_PURPOSES = ['privacy', 'safety'] as const
export const isProtectedPurpose = (purpose: HelpPurpose) =>
  (PROTECTED_PURPOSES as readonly string[]).includes(purpose)
export const isFormalPurpose = (purpose: HelpPurpose): purpose is FormalPurpose =>
  (FORMAL_PURPOSES as readonly string[]).includes(purpose)

/** Referência de origem indicada pelo navegador; vale só depois de conferida no servidor. */
export const HelpOriginSchema = z
  .discriminatedUnion('kind', [
    z.strictObject({
      kind: z.literal('lesson_section'),
      lessonId: IdentityUuidSchema,
      sectionId: IdentityUuidSchema,
    }),
    z.strictObject({
      kind: z.literal('activity'),
      activityId: IdentityUuidSchema,
      revisionId: IdentityUuidSchema,
    }),
    z.strictObject({ kind: z.literal('workshop_occurrence'), occurrenceId: IdentityUuidSchema }),
    /** Tarefa institucional (F2): política testada, nunca entregue na F1. */
    z.strictObject({
      kind: z.literal('institution_assignment'),
      institutionId: IdentityUuidSchema,
      assignmentId: IdentityUuidSchema,
    }),
    z.strictObject({ kind: z.literal('general') }),
  ])
  .readonly()
export type HelpOrigin = z.infer<typeof HelpOriginSchema>
export type HelpOriginKind = HelpOrigin['kind']

/**
 * Quem medeia a origem, conferido pelo servidor. Jornada por iniciativa própria e biblioteca
 * familiar não ganham professor de uma instituição por matrícula: seguem a ajuda geral.
 */
export const HelpMediatorSchema = z
  .discriminatedUnion('kind', [
    z.strictObject({ kind: z.literal('none') }),
    z.strictObject({ kind: z.literal('platform_educator'), educatorId: IdentityUuidSchema }),
    z.strictObject({
      kind: z.literal('institution'),
      institutionId: IdentityUuidSchema,
      educatorId: IdentityUuidSchema.nullable(),
    }),
  ])
  .readonly()
export type HelpMediator = z.infer<typeof HelpMediatorSchema>

const UniqueIdsSchema = z
  .array(IdentityUuidSchema)
  .max(100)
  .refine((ids) => new Set(ids).size === ids.length, 'Instituição repetida.')
  .readonly()

/** Vínculos atuais do perfil para ajuda geral. Indisponível nunca vira "sem vínculo". */
export const AffiliationFactsSchema = z
  .discriminatedUnion('state', [
    z.strictObject({
      state: z.literal('known'),
      activeInstitutionIds: UniqueIdsSchema,
      principal: z.discriminatedUnion('state', [
        z.strictObject({ state: z.literal('selected'), institutionId: IdentityUuidSchema }),
        z.strictObject({ state: z.literal('needs_selection') }),
        z.strictObject({ state: z.literal('not_applicable') }),
        /** Sem contrato de preferência principal no Auth: nunca presumir uma escolha. */
        z.strictObject({ state: z.literal('unknown') }),
      ]),
      version: VersionSchema.nullable(),
    }),
    z.strictObject({ state: z.literal('unavailable') }),
  ])
  .readonly()
export type AffiliationFacts = z.infer<typeof AffiliationFactsSchema>

export const HelpRouteOwnerSchema = z
  .discriminatedUnion('kind', [
    z.strictObject({ kind: z.literal('platform') }),
    z.strictObject({ kind: z.literal('institution'), institutionId: IdentityUuidSchema }),
  ])
  .readonly()
export type HelpRouteOwner = z.infer<typeof HelpRouteOwnerSchema>

export const HELP_ROUTE_REASONS = [
  'origin_owner',
  'no_active_affiliation',
  'principal_selected',
] as const
export const HELP_PENDING_REASONS = ['principal_required', 'principal_not_active'] as const
export type HelpPendingReason = (typeof HELP_PENDING_REASONS)[number]

/** Decisão pura do destino; a persistência grava o resultado com versão e histórico. */
export const HelpRoutingDecisionSchema = z
  .discriminatedUnion('kind', [
    z.strictObject({
      kind: z.literal('formal_channel'),
      channel: z.enum(FORMAL_PURPOSES),
      protected: z.boolean(),
    }),
    z.strictObject({
      kind: z.literal('routed'),
      state: z.enum(['assigned', 'institution_coordination_queue']),
      owner: HelpRouteOwnerSchema,
      responsibleAdultId: IdentityUuidSchema.nullable(),
      reason: z.enum(HELP_ROUTE_REASONS),
    }),
    z.strictObject({ kind: z.literal('route_pending'), reason: z.enum(HELP_PENDING_REASONS) }),
    z.strictObject({
      kind: z.literal('unavailable'),
      reason: z.literal('affiliations_unavailable'),
    }),
  ])
  .readonly()
export type HelpRoutingDecision = z.infer<typeof HelpRoutingDecisionSchema>

export const HelpRoutingInputSchema = z
  .strictObject({
    purpose: HelpPurposeSchema,
    originKind: z.enum([
      'lesson_section',
      'activity',
      'workshop_occurrence',
      'institution_assignment',
      'general',
    ]),
    mediator: HelpMediatorSchema,
    affiliations: AffiliationFactsSchema,
  })
  .superRefine((input, ctx) => {
    if (input.purpose === 'general_help' && input.originKind !== 'general')
      ctx.addIssue({ code: 'custom', path: ['originKind'], message: 'Dúvida geral sem origem.' })
    if (input.purpose === 'activity_help' && input.originKind === 'general')
      ctx.addIssue({ code: 'custom', path: ['originKind'], message: 'Origem obrigatória.' })
    if (input.originKind === 'general' && input.mediator.kind !== 'none')
      ctx.addIssue({ code: 'custom', path: ['mediator'], message: 'Dúvida geral sem mediador.' })
  })
  .readonly()
export type HelpRoutingInput = z.infer<typeof HelpRoutingInputSchema>

/**
 * Regra da proposta técnica §8.1–8.2:
 * - canais formais (cobrança, privacidade, denúncia) não passam pelo roteamento pedagógico;
 * - origem com mediador conferido vai a esse mediador (oficina, tarefa institucional);
 * - sem mediador, segue a ajuda geral: sem vínculo ativo → Sistema Zero; principal válida entre os
 *   ativos → instituição; vínculo sem principal válida → `route_pending` privado, sem broadcast nem
 *   envio ao Sistema Zero; vínculos indisponíveis → indisponível (nada é gravado).
 */
export function decideHelpRoute(input: HelpRoutingInput): HelpRoutingDecision {
  const { purpose, mediator, affiliations } = HelpRoutingInputSchema.parse(input)
  if (isFormalPurpose(purpose))
    return { kind: 'formal_channel', channel: purpose, protected: isProtectedPurpose(purpose) }
  if (mediator.kind === 'platform_educator')
    return {
      kind: 'routed',
      state: 'assigned',
      owner: { kind: 'platform' },
      responsibleAdultId: mediator.educatorId,
      reason: 'origin_owner',
    }
  if (mediator.kind === 'institution')
    return {
      kind: 'routed',
      state: mediator.educatorId ? 'assigned' : 'institution_coordination_queue',
      owner: { kind: 'institution', institutionId: mediator.institutionId },
      responsibleAdultId: mediator.educatorId,
      reason: 'origin_owner',
    }
  if (affiliations.state === 'unavailable')
    return { kind: 'unavailable', reason: 'affiliations_unavailable' }
  if (affiliations.activeInstitutionIds.length === 0)
    return {
      kind: 'routed',
      state: 'assigned',
      owner: { kind: 'platform' },
      responsibleAdultId: null,
      reason: 'no_active_affiliation',
    }
  const { principal } = affiliations
  if (principal.state !== 'selected') return { kind: 'route_pending', reason: 'principal_required' }
  if (!affiliations.activeInstitutionIds.includes(principal.institutionId))
    return { kind: 'route_pending', reason: 'principal_not_active' }
  return {
    kind: 'routed',
    state: 'institution_coordination_queue',
    owner: { kind: 'institution', institutionId: principal.institutionId },
    responsibleAdultId: null,
    reason: 'principal_selected',
  }
}

/** Rota persistida, fiel ao contrato `HelpRoute` da proposta técnica. */
export const HelpRouteSchema = z
  .discriminatedUnion('state', [
    z.strictObject({
      id: IdentityUuidSchema,
      subject: SupportSubjectSchema,
      affiliationVersion: VersionSchema.nullable(),
      origin: HelpOriginSchema,
      purpose: z.enum(PEDAGOGICAL_PURPOSES),
      version: VersionSchema,
      state: z.literal('route_pending'),
      owner: z.null(),
      responsibleAdultId: z.null(),
      visibility: z.literal('requester_only'),
    }),
    z.strictObject({
      id: IdentityUuidSchema,
      subject: SupportSubjectSchema,
      affiliationVersion: VersionSchema.nullable(),
      origin: HelpOriginSchema,
      purpose: z.enum(PEDAGOGICAL_PURPOSES),
      version: VersionSchema,
      state: z.enum(['assigned', 'institution_coordination_queue', 'escalated']),
      owner: HelpRouteOwnerSchema,
      responsibleAdultId: IdentityUuidSchema.nullable(),
      visibility: z.literal('authorized_case_members'),
    }),
  ])
  .readonly()
export type HelpRoute = z.infer<typeof HelpRouteSchema>

/**
 * Tamanho em caracteres (pontos de código), igual ao `char_length` do Postgres: emoji conta 1.
 * O texto segue o limite das mensagens de recado (8000).
 */
export const HELP_BODY_MAX = 8000
const HelpBodySchema = z
  .string()
  .trim()
  .min(1, 'Escreva a sua dúvida.')
  // Em unidades UTF-16, como o núcleo de recados confere (`body.length`): o limite do banco
  // (char_length) fica garantido e um texto aceito aqui nunca trava na entrega.
  .max(HELP_BODY_MAX, `Escreva até ${HELP_BODY_MAX} caracteres.`)

/**
 * Pedido de ajuda da criança. O objeto é estrito: destino, dono, instituição, perfil ou família no
 * corpo são recusados (400) em vez de ignorados em silêncio.
 */
export const HelpRequestCommandSchema = z
  .strictObject({
    operationId: IdentityUuidSchema,
    purpose: z.enum(PEDAGOGICAL_PURPOSES),
    origin: HelpOriginSchema,
    body: HelpBodySchema,
    spoken: z.boolean().optional(),
  })
  .superRefine((command, ctx) => {
    if (command.purpose === 'general_help' && command.origin.kind !== 'general')
      ctx.addIssue({ code: 'custom', path: ['origin'], message: 'Dúvida geral sem origem.' })
    if (command.purpose === 'activity_help' && command.origin.kind === 'general')
      ctx.addIssue({ code: 'custom', path: ['origin'], message: 'Origem obrigatória.' })
  })
  .readonly()
export type HelpRequestCommand = z.infer<typeof HelpRequestCommandSchema>

export const HelpRequestVersionCommandSchema = z
  .strictObject({ expectedVersion: VersionSchema })
  .readonly()

export const HELP_REQUEST_STATES = ['route_pending', 'delivering', 'delivered', 'canceled'] as const
export const HelpRequestStateSchema = z.enum(HELP_REQUEST_STATES)
export type HelpRequestState = z.infer<typeof HelpRequestStateSchema>

/** Resultado do pedido. Repetir a mesma operação devolve o mesmo resultado. */
export const HelpRequestResultSchema = z
  .discriminatedUnion('state', [
    z.strictObject({
      state: z.literal('delivered'),
      requestId: IdentityUuidSchema,
      conversationId: IdentityUuidSchema,
    }),
    z.strictObject({
      state: z.literal('route_pending'),
      requestId: IdentityUuidSchema,
      reason: z.enum(HELP_PENDING_REASONS),
      version: VersionSchema,
    }),
    z.strictObject({ state: z.literal('canceled'), requestId: IdentityUuidSchema }),
  ])
  .readonly()
export type HelpRequestResult = z.infer<typeof HelpRequestResultSchema>

/** Visão do pedido para a própria criança e para o responsável autorizado (audiência familiar). */
export const HelpRequestViewSchema = z
  .strictObject({
    id: IdentityUuidSchema,
    profileId: IdentityUuidSchema,
    purpose: z.enum(PEDAGOGICAL_PURPOSES),
    originKind: z.enum([
      'lesson_section',
      'activity',
      'workshop_occurrence',
      'institution_assignment',
      'general',
    ]),
    title: z.string().min(1).max(300),
    state: HelpRequestStateSchema,
    pendingReason: z.enum(HELP_PENDING_REASONS).nullable(),
    /** Só enquanto o pedido não foi entregue; depois o texto vive na conversa. */
    body: z.string().nullable(),
    conversationId: IdentityUuidSchema.nullable(),
    version: VersionSchema,
    createdAt: InstantSchema,
    updatedAt: InstantSchema,
  })
  .readonly()
export type HelpRequestView = z.infer<typeof HelpRequestViewSchema>

/** Destino visível: quem atende a conversa. `null` = conversa anterior ao roteamento. */
export const ConversationOwnerViewSchema = z
  .discriminatedUnion('kind', [
    z.strictObject({ kind: z.literal('platform') }),
    z.strictObject({ kind: z.literal('institution'), institutionId: IdentityUuidSchema }),
  ])
  .nullable()
  .readonly()

/** Recado do filho, para o responsável autorizado. Somente leitura. */
export const GuardianConversationSummarySchema = z
  .strictObject({
    id: IdentityUuidSchema,
    title: z.string().nullable(),
    contextType: z.enum([
      'studio_submission',
      'mural_publication',
      'general',
      'lesson_section',
      'pinta_recovery',
      'workshop_occurrence',
    ]),
    owner: ConversationOwnerViewSchema,
    workflowStatus: z.enum(['waiting_teacher', 'waiting_student', 'resolved']),
    lastMessageAt: InstantSchema,
    createdAt: InstantSchema,
    /*
     * Mesa da família, lote 6: os campos abaixo são OPCIONAIS (o members antigo não manda).
     * A prévia segue a regra do resumo do adulto: os 140 primeiros caracteres da última mensagem.
     */
    lastMessagePreview: z.string().nullable().optional(),
    lastMessageRole: z.enum(['student', 'teacher']).nullable().optional(),
    courseTitle: z.string().nullable().optional(),
    lessonId: IdentityUuidSchema.nullable().optional(),
    /** "aula 3": a posição da aula no curso (1 = a primeira), entre as aulas publicadas. */
    lessonLabel: z.string().max(40).nullable().optional(),
    /** A `expected.lastMessageSequence` do cancelamento (`withdraw`). */
    lastMessageSequence: z.number().int().min(0).max(2_147_483_647).optional(),
    /** O responsável ainda pode cancelar o pedido: entregue, esperando e a equipe não respondeu. */
    withdrawable: z.boolean().optional(),
  })
  .readonly()
export type GuardianConversationSummary = z.infer<typeof GuardianConversationSummarySchema>

/**
 * O responsável cancela o pedido já entregue à equipe (Mesa da família, lote 6). Compara o estado
 * que viu (mesma ideia de `StaffConversationWorkflow`): mudou desde a leitura, 409.
 */
export const GuardianConversationWithdrawCommandSchema = z
  .strictObject({
    expected: z.strictObject({
      lastMessageSequence: z.number().int().min(0).max(2_147_483_647),
      workflowStatus: z.enum(['waiting_teacher', 'waiting_student', 'resolved']),
    }),
  })
  .readonly()
export type GuardianConversationWithdrawCommand = z.infer<
  typeof GuardianConversationWithdrawCommandSchema
>

export const GuardianConversationMessageSchema = z
  .strictObject({
    id: IdentityUuidSchema,
    authorRole: z.enum(['teacher', 'student']),
    authorName: z.string().nullable(),
    body: z.string(),
    spoken: z.boolean(),
    createdAt: InstantSchema,
  })
  .readonly()

export const GuardianConversationSchema = z
  .strictObject({
    conversation: GuardianConversationSummarySchema,
    messages: z.array(GuardianConversationMessageSchema).readonly(),
    hasMore: z.boolean(),
    /** Cursor das mensagens anteriores (`before`); nulo no início da conversa. */
    nextCursor: z.string().min(1).max(200).nullable(),
  })
  .readonly()
export type GuardianConversation = z.infer<typeof GuardianConversationSchema>

export const HELP_ROUTE_EVENT_KINDS = [
  'pending',
  'routed',
  'delivered',
  'retried',
  'canceled',
] as const
export const HelpRouteEventSchema = z
  .strictObject({
    kind: z.enum(HELP_ROUTE_EVENT_KINDS),
    reason: z.string().nullable(),
    actorKind: z.enum(['learner', 'guardian', 'system']),
    occurredAt: InstantSchema,
  })
  .readonly()

/** Rota e histórico para a equipe que já atende a conversa. Nunca leva o texto do pedido. */
export const HelpRouteStaffViewSchema = z
  .strictObject({
    conversationId: IdentityUuidSchema,
    route: z
      .strictObject({
        purpose: z.enum(PEDAGOGICAL_PURPOSES),
        originKind: z.enum([
          'lesson_section',
          'activity',
          'workshop_occurrence',
          'institution_assignment',
          'general',
        ]),
        owner: HelpRouteOwnerSchema,
        state: z.enum(['assigned', 'institution_coordination_queue', 'escalated']),
        reason: z.enum(HELP_ROUTE_REASONS),
        policyVersion: z.string(),
        decidedAt: InstantSchema,
      })
      .nullable(),
    events: z.array(HelpRouteEventSchema).readonly(),
  })
  .readonly()
export type HelpRouteStaffView = z.infer<typeof HelpRouteStaffViewSchema>

const QueueBucketSchema = z.strictObject({
  count: z.number().int().nonnegative(),
  oldestAt: InstantSchema.nullable(),
})
/** Contagens operacionais: sem texto, perfil, família ou instituição. */
export const HelpQueueSummarySchema = z
  .strictObject({
    pending: QueueBucketSchema,
    delivering: QueueBucketSchema,
    awaitingTeam: QueueBucketSchema,
    generatedAt: InstantSchema,
  })
  .readonly()
export type HelpQueueSummary = z.infer<typeof HelpQueueSummarySchema>

export const HELP_ERROR_STATUS = {
  HELP_ORIGIN_INVALID: 422,
  HELP_ROUTE_UNAVAILABLE: 503,
  HELP_OPERATION_CONFLICT: 409,
  HELP_VERSION_CONFLICT: 409,
  HELP_INVALID_STATE: 409,
  HELP_NOT_FOUND: 404,
} as const
export type HelpErrorCode = keyof typeof HELP_ERROR_STATUS
