import { and, eq, gt, isNull, or } from 'drizzle-orm'
import { ChannelNotFoundError, UserBannedError, UserMutedError } from '../../../domain/hub-errors'
import type { HubActorIdentityContext } from '../../../domain/identity/hub-actor-identity'
import { HubSubjectClassificationRequiredError } from '../../../domain/identity/hub-general-context'
import type { GeneralHubWork } from './general-subject-context'
import { channels, mutesBans } from './schema'

/** O caller conserva a trava do sujeito até o efeito: aplicar restrição e participar não se intercalam. */
export async function readActiveGeneralRestriction(
  scope: GeneralHubWork,
  spaceId: string,
  channelId: string,
  at: Date,
) {
  await scope.budget()
  const rows = await scope.tx
    .select()
    .from(mutesBans)
    .where(
      and(
        eq(mutesBans.userId, scope.subject.subjectId),
        eq(mutesBans.spaceId, spaceId),
        or(isNull(mutesBans.channelId), eq(mutesBans.channelId, channelId)),
        or(isNull(mutesBans.expiresAt), gt(mutesBans.expiresAt, at)),
      ),
    )
  if (rows.some((row) => row.subjectKind === null))
    throw new HubSubjectClassificationRequiredError()
  const known = rows.filter((row) => row.subjectKind === scope.subject.subjectKind)
  if (
    known.some(
      (row) =>
        row.creatorAccountSnapshotId !== scope.subject.creatorAccountSnapshotId ||
        row.subjectCreatedAt !== scope.subject.subjectCreatedAt,
    )
  )
    throw new HubSubjectClassificationRequiredError()
  return known.find((row) => row.kind === 'ban') ?? known[0] ?? null
}
export async function assertGeneralParticipation(
  scope: GeneralHubWork,
  current: HubActorIdentityContext,
  channelId: string,
  mode: 'post' | 'react',
) {
  current.assertCurrent()
  if (
    current.kind === 'adult_account' &&
    ['admin', 'superadmin', 'staff'].includes(current.currentRole)
  )
    return
  await scope.budget()
  const [channel] = await scope.tx
    .select({ spaceId: channels.spaceId })
    .from(channels)
    .where(eq(channels.id, channelId))
    .limit(1)
  if (!channel) throw new ChannelNotFoundError()
  const restriction = await readActiveGeneralRestriction(
    scope,
    channel.spaceId,
    channelId,
    new Date(scope.assertCurrent()),
  )
  if (restriction?.kind === 'ban') throw new UserBannedError()
  if (mode === 'post' && restriction?.kind === 'mute') throw new UserMutedError()
}
