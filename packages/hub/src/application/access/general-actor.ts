import {
  assertHubSubjectUser,
  type HubSubjectSnapshot,
  hubSubjectSnapshot,
  sameHubSubject,
} from '../../domain/identity/hub-general-context'
import type { Actor } from './access-resolution.service'
export function requireHubGeneralActor(actor: Actor) {
  return assertHubSubjectUser(actor.currentIdentity, actor.userId).context
}
export function ownsGeneralContent(
  actor: Actor,
  content: { authorSubject?: HubSubjectSnapshot | null },
) {
  const context = requireHubGeneralActor(actor)
  return Boolean(
    content.authorSubject && sameHubSubject(hubSubjectSnapshot(context), content.authorSubject),
  )
}
