import { requireHubGeneralActor, ownsGeneralContent } from '../access/general-actor'
import { hubSubjectSnapshot } from '../../domain/identity/hub-general-context'
import type { WallRemovedBy } from '@sistemazero/core/institutions'
import {
  AppealExistsError,
  AppealNotAllowedError,
  ChannelNotFoundError,
  CommentNotFoundError,
  ThreadNotFoundError,
} from '../../domain/hub-errors'
import type { CommunityReadRepository } from '../../domain/ports/community-read-repository.port'
import type {
  AppealStatus,
  AuthorModeratedRow,
  ModeratableTarget,
  ModerationRepository,
  ReporterReportRow,
} from '../../domain/ports/moderation-repository.port'
import type { ThreadRepository } from '../../domain/ports/thread-repository.port'
import { ValidationError } from '../../domain/shared/errors'
import type { ContentStatus } from '../../domain/thread/thread'
import type { Actor } from '../access/access-resolution.service'

/** Quantos itens de cada lista a pessoa vê (os mais recentes). */
const MY_MODERATION_LIMIT = 20
const EXCERPT_CHARS = 140

/**
 * O desfecho de uma denúncia para quem a fez: `open` (a equipe ainda está olhando), `removed`
 * (tirado do ar), `handled` (a equipe cuidou sem tirar do ar) e `kept` (não vai contra as regras).
 */
export type ReportOutcome = 'open' | 'removed' | 'handled' | 'kept'

export interface MyReportView {
  id: string
  targetType: ModeratableTarget
  /** As palavras de quem denunciou (nunca o conteúdo de outra pessoa). */
  reason: string
  createdAt: string
  resolvedAt: string | null
  outcome: ReportOutcome
}

export interface MyModeratedView {
  targetType: ModeratableTarget
  targetId: string
  /** Estado de agora (volta a `visible` quando o pedido de revisão é aceito). */
  status: ContentStatus
  excerpt: string
  reason: string | null
  moderatedAt: string
  /**
   * Quem tirou do ar (lote 17): `equipe` (a tela mantém o texto de hoje) ou o tipo da instituição
   * dona do mural ("A escola tirou do ar.", pela frase do core).
   */
  removedBy: WallRemovedBy
  canAppeal: boolean
  appeal: {
    status: AppealStatus
    createdAt: string
    resolvedAt: string | null
    note: string | null
  } | null
}

export interface MyModerationView {
  /** Avisos novos desde a última vez que a pessoa abriu (desfechos, remoções e decisões). */
  unseen: number
  reports: MyReportView[]
  removed: MyModeratedView[]
}

const REMOVED: ReadonlySet<ContentStatus | null> = new Set(['hidden', 'rejected', 'deleted', null])

export function reportOutcome(
  row: Pick<ReporterReportRow, 'status' | 'contentStatus'> &
    Partial<Pick<ReporterReportRow, 'outcome'>>,
): ReportOutcome {
  if (row.status === 'open') return 'open'
  if (row.outcome) return row.outcome
  if (row.status === 'dismissed') return 'kept'
  return REMOVED.has(row.contentStatus) ? 'removed' : 'handled'
}

/** Só escondida ou recusada (post de vitrine recusado não volta: o jogo já foi aposentado). */
export function canAppealModerated(
  row: Pick<AuthorModeratedRow, 'status' | 'isShowcase' | 'appeal'> & { hiddenByMove?: boolean },
) {
  if (row.appeal || row.hiddenByMove) return false
  return row.status === 'hidden' || (row.status === 'rejected' && !row.isShowcase)
}

function excerptOf(title: string | null, body: string): string {
  const text = (title?.trim() || body.replace(/\s+/g, ' ').trim()).slice(0, EXCERPT_CHARS)
  return text
}

/**
 * Retorno da moderação para quem aprende (Famílias e Escolas, lote 7; ECA Digital): as próprias
 * denúncias com o desfecho, as próprias publicações que a equipe tirou do ar (com o motivo) e o
 * pedido de revisão. Tudo é do PRÓPRIO ator (`actor.userId`): nunca o conteúdo de outra pessoa.
 */
export class ModerationFeedbackService {
  constructor(
    private readonly read: CommunityReadRepository,
    private readonly threads: ThreadRepository,
    private readonly mod: ModerationRepository,
    private readonly clock: () => Date,
  ) {}

  async myModeration(actor: Actor): Promise<MyModerationView> {
    const context=requireHubGeneralActor(actor)
    const [reportRows, moderatedRows, seenAt] = await Promise.all([
      this.mod.listReportsByReporter(actor.userId,MY_MODERATION_LIMIT,context),
      this.mod.listModeratedByAuthor(actor.userId,MY_MODERATION_LIMIT,context),
      this.mod.getModerationSeenAt(actor.userId,context),
    ])
    const after = (at: Date | null | undefined) => Boolean(at && (!seenAt || at > seenAt))
    let unseen = 0
    const reports = reportRows.map((row): MyReportView => {
      if (row.status !== 'open' && after(row.resolvedAt)) unseen++
      return {
        id: row.id,
        targetType: row.targetType,
        reason: row.reason,
        createdAt: row.createdAt.toISOString(),
        resolvedAt: row.resolvedAt?.toISOString() ?? null,
        outcome: reportOutcome(row),
      }
    })
    const removed = moderatedRows.map((row): MyModeratedView => {
      if (after(row.moderatedAt)) unseen++
      if (row.appeal && row.appeal.status !== 'open' && after(row.appeal.resolvedAt)) unseen++
      return {
        targetType: row.targetType,
        targetId: row.targetId,
        status: row.status,
        excerpt: excerptOf(row.title, row.body),
        reason: row.moderationReason,
        moderatedAt: row.moderatedAt.toISOString(),
        removedBy: row.removedBy,
        canAppeal: canAppealModerated(row),
        appeal: row.appeal
          ? {
              status: row.appeal.status,
              createdAt: row.appeal.createdAt.toISOString(),
              resolvedAt: row.appeal.resolvedAt?.toISOString() ?? null,
              note: row.appeal.resolutionNote,
            }
          : null,
      }
    })
    context.assertCurrent()
    return { unseen, reports, removed }
  }

  async markSeen(actor: Actor): Promise<{ ok: true }> {
    await this.mod.markModerationSeen(actor.userId,this.clock(),requireHubGeneralActor(actor))
    return { ok: true }
  }

  /** Pedido de revisão do autor: um por publicação, só escondida ou recusada. */
  async appeal(
    actor: Actor,
    target: ModeratableTarget,
    id: string,
    message: string,
  ): Promise<{ ok: true }> {
    const context=requireHubGeneralActor(actor)
    const text = message.trim()
    if (!text) throw new ValidationError('Conte por que a publicação deveria voltar.')
    let channelId: string
    if (target === 'thread') {
      const thread = await this.threads.findThreadById(id,requireHubGeneralActor(actor))
      // Publicação de outra pessoa responde como inexistente (não confirma o que existe).
      if (!thread || !ownsGeneralContent(actor,thread)) throw new ThreadNotFoundError()
      if (
        !canAppealModerated({ status: thread.status, isShowcase: thread.isShowcase, appeal: null })
      )
        throw new AppealNotAllowedError()
      channelId = thread.channelId
    } else {
      const comment = await this.threads.findCommentById(id,requireHubGeneralActor(actor))
      if (!comment || !ownsGeneralContent(actor,comment)) throw new CommentNotFoundError()
      // O comentário escondido pela troca de mural (lote 17) não volta: voltar ao ar o poria no
      // mural novo do post, onde quem o escreveu pode não estar.
      if ((comment.status !== 'hidden' && comment.status !== 'rejected') || comment.hiddenByMove)
        throw new AppealNotAllowedError()
      const thread = await this.threads.findThreadById(comment.threadId,requireHubGeneralActor(actor))
      if (!thread) throw new CommentNotFoundError()
      channelId = thread.channelId
    }
    const channel = await this.read.findActiveChannelById(channelId)
    const space = channel ? await this.read.findActiveSpaceById(channel.spaceId) : null
    if (!channel || !space) throw new ChannelNotFoundError()
    const created = await this.mod.createAppeal({
      targetType: target,
      targetId: id,
      spaceId: space.id,
      spaceAudience: space.audience,
      authorId: actor.userId,
      authorAccountId:hubSubjectSnapshot(context).creatorAccountSnapshotId,
      context,
      authorDisplayName: actor.displayName,
      message: text.slice(0, 1000),
      now: this.clock(),
    })
    if (!created) throw new AppealExistsError()
    return { ok: true }
  }
}
