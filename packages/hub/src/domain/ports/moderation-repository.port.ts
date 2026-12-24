import type { WallModerationSource, WallRemovedBy } from '@sistemazero/core/institutions'
import type { HubActorIdentityContext } from '../identity/hub-actor-identity'
import type { HubSubjectSnapshot } from '../identity/hub-general-context'
import type { MuteBan, MuteBanKind } from '../moderation/mute-ban'
import type { ContentStatus } from '../thread/thread'

export type ModeratableTarget = 'thread' | 'comment'
export type ReportStatus = 'open' | 'resolved' | 'dismissed'
export type ModerationKind =
  | 'approve'
  | 'reject'
  | 'hide'
  | 'delete'
  | 'pin'
  | 'unpin'
  | 'lock'
  | 'unlock'
  | 'mute'
  | 'ban'
  | 'unmute'
  | 'unban'

export interface ModerationExcerpt {
  authorSubject?: HubSubjectSnapshot | null
  id: string
  authorId: string
  authorAccountId: string | null
  authorDisplayName: string | null
  title: string | null
  body: string
  createdAt: Date
}

export interface ModerationContext {
  spaceName: string
  spaceAudience: 'adult' | 'kids'
  channelName: string
  /** Tópico pai quando o alvo é um comentário. */
  thread: ModerationExcerpt | null
  /** Comentário ao qual o alvo responde, quando houver. */
  replyTo: ModerationExcerpt | null
}

/** Item da fila de aprovação (tópico ou comentário pendente), com contexto. */
export interface PendingItem {
  authorSubject?: HubSubjectSnapshot | null
  type: ModeratableTarget
  id: string
  spaceId: string
  channelId: string
  threadId: string | null
  authorId: string
  authorAccountId: string | null
  authorDisplayName: string | null
  title: string | null
  body: string
  createdAt: Date
  context: ModerationContext
}

export interface ReportedContent extends PendingItem {
  status: ContentStatus
}

export interface ReportRecord {
  reporterSubject?: HubSubjectSnapshot | null
  id: string
  targetType: ModeratableTarget
  targetId: string
  spaceId: string
  /** Audiência canônica; `unknown` só existe em denúncia legada sem snapshot/espaço. */
  spaceAudience: 'adult' | 'kids' | 'unknown'
  reporterId: string
  reporterAccountId: string | null
  reporterDisplayName: string | null
  reason: string
  status: ReportStatus
  resolvedBy: string | null
  resolvedAt: Date | null
  createdAt: Date
  /** O alvo pode ter sido removido depois da denúncia. */
  content: ReportedContent | null
}

export interface CreateReportInput {
  context?: HubActorIdentityContext
  expectedChannelId?: string
  targetType: ModeratableTarget
  targetId: string
  spaceId: string
  spaceAudience: 'adult' | 'kids'
  reporterId: string
  reporterAccountId: string | null
  reporterDisplayName: string | null
  reason: string
  now: Date
}

// ── Retorno da moderação e recurso (Famílias e Escolas, lote 7) ──
export type AppealStatus = 'open' | 'accepted' | 'denied'

/** Recurso de quem teve a publicação tirada do ar (um por publicação). */
export interface AppealRecord {
  authorSubject?: HubSubjectSnapshot | null
  id: string
  targetType: ModeratableTarget
  targetId: string
  spaceId: string
  spaceAudience: 'adult' | 'kids'
  authorId: string
  authorAccountId: string | null
  authorDisplayName: string | null
  message: string
  status: AppealStatus
  resolvedBy: string | null
  resolvedAt: Date | null
  resolutionNote: string | null
  createdAt: Date
  /** O conteúdo com o contexto (só na fila da equipe; null se sumiu). */
  content: ReportedContent | null
  /** O motivo e a data da remoção gravados no conteúdo. */
  moderationReason: string | null
  moderatedAt: Date | null
  /** Quem tirou do ar (lote 17): a equipe ou o tipo da instituição dona do mural. */
  removedBy: WallRemovedBy
}

export interface CreateAppealInput {
  context?: HubActorIdentityContext
  targetType: ModeratableTarget
  targetId: string
  spaceId: string
  spaceAudience: 'adult' | 'kids'
  authorId: string
  authorAccountId: string | null
  authorDisplayName: string | null
  message: string
  now: Date
}

/** Uma denúncia vista por quem a fez: a própria razão e o estado do conteúdo de agora. */
export interface ReporterReportRow {
  id: string
  targetType: ModeratableTarget
  reason: string
  status: ReportStatus
  createdAt: Date
  resolvedAt: Date | null
  /** O que a equipe decidiu (null = aberta ou denúncia anterior ao lote 7). */
  outcome: 'removed' | 'handled' | 'kept' | null
  /** Estado de agora do conteúdo denunciado (null = não existe mais); reserva das antigas. */
  contentStatus: ContentStatus | null
}

/** Uma publicação do próprio autor que a equipe moderou. */
export interface AuthorModeratedRow {
  hiddenByMove: boolean
  targetType: ModeratableTarget
  targetId: string
  status: ContentStatus
  title: string | null
  body: string
  isShowcase: boolean
  /** A capa e o jogo do post do Mural (o aviso mostra qual jogo saiu); ausente no comentário. */
  coverImageUrl?: string | null
  playId?: string | null
  moderatedAt: Date
  moderationReason: string | null
  /** Quem tirou do ar (lote 17): a equipe ou o tipo da instituição dona do mural. */
  removedBy: WallRemovedBy
  appeal: {
    status: AppealStatus
    createdAt: Date
    resolvedAt: Date | null
    resolutionNote: string | null
  } | null
}

export interface CreateMuteBanInput {
  context?: HubActorIdentityContext
  targetSubject?: HubSubjectSnapshot
  userId: string
  spaceId: string
  channelId: string | null
  kind: MuteBanKind
  expiresAt: Date | null
  reason: string | null
  createdBy: string
  now: Date
}

export interface ModerationActionInput {
  kind: ModerationKind
  spaceId: string | null
  channelId: string | null
  targetUserId: string | null
  targetId: string | null
  moderatorId: string
  reason: string | null
  expiresAt: Date | null
  now: Date
}

export interface ModerationRepository {
  // ── Fila de aprovação ──
  listPending(
    opts: {
      spaceId?: string
      audience?: 'adult' | 'kids'
      limit: number
      offset: number
    },
    context?: HubActorIdentityContext,
  ): Promise<{
    items: PendingItem[]
    total: number
  }>

  // ── Denúncias ──
  createReport(input: CreateReportInput): Promise<void>
  listReports(
    opts: {
      spaceId?: string
      audience?: 'adult' | 'kids'
      status?: ReportStatus
      limit: number
      offset: number
    },
    context?: HubActorIdentityContext,
  ): Promise<{
    items: ReportRecord[]
    total: number
  }>
  findReportById(id: string, context?: HubActorIdentityContext): Promise<ReportRecord | null>
  resolveReport(id: string, status: ReportStatus, resolvedBy: string, now: Date): Promise<boolean>

  // ── Silenciar/banir ──
  createMuteBan(input: CreateMuteBanInput): Promise<MuteBan>
  /** Remove (expira agora) os mute/ban ATIVOS do usuário no servidor para o tipo. */
  removeMuteBan(userId: string, spaceId: string, kind: MuteBanKind, now: Date): Promise<boolean>
  /**
   * Mute/ban ATIVO do usuário aplicável ao canal dado — usado no enforcement.
   * Considera os de servidor inteiro (`channelId IS NULL`) E os do próprio canal
   * (`channelId = :channelId`); ignora os de OUTROS canais. Ban tem precedência.
   */
  findActiveForUser(
    userId: string,
    spaceId: string,
    channelId: string,
    now: Date,
    context?: HubActorIdentityContext,
  ): Promise<MuteBan | null>
  listMutesBans(spaceId: string, context?: HubActorIdentityContext): Promise<MuteBan[]>

  // ── Auditoria ──
  logAction(input: ModerationActionInput): Promise<void>

  // ── Retorno e recurso (lote 7) ──
  /**
   * Grava no conteúdo quando foi moderado, o motivo (o autor lê) e quem tirou do ar (lote 17:
   * `equipe`, o padrão, ou `instituicao`).
   */
  recordContentModeration(
    target: ModeratableTarget,
    id: string,
    reason: string | null,
    at: Date,
    source?: WallModerationSource,
  ): Promise<void>
  /** Fecha as denúncias abertas do conteúdo (a equipe agiu sobre ele). Devolve quantas. */
  resolveOpenReportsForTarget(
    target: ModeratableTarget,
    id: string,
    resolvedBy: string,
    at: Date,
  ): Promise<number>
  listReportsByReporter(
    reporterId: string,
    limit: number,
    context?: HubActorIdentityContext,
  ): Promise<ReporterReportRow[]>
  listModeratedByAuthor(
    authorId: string,
    limit: number,
    context?: HubActorIdentityContext,
  ): Promise<AuthorModeratedRow[]>
  /** `null` = a publicação já tem recurso (um por publicação). */
  createAppeal(input: CreateAppealInput): Promise<AppealRecord | null>
  listAppeals(
    opts: {
      status?: AppealStatus
      audience?: 'adult' | 'kids'
      spaceId?: string
      limit: number
      offset: number
    },
    context?: HubActorIdentityContext,
  ): Promise<{ items: AppealRecord[]; total: number }>
  findAppealById(id: string, context?: HubActorIdentityContext): Promise<AppealRecord | null>
  /** Fecha (negado, sem nota) o pedido aberto do conteúdo apagado. */
  closeOpenAppealForTarget(
    target: ModeratableTarget,
    id: string,
    resolvedBy: string,
    at: Date,
  ): Promise<boolean>
  /** Corrige um pedido já aceito que não pôde voltar ao ar (conteúdo apagado no meio). */
  reviseAcceptedAppeal(id: string, status: 'denied', note: string | null): Promise<boolean>
  /** Só um recurso aberto muda (condicional); `false` = já resolvido ou inexistente. */
  resolveAppeal(
    id: string,
    status: 'accepted' | 'denied',
    resolvedBy: string,
    note: string | null,
    at: Date,
  ): Promise<boolean>
  getModerationSeenAt(userId: string, context?: HubActorIdentityContext): Promise<Date | null>
  markModerationSeen(userId: string, at: Date, context?: HubActorIdentityContext): Promise<void>
}
