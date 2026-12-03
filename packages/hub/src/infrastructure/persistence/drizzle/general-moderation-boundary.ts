import { eq, type SQL, sql } from 'drizzle-orm'
import { ThreadNotFoundError } from '../../../domain/hub-errors'
import { HubInstitutionAuthorityUnavailableError } from '../../../domain/identity/hub-general-context'
import type { GeneralHubWork } from './general-subject-context'
import { channels, spaces } from './schema'
/** Predicado de escopo do leitor; não concede autoridade nem classifica o autor. */
export const systemModerationSpacePredicate = (spaceId: SQL): SQL =>
  sql`exists(select 1 from hub.spaces moderation_space where moderation_space.id=${spaceId} and moderation_space.institution_id is null)`
export async function assertSystemModerationSpace(scope: GeneralHubWork, spaceId: string) {
  await scope.budget()
  const [space] = await scope.tx
    .select({ id: spaces.id, institutionId: spaces.institutionId })
    .from(spaces)
    .where(eq(spaces.id, spaceId))
    .for('share')
    .limit(1)
  if (!space) throw new ThreadNotFoundError()
  if (space.institutionId !== null) throw new HubInstitutionAuthorityUnavailableError()
  return space
}
export async function systemModerationChannel(scope: GeneralHubWork, channelId: string) {
  await scope.budget()
  const [channel] = await scope.tx
    .select({ spaceId: channels.spaceId })
    .from(channels)
    .where(eq(channels.id, channelId))
    .limit(1)
  if (!channel) throw new ThreadNotFoundError()
  await assertSystemModerationSpace(scope, channel.spaceId)
  return channel
}
