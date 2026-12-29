import type {
  InstitutionKind,
  WallModerationSource,
  WallRemovedBy,
} from '@sistemazero/core/institutions'
import {
  AppealNotAllowedError,
  AppealNotFoundError,
  CommentNotFoundError,
  InvalidModerationStateError,
  ReportNotFoundError,
  ThreadNotFoundError,
} from '../../domain/hub-errors'
import type { MuteBanKind } from '../../domain/moderation/mute-ban'
import type { AttachmentRepository } from '../../domain/ports/attachment-repository.port'
import type { CommunityReadRepository } from '../../domain/ports/community-read-repository.port'
import type { MembersGateway } from '../../domain/ports/members-gateway.port'
import type {
  AppealRecord,
  AppealStatus,
  ModeratableTarget,
  ModerationActionInput,
  ModerationRepository,
  ReportStatus,
} from '../../domain/ports/moderation-repository.port'
import {
  noopStudioArtifactGateway,
  type StudioArtifactGateway,
} from '../../domain/ports/studio-artifact-gateway.port'
import type {
  ContentTransitionOutcome,
  ThreadRepository,
} from '../../domain/ports/thread-repository.port'
import { ValidationError } from '../../domain/shared/errors'
import {
  type MuteBanView,
  type PendingItemView,
  type ReportView,
  toMuteBanView,
  toPendingItemView,
  toReportView,
} from '../mappers/moderation-views'

/** Quem cuida do mural da instituição (lote 17): o vínculo do token, conferido na rota. */
export interface InstitutionModerator {
  userId: string
  institutionId: string
  kind: InstitutionKind
}

export interface MuteBanCommand {
  userId: string
  spaceId: string
  channelId?: string | null
  expiresAt?: string | null
  reason?: string | null
}

function parseExpiresAt(raw: string | null | undefined): Date | null {
  if (!raw) return null
  const expiresAt = new Date(raw)
  if (Number.isNaN(expiresAt.getTime())) {
    throw new ValidationError('expiresAt inválido')
  }
  return expiresAt
}

/**
 * Operações de MODERAÇÃO (painel admin). O RBAC é do gateway + `requireAdmin` na
 * rota; aqui recebemos o `moderatorId` (ator) p/ a auditoria. Cada ação registra
 * um `moderation_action` (best-effort — auditoria não derruba a ação).
 */
export class ModerationService {
  constructor(
    private readonly threads: ThreadRepository,
    private readonly mod: ModerationRepository,
    private readonly attachments: AttachmentRepository,
    private readonly clock: () => Date,
    /**
     * Limpeza de R2 ao APAGAR um post de vitrine (best-effort). Default no-op p/
     * dev/local/testes; o composition-root injeta o adapter HTTP quando há
     * `KIDS_BFF_BASE_URL`.
     */
    private readonly studioBff: StudioArtifactGateway = noopStudioArtifactGateway,
    /**
     * Leitura de canal/servidor + members — p/ RECOMPENSAR a criança quando o staff
     * APROVA o conteúdo do Clube (audiência kids). Opcionais: ausentes (testes que não
     * exercitam a recompensa) → o disparo é no-op. O composition-root injeta os dois.
     */
    private readonly community?: CommunityReadRepository,
    private readonly members?: MembersGateway,
  ) {}

  /** Audiência do servidor dono do canal (`kids`/`adult`) ou `null` se não achou. */
  private async audienceForChannel(channelId: string): Promise<'adult' | 'kids' | null> {
    if (!this.community) return null
    const channel = await this.community.findActiveChannelById(channelId)
    if (!channel) return null
    const space = await this.community.findActiveSpaceById(channel.spaceId)
    return space?.audience ?? null
  }

  /**
   * Recompensa a criança por um TÓPICO/COMENTÁRIO aprovado no Clube kids (XP + badge de
   * comunidade). Só na APROVAÇÃO (rejeitado não rende). Best-effort, fire-and-forget: um
   * erro aqui NUNCA derruba a moderação. Idempotente no members (ledger por `contentId`).
   */
  private async rewardOnApprove(kind: 'thread' | 'comment', contentId: string): Promise<void> {
    if (!this.community || !this.members) return
    try {
      const author =
        kind === 'thread'
          ? await this.threads.findThreadById(contentId)
          : await this.resolveCommentAuthor(contentId)
      // TÓPICO de vitrine não recompensa aqui (a publicação já rende `course_showcased`).
      if (!author?.authorAccountId) return
      if (kind === 'thread' && author.isShowcase) return
      const audience = await this.audienceForChannel(author.channelId)
      if (!audience) return
      // COMENTÁRIO num post de vitrine = comentar no MURAL → marco `mural_comment`
      // (missão universal). Comentário no fórum do Clube (ou tópico) → `clube_*` (gated).
      if (kind === 'comment' && author.isShowcase) {
        void this.members.notifyMuralComment({
          userId: author.authorId,
          accountId: author.authorAccountId,
          audience,
          commentId: contentId,
        })
        return
      }
      void this.members.notifyClubContribution({
        userId: author.authorId,
        accountId: author.authorAccountId,
        audience,
        kind,
        contentId,
      })
    } catch {
      // best-effort: a decisão de moderação já foi aplicada; a recompensa é eventual.
    }
  }

  /**
   * Canal de RETORNO: ao ESCONDER/RECUSAR um jogo do Mural COM um motivo, avisa a
   * criança (mensagem `teacher` numa conversa `mural_publication` no members). Só p/
   * posts de VITRINE kids com conta responsável; sem `reason` = silencioso (o
   * comportamento antigo). Best-effort, fire-and-forget — NUNCA derruba a moderação.
   */
  private async maybeNotifyModerationReason(
    threadId: string,
    reason: string | null | undefined,
    moderatorName: string | null | undefined,
  ): Promise<void> {
    if (!reason?.trim() || !this.members) return
    try {
      const thread = await this.threads.findThreadById(threadId)
      // Só posts de VITRINE (Mural) kids: o contexto é `mural_publication`. A conversa é
      // keyada pelo `authorId` (perfil) — a conta responsável é só snapshot (pode faltar
      // em vitrine; o post de vitrine não guarda `authorAccountId`).
      if (!thread?.isShowcase) return
      const audience = await this.audienceForChannel(thread.channelId)
      if (!audience) return
      void this.members.notifyMuralModerationMessage({
        userId: thread.authorId,
        accountId: thread.authorAccountId,
        audience,
        contextRef: thread.id,
        reason: reason.trim(),
        moderatorName: moderatorName ?? null,
        title: thread.title,
      })
    } catch {
      // best-effort: a decisão de moderação já foi aplicada; o recado é eventual.
    }
  }

  /** Autor + canal + se é MURAL de um comentário (via o tópico-pai) — p/ a recompensa. */
  private async resolveCommentAuthor(commentId: string): Promise<{
    authorId: string
    authorAccountId: string | null
    channelId: string
    isShowcase: boolean
  } | null> {
    const comment = await this.threads.findCommentById(commentId)
    if (!comment) return null
    const thread = await this.threads.findThreadById(comment.threadId)
    if (!thread) return null
    return {
      authorId: comment.authorId,
      authorAccountId: comment.authorAccountId,
      channelId: thread.channelId,
      // O comentário HERDA a natureza do tópico-pai: vitrine (Mural) → mural_comment;
      // fórum (Clube) → clube_comment. Antes era `false` fixo (tudo virava clube).
      isShowcase: thread.isShowcase,
    }
  }

  // ── Fila de aprovação ──────────────────────────────────────────────────────
  async listPending(opts: {
    spaceId?: string
    audience?: 'adult' | 'kids'
    limit: number
    offset: number
  }): Promise<{ items: PendingItemView[]; total: number; limit: number; offset: number }> {
    const { items, total } = await this.mod.listPending(opts)
    const { threadAttachments, commentAttachments } = await this.loadModerationAttachments(items)
    return {
      items: items.map((item) => toPendingItemView(item, threadAttachments, commentAttachments)),
      total,
      limit: opts.limit,
      offset: opts.offset,
    }
  }

  async approveThread(moderatorId: string, id: string): Promise<{ ok: true }> {
    this.assertThreadTransition(
      await this.threads.setThreadStatus(id, 'visible', ['pending'], this.clock(), true),
    )
    await this.log('approve', moderatorId, id)
    await this.rewardOnApprove('thread', id)
    return { ok: true }
  }

  async rejectThread(
    moderatorId: string,
    id: string,
    reason?: string | null,
    moderatorName?: string | null,
  ): Promise<{ ok: true }> {
    this.assertThreadTransition(
      await this.threads.setThreadStatus(id, 'rejected', ['pending', 'visible'], this.clock()),
    )
    await this.log('reject', moderatorId, id)
    await this.afterRemoval('thread', id, moderatorId, reason)
    await this.maybeNotifyModerationReason(id, reason, moderatorName)
    return { ok: true }
  }

  async approveComment(moderatorId: string, id: string): Promise<{ ok: true }> {
    this.assertCommentTransition(
      await this.threads.setCommentStatus(id, 'visible', ['pending'], this.clock()),
    )
    await this.log('approve', moderatorId, id)
    await this.rewardOnApprove('comment', id)
    return { ok: true }
  }

  async rejectComment(
    moderatorId: string,
    id: string,
    reason?: string | null,
  ): Promise<{ ok: true }> {
    this.assertCommentTransition(
      await this.threads.setCommentStatus(id, 'rejected', ['pending'], this.clock()),
    )
    await this.log('reject', moderatorId, id)
    await this.afterRemoval('comment', id, moderatorId, reason)
    return { ok: true }
  }

  // ── Ocultar / apagar ───────────────────────────────────────────────────────
  async hideThread(
    moderatorId: string,
    id: string,
    reason?: string | null,
    moderatorName?: string | null,
  ): Promise<{ ok: true }> {
    this.assertThreadTransition(
      await this.threads.setThreadStatus(id, 'hidden', ['visible'], this.clock()),
    )
    await this.log('hide', moderatorId, id)
    await this.afterRemoval('thread', id, moderatorId, reason)
    await this.maybeNotifyModerationReason(id, reason, moderatorName)
    return { ok: true }
  }

  async deleteThread(
    moderatorId: string,
    id: string,
    reason?: string | null,
  ): Promise<{ ok: true }> {
    // Captura os campos de vitrine ANTES de apagar (o delete é soft/status, a linha
    // permanece; mas ler antes deixa o fluxo explícito — hide, reversível, NÃO limpa).
    const thread = await this.threads.findThreadById(id)
    this.assertThreadTransition(
      await this.threads.setThreadStatus(
        id,
        'deleted',
        ['pending', 'visible', 'hidden', 'rejected'],
        this.clock(),
      ),
    )
    await this.log('delete', moderatorId, id)
    await this.afterRemoval('thread', id, moderatorId, reason, true)
    // Post de vitrine apagado (terminal) → some com os artefatos R2 do jogo (snapshot
    // jogável no R2 privado + a capa no R2 público, que seguiria buscável pela URL).
    // FIRE-AND-FORGET best-effort: o gateway NUNCA lança e a moderação já foi aplicada.
    if (thread?.isShowcase && thread.playId) {
      const audience = await this.audienceForChannel(thread.channelId)
      void this.studioBff.cleanupShowcaseArtifacts({
        authorId: thread.authorId,
        ...(audience === 'adult' ? { audience } : {}),
        playId: thread.playId,
        coverUrl: thread.coverImageUrl,
      })
    }
    return { ok: true }
  }

  async hideComment(
    moderatorId: string,
    id: string,
    reason?: string | null,
  ): Promise<{ ok: true }> {
    this.assertCommentTransition(
      await this.threads.setCommentStatus(id, 'hidden', ['visible'], this.clock()),
    )
    await this.log('hide', moderatorId, id)
    await this.afterRemoval('comment', id, moderatorId, reason)
    return { ok: true }
  }

  async deleteComment(
    moderatorId: string,
    id: string,
    reason?: string | null,
  ): Promise<{ ok: true }> {
    this.assertCommentTransition(
      await this.threads.setCommentStatus(
        id,
        'deleted',
        ['pending', 'visible', 'hidden', 'rejected'],
        this.clock(),
      ),
    )
    await this.log('delete', moderatorId, id)
    await this.afterRemoval('comment', id, moderatorId, reason, true)
    return { ok: true }
  }

  // ── A instituição tira do ar (Famílias e Escolas, lote 17, regra adotada 68) ──

  /**
   * O mesmo esconder da equipe (`visible` → `hidden`, motivo, denúncias fechadas, trilha em
   * `moderation_actions`), com `moderation_source = 'instituicao'`. Só no mural daquela
   * instituição (fora dele, 404: não revela). NÃO manda o recado à criança (as conversas da
   * instituição são do lote 20, e na clínica o profissional nunca fala com a criança). Apagar e
   * aprovar continuam da equipe.
   */
  async hideThreadAsInstitution(
    moderator: InstitutionModerator,
    id: string,
    reason?: string | null,
  ): Promise<{ ok: true }> {
    const thread = await this.threads.findThreadById(id)
    if (!thread || !(await this.inInstitutionWall(thread.channelId, moderator)))
      throw new ThreadNotFoundError()
    this.assertThreadTransition(
      await this.threads.setThreadStatus(id, 'hidden', ['visible'], this.clock(), false, {
        kind: 'institution',
        institutionId: moderator.institutionId,
        institutionKind: moderator.kind,
        channelId: thread.channelId,
      }),
    )
    await this.log('hide', moderator.userId, id)
    await this.afterRemoval('thread', id, moderator.userId, reason, false, 'instituicao')
    return { ok: true }
  }

  async hideCommentAsInstitution(
    moderator: InstitutionModerator,
    id: string,
    reason?: string | null,
  ): Promise<{ ok: true }> {
    const comment = await this.threads.findCommentById(id)
    const thread = comment ? await this.threads.findThreadById(comment.threadId) : null
    if (!thread || !(await this.inInstitutionWall(thread.channelId, moderator)))
      throw new CommentNotFoundError()
    this.assertCommentTransition(
      await this.threads.setCommentStatus(id, 'hidden', ['visible'], this.clock(), {
        kind: 'institution',
        institutionId: moderator.institutionId,
        institutionKind: moderator.kind,
        channelId: thread.channelId,
      }),
    )
    await this.log('hide', moderator.userId, id)
    await this.afterRemoval('comment', id, moderator.userId, reason, false, 'instituicao')
    return { ok: true }
  }

  /** O canal é do servidor daquela instituição (e do mesmo tipo do vínculo)? */
  private async inInstitutionWall(channelId: string, moderator: InstitutionModerator) {
    const space = await this.community?.findSpaceByChannelId(channelId)
    return (
      space?.institution?.id === moderator.institutionId.toLowerCase() &&
      space.institution.kind === moderator.kind
    )
  }

  // ── Recursos de quem teve a publicação tirada do ar (Famílias e Escolas, lote 7) ──
  async listAppeals(opts: {
    status?: AppealStatus
    audience?: 'adult' | 'kids'
    spaceId?: string
    limit: number
    offset: number
  }): Promise<{ items: AppealView[]; total: number; limit: number; offset: number }> {
    const { items, total } = await this.mod.listAppeals(opts)
    return { items: items.map(toAppealView), total, limit: opts.limit, offset: opts.offset }
  }

  /**
   * Aceitar volta a publicação ao ar (escondida ou recusada → visível); negar é final. Post de
   * vitrine recusado não volta: a recusa já aposentou o jogo publicado.
   */
  async resolveAppeal(
    moderatorId: string,
    id: string,
    action: 'accept' | 'deny',
    note?: string | null,
  ): Promise<{ ok: true }> {
    const appeal = await this.mod.findAppealById(id)
    if (appeal?.status !== 'open') throw new AppealNotFoundError()
    const now = this.clock()
    // Recusado antes de publicar volta como uma aprovação: sobe na lista e recebe a recompensa.
    let neverPublished = false
    if (action === 'accept') {
      const current =
        appeal.targetType === 'thread'
          ? await this.threads.findThreadById(appeal.targetId)
          : await this.threads.findCommentById(appeal.targetId)
      if (!current || (current.status !== 'hidden' && current.status !== 'rejected'))
        throw new AppealNotAllowedError()
      if ('isShowcase' in current && current.isShowcase && current.status === 'rejected')
        throw new AppealNotAllowedError()
      // Lote 17: o comentário escondido pela troca de mural do post nunca volta ao ar.
      if ('hiddenByMove' in current && current.hiddenByMove) throw new AppealNotAllowedError()
      neverPublished = current.status === 'rejected'
    }
    // O pedido é reservado ANTES de o conteúdo mudar (condicional em `open`): duas decisões quase
    // juntas nunca deixam a publicação no ar com o pedido negado.
    const decided = await this.mod.resolveAppeal(
      id,
      action === 'accept' ? 'accepted' : 'denied',
      moderatorId,
      normalizeModerationNote(note),
      now,
    )
    if (!decided) throw new AppealNotFoundError()
    if (action === 'accept') {
      const outcome =
        appeal.targetType === 'thread'
          ? await this.threads.setThreadStatus(
              appeal.targetId,
              'visible',
              ['hidden', 'rejected'],
              now,
              neverPublished,
              { kind: 'space', spaceId: appeal.spaceId },
            )
          : await this.threads.setCommentStatus(
              appeal.targetId,
              'visible',
              ['hidden', 'rejected'],
              now,
              { kind: 'space', spaceId: appeal.spaceId },
            )
      if (outcome !== 'updated') {
        // O conteúdo mudou entre a conferência e a decisão (foi apagado): o pedido fica negado.
        await this.mod.reviseAcceptedAppeal(
          id,
          'denied',
          'A publicação não pode mais voltar ao ar.',
        )
        if (appeal.targetType === 'thread') this.assertThreadTransition(outcome)
        else this.assertCommentTransition(outcome)
      }
      await this.log('approve', moderatorId, appeal.targetId)
      if (neverPublished) await this.rewardOnApprove(appeal.targetType, appeal.targetId)
    }
    return { ok: true }
  }

  /**
   * Depois de esconder, recusar ou apagar: grava no conteúdo a data e o motivo (o autor lê) e
   * fecha as denúncias abertas dele (quem denunciou vê o desfecho). Best-effort: a decisão já
   * valeu, e uma falha aqui não vira 500 para quem modera.
   */
  private async afterRemoval(
    target: ModeratableTarget,
    id: string,
    moderatorId: string,
    reason?: string | null,
    deleted = false,
    /** Quem tirou do ar (lote 17): a equipe (padrão) ou a instituição. */
    source: WallModerationSource = 'equipe',
  ): Promise<void> {
    const now = this.clock()
    try {
      await this.mod.recordContentModeration(
        target,
        id,
        normalizeModerationNote(reason),
        now,
        source,
      )
    } catch {
      // Sem o registro, o autor só não vê o motivo; o conteúdo já saiu do ar.
    }
    try {
      await this.mod.resolveOpenReportsForTarget(target, id, moderatorId, now)
    } catch {
      // As denúncias continuam abertas na fila da equipe, que pode fechá-las à mão.
    }
    // Apagado é final: um pedido de revisão aberto fecha negado (sem ficar preso na fila).
    if (deleted)
      try {
        await this.mod.closeOpenAppealForTarget(target, id, moderatorId, now)
      } catch {
        // O pedido segue na fila, e "Voltar ao ar" responde que a publicação não pode voltar.
      }
  }

  // ── Fixar / trancar ────────────────────────────────────────────────────────
  async setPinned(moderatorId: string, id: string, pinned: boolean): Promise<{ ok: true }> {
    if (!(await this.threads.setThreadPinned(id, pinned))) throw new ThreadNotFoundError()
    await this.log(pinned ? 'pin' : 'unpin', moderatorId, id)
    return { ok: true }
  }

  async setLocked(moderatorId: string, id: string, locked: boolean): Promise<{ ok: true }> {
    if (!(await this.threads.setThreadLocked(id, locked))) throw new ThreadNotFoundError()
    await this.log(locked ? 'lock' : 'unlock', moderatorId, id)
    return { ok: true }
  }

  // ── Denúncias ──────────────────────────────────────────────────────────────
  async listReports(opts: {
    spaceId?: string
    audience?: 'adult' | 'kids'
    status?: ReportStatus
    limit: number
    offset: number
  }): Promise<{ items: ReportView[]; total: number; limit: number; offset: number }> {
    const { items, total } = await this.mod.listReports(opts)
    const contents = items.flatMap((item) => (item.content ? [item.content] : []))
    const { threadAttachments, commentAttachments } = await this.loadModerationAttachments(contents)
    return {
      items: items.map((item) => toReportView(item, threadAttachments, commentAttachments)),
      total,
      limit: opts.limit,
      offset: opts.offset,
    }
  }

  async resolveReport(
    moderatorId: string,
    id: string,
    action: 'resolve' | 'dismiss',
  ): Promise<{ ok: true }> {
    const status: ReportStatus = action === 'resolve' ? 'resolved' : 'dismissed'
    if (!(await this.mod.resolveReport(id, status, moderatorId, this.clock()))) {
      throw new ReportNotFoundError()
    }
    return { ok: true }
  }

  // ── Silenciar / banir ──────────────────────────────────────────────────────
  async createMuteBan(
    moderatorId: string,
    kind: MuteBanKind,
    cmd: MuteBanCommand,
  ): Promise<MuteBanView> {
    const expiresAt = parseExpiresAt(cmd.expiresAt)
    const mb = await this.mod.createMuteBan({
      userId: cmd.userId,
      spaceId: cmd.spaceId,
      channelId: cmd.channelId ?? null,
      kind,
      expiresAt,
      reason: cmd.reason ?? null,
      createdBy: moderatorId,
      now: this.clock(),
    })
    await this.logActionBestEffort({
      kind,
      spaceId: cmd.spaceId,
      channelId: cmd.channelId ?? null,
      targetUserId: cmd.userId,
      targetId: null,
      moderatorId,
      reason: cmd.reason ?? null,
      expiresAt,
      now: this.clock(),
    })
    return toMuteBanView(mb)
  }

  async removeMuteBan(
    moderatorId: string,
    kind: MuteBanKind,
    userId: string,
    spaceId: string,
  ): Promise<{ ok: true }> {
    await this.mod.removeMuteBan(userId, spaceId, kind, this.clock())
    await this.logActionBestEffort({
      kind: kind === 'mute' ? 'unmute' : 'unban',
      spaceId,
      channelId: null,
      targetUserId: userId,
      targetId: null,
      moderatorId,
      reason: null,
      expiresAt: null,
      now: this.clock(),
    })
    return { ok: true }
  }

  async listMutesBans(spaceId: string): Promise<{ items: MuteBanView[] }> {
    const rows = await this.mod.listMutesBans(spaceId)
    return { items: rows.map(toMuteBanView) }
  }

  private async log(
    kind: 'approve' | 'reject' | 'hide' | 'delete' | 'pin' | 'unpin' | 'lock' | 'unlock',
    moderatorId: string,
    targetId: string,
  ): Promise<void> {
    await this.logActionBestEffort({
      kind,
      spaceId: null,
      channelId: null,
      targetUserId: null,
      targetId,
      moderatorId,
      reason: null,
      expiresAt: null,
      now: this.clock(),
    })
  }

  private assertThreadTransition(outcome: ContentTransitionOutcome): void {
    if (outcome === 'not_found') throw new ThreadNotFoundError()
    if (outcome === 'invalid_state') throw new InvalidModerationStateError()
  }

  private assertCommentTransition(outcome: ContentTransitionOutcome): void {
    if (outcome === 'not_found') throw new CommentNotFoundError()
    if (outcome === 'invalid_state') throw new InvalidModerationStateError()
  }

  private async logActionBestEffort(input: ModerationActionInput): Promise<void> {
    try {
      await this.mod.logAction(input)
    } catch {
      // A decisão de moderação já foi aplicada. Auditoria é best-effort neste
      // serviço; não transforme sucesso operacional em 500 para o operador.
    }
  }

  /** Carrega anexos do alvo e do contexto em duas consultas, independentemente da fila. */
  private async loadModerationAttachments(
    items: Array<{
      type: 'thread' | 'comment'
      id: string
      context: {
        thread: { id: string } | null
        replyTo: { id: string } | null
      }
    }>,
  ) {
    const threadIds = new Set<string>()
    const commentIds = new Set<string>()
    for (const item of items) {
      const targetIds = item.type === 'thread' ? threadIds : commentIds
      targetIds.add(item.id)
      if (item.context.thread) threadIds.add(item.context.thread.id)
      if (item.context.replyTo) commentIds.add(item.context.replyTo.id)
    }
    const [threadAttachments, commentAttachments] = await Promise.all([
      this.attachments.listByThreadIds([...threadIds]),
      this.attachments.listByCommentIds([...commentIds]),
    ])
    return { threadAttachments, commentAttachments }
  }
}

/** O motivo ou a nota da equipe: aparado, até 1000 caracteres; vazio vira `null`. */
export function normalizeModerationNote(value?: string | null): string | null {
  const text = value?.trim()
  return text ? text.slice(0, 1000) : null
}

/** Recurso na fila da equipe (Famílias e Escolas, lote 7). */
export interface AppealView {
  authorKind: 'adult_account' | 'learner_profile' | 'unknown'
  id: string
  targetType: ModeratableTarget
  targetId: string
  spaceId: string
  audience: 'adult' | 'kids'
  authorId: string
  authorAccountId: string | null
  authorDisplayName: string | null
  message: string
  status: AppealStatus
  resolvedAt: string | null
  resolutionNote: string | null
  createdAt: string
  moderationReason: string | null
  moderatedAt: string | null
  /** Quem tirou do ar (lote 17): `equipe` ou o tipo da instituição dona do mural. */
  removedBy: WallRemovedBy
  content: {
    status: string
    title: string | null
    body: string
    spaceName: string
    channelName: string
  } | null
}

function toAppealView(a: AppealRecord): AppealView {
  return {
    id: a.id,
    targetType: a.targetType,
    targetId: a.targetId,
    spaceId: a.spaceId,
    audience: a.spaceAudience,
    authorId: a.authorId,
    authorKind: a.authorSubject?.subjectKind ?? 'unknown',
    authorAccountId: null,
    authorDisplayName: a.authorDisplayName,
    message: a.message,
    status: a.status,
    resolvedAt: a.resolvedAt?.toISOString() ?? null,
    resolutionNote: a.resolutionNote,
    createdAt: a.createdAt.toISOString(),
    moderationReason: a.moderationReason,
    moderatedAt: a.moderatedAt?.toISOString() ?? null,
    removedBy: a.removedBy,
    content: a.content
      ? {
          status: a.content.status,
          title: a.content.title,
          body: a.content.body,
          spaceName: a.content.context.spaceName,
          channelName: a.content.context.channelName,
        }
      : null,
  }
}
