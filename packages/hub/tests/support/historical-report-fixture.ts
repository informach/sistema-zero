import { resolveActor } from '../../src/interfaces/http/auth'
import type { buildApp } from '../helpers'

/** Só histórico anterior ao canal protegido; nenhum POST público gera esses registros. */
export async function historicalReport(
  ctx: ReturnType<typeof buildApp>,
  threadId: string,
  headers: Record<string, string>,
  reason: string,
) {
  const thread = await ctx.threadRepo.findThreadById(threadId)
  const channel = thread ? await ctx.repo.findChannelById(thread.channelId) : null
  const space = channel ? await ctx.repo.findSpaceById(channel.spaceId) : null
  if (!thread || !channel || !space) throw new Error('Fixture histórica sem alvo real.')
  const actor = await ctx.actors.resolve(resolveActor(headers))
  await ctx.moderationRepo.createReport({
    context: actor.currentIdentity,
    targetType: 'thread',
    targetId: threadId,
    spaceId: space.id,
    spaceAudience: space.audience,
    reporterId: actor.userId,
    reporterAccountId: headers['x-auth-account-id'] ?? null,
    reporterDisplayName: headers['x-auth-user-name'] ?? null,
    reason,
    now: new Date(),
  })
}
