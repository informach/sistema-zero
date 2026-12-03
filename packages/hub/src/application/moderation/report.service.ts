import { requireHubGeneralActor } from '../access/general-actor'
import { hubSubjectSnapshot } from '../../domain/identity/hub-general-context'
import {
  AccessDeniedError,
  ChannelNotFoundError,
  ThreadNotFoundError,
} from '../../domain/hub-errors'
import type { CommunityReadRepository } from '../../domain/ports/community-read-repository.port'
import type {
  ModeratableTarget,
  ModerationRepository,
} from '../../domain/ports/moderation-repository.port'
import type { ThreadRepository } from '../../domain/ports/thread-repository.port'
import type { AccessResolutionService, Actor } from '../access/access-resolution.service'

/** Denúncia de conteúdo pelo aluno (alimenta a fila de denúncias do admin). */
export class ReportService {
  constructor(
    private readonly read: CommunityReadRepository,
    private readonly access: AccessResolutionService,
    private readonly threads: ThreadRepository,
    private readonly mod: ModerationRepository,
    private readonly clock: () => Date,
  ) {}

  async report(
    actor: Actor,
    target: ModeratableTarget,
    targetId: string,
    reason: string,
  ): Promise<{ ok: true }> {
    const context=requireHubGeneralActor(actor)
    const space = await this.resolveSpaceWithAccess(actor, target, targetId)
    await this.mod.createReport({
      targetType: target,
      targetId,
      spaceId: space.id,
      expectedChannelId: space.channelId,
      spaceAudience: space.audience,
      reporterId: actor.userId,
      reporterAccountId:hubSubjectSnapshot(context).creatorAccountSnapshotId,
      context,
      reporterDisplayName: actor.displayName,
      reason,
      now: this.clock(),
    })
    return { ok: true }
  }

  /** Resolve o servidor do alvo, garantindo acesso ao canal e visibilidade do alvo. */
  private async resolveSpaceWithAccess(
    actor: Actor,
    target: ModeratableTarget,
    targetId: string,
  ): Promise<{ id: string; audience: 'adult' | 'kids'; channelId: string }> {
    const { channelId, authorIds } =
      target === 'thread' ? await this.threadTarget(actor,targetId) : await this.commentTarget(actor,targetId)
    const channel = await this.read.findActiveChannelById(channelId)
    if (!channel) throw new ChannelNotFoundError()
    const space = await this.read.findActiveSpaceById(channel.spaceId)
    if (!space) throw new ChannelNotFoundError()
    if (!(await this.access.canAccessChannel(actor, space, channel))) throw new AccessDeniedError()
    // Clínica (lote 17): o conteúdo de quem deixou de participar não existe para os outros.
    for (const authorId of authorIds)
      if (!(await this.access.isAuthorVisible(actor, space, authorId)))
        throw new ThreadNotFoundError()
    return { id: space.id, audience: space.audience, channelId }
  }

  private async threadTarget(actor:Actor,id: string) {
    const thread = await this.requireThread(actor,id)
    return { channelId: thread.channelId, authorIds: [thread.authorId] }
  }

  private async commentTarget(actor:Actor,commentId: string) {
    const comment = await this.threads.findCommentById(commentId,requireHubGeneralActor(actor))
    if (!comment) throw new ThreadNotFoundError()
    const thread = await this.requireThread(actor,comment.threadId)
    return { channelId: thread.channelId, authorIds: [thread.authorId, comment.authorId] }
  }

  private async requireThread(actor:Actor,id: string) {
    const thread = await this.threads.findThreadById(id,requireHubGeneralActor(actor))
    if (!thread) throw new ThreadNotFoundError()
    return thread
  }
}
