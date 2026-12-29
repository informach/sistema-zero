import {
  AccessDeniedError,
  ChannelNotFoundError,
  EmojiNotAllowedError,
  ThreadNotFoundError,
  UserBannedError,
} from '../../domain/hub-errors'
import type { CommunityReadRepository } from '../../domain/ports/community-read-repository.port'
import type { ModerationRepository } from '../../domain/ports/moderation-repository.port'
import type {
  ReactionRepository,
  ReactionTarget,
} from '../../domain/ports/reaction-repository.port'
import type { ThreadRepository } from '../../domain/ports/thread-repository.port'
import { isAdultForumSpace, isAllowedEmoji } from '../../domain/reactions/emoji'
import type { Space } from '../../domain/space/space'
import type { AccessResolutionService, Actor } from '../access/access-resolution.service'
import { ownsGeneralContent, requireHubGeneralActor } from '../access/general-actor'

/**
 * Reações (emoji) em tópicos e comentários. SEM moderação (reagir é livre, inclusive
 * para crianças — mas a vitrine kids limita os emojis à allowlist). Toggle idempotente.
 */
export class ReactionService {
  constructor(
    private readonly read: CommunityReadRepository,
    private readonly access: AccessResolutionService,
    private readonly threads: ThreadRepository,
    private readonly reactions: ReactionRepository,
    private readonly moderation: ModerationRepository,
    private readonly clock: () => Date,
  ) {}

  async react(
    actor: Actor,
    target: ReactionTarget,
    targetId: string,
    emoji: string,
  ): Promise<{ ok: true }> {
    const context = requireHubGeneralActor(actor)
    const { space, channelId } = await this.requireTargetVisible(actor, target, targetId)
    if (!(await this.access.canInteractSpace(actor, space))) throw new AccessDeniedError()
    // Banido não participa (silenciado ainda pode reagir). Escopo: este canal.
    if (!actor.privileged) {
      const mb = await this.moderation.findActiveForUser(
        actor.userId,
        space.id,
        channelId,
        this.clock(),
        context,
      )
      if (mb?.kind === 'ban') throw new UserBannedError()
    }
    // Fórum adulto (lote 5): só as reações curadas do core; o Mural adulto e o Kids não mudam.
    if (!isAllowedEmoji(emoji, space.audience, space.slug))
      throw new EmojiNotAllowedError(
        isAdultForumSpace(space.slug) ? 'Esta reação não existe na Comunidade.' : undefined,
      )
    await this.reactions.add(
      target,
      targetId,
      actor.userId,
      emoji.trim(),
      this.clock(),
      {
        kind: 'channel',
        channelId,
      },
      context,
    )
    return { ok: true }
  }

  async unreact(
    actor: Actor,
    target: ReactionTarget,
    targetId: string,
    emoji: string,
  ): Promise<{ ok: true }> {
    const context = requireHubGeneralActor(actor)
    const { space, channelId } = await this.requireTargetVisible(actor, target, targetId)
    if (!(await this.access.canInteractSpace(actor, space))) throw new AccessDeniedError()
    await this.reactions.remove(
      target,
      targetId,
      actor.userId,
      emoji.trim(),
      {
        kind: 'channel',
        channelId,
      },
      context,
    )
    return { ok: true }
  }

  /** Resolve o servidor/canal do alvo, garante acesso e que o ator VÊ o alvo. */
  private async requireTargetVisible(
    actor: Actor,
    target: ReactionTarget,
    targetId: string,
  ): Promise<{ space: Space; channelId: string }> {
    if (target === 'thread') {
      const thread = await this.threads.findThreadById(targetId, requireHubGeneralActor(actor))
      if (!thread) throw new ThreadNotFoundError()
      const space = await this.requireChannelAccess(actor, thread.channelId)
      if (!(await this.access.threadInAudience(actor, space, thread)))
        throw new ThreadNotFoundError()
      this.assertContentVisible(actor, thread.status, ownsGeneralContent(actor, thread))
      await this.assertAuthorsVisible(actor, space, [thread.authorId])
      return { space, channelId: thread.channelId }
    }
    const comment = await this.threads.findCommentById(targetId, requireHubGeneralActor(actor))
    if (!comment) throw new ThreadNotFoundError()
    const thread = await this.threads.findThreadById(
      comment.threadId,
      requireHubGeneralActor(actor),
    )
    if (!thread) throw new ThreadNotFoundError()
    const space = await this.requireChannelAccess(actor, thread.channelId)
    if (!(await this.access.threadInAudience(actor, space, thread))) throw new ThreadNotFoundError()
    this.assertContentVisible(actor, comment.status, ownsGeneralContent(actor, comment))
    await this.assertAuthorsVisible(actor, space, [thread.authorId, comment.authorId])
    return { space, channelId: thread.channelId }
  }

  /** Clínica (lote 17): o conteúdo de quem deixou de participar some da vista (e das reações). */
  private async assertAuthorsVisible(actor: Actor, space: Space, authorIds: string[]) {
    for (const authorId of authorIds)
      if (!(await this.access.isAuthorVisible(actor, space, authorId)))
        throw new ThreadNotFoundError()
  }

  private async requireChannelAccess(actor: Actor, channelId: string): Promise<Space> {
    const channel = await this.read.findActiveChannelById(channelId)
    if (!channel) throw new ChannelNotFoundError()
    const space = await this.read.findActiveSpaceById(channel.spaceId)
    if (!space) throw new ChannelNotFoundError()
    if (!(await this.access.canAccessChannel(actor, space, channel))) throw new AccessDeniedError()
    return space
  }

  private assertContentVisible(actor: Actor, status: string, owned: boolean): void {
    const visible = status === 'visible' || (status === 'pending' && (owned || actor.privileged))
    if (!visible) throw new ThreadNotFoundError()
  }
}
