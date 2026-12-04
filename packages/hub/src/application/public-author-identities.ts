import type { HubActorIdentityContext } from '../domain/identity/hub-actor-identity'
import {
  type HubSubjectSnapshot,
  hubSubjectSnapshot,
  sameHubSubject,
} from '../domain/identity/hub-general-context'
import type { MembersGateway } from '../domain/ports/members-gateway.port'
import { type AdultAuthorNames, adultDisplayName } from './adult-author-names'

interface AuthorSnapshot {
  authorSubject?: HubSubjectSnapshot | null
  viewerOwns?: boolean
  authorId: string
  authorAccountId: string | null
  authorDisplayName: string | null
  authorPublic: boolean
}

/**
 * Historical snapshots never authorize publishing a child's private name. Adult names come from
 * the current Auth nickname (Família proposal): an old first-name snapshot never reappears.
 */
export class PublicAuthorIdentities {
  constructor(
    private readonly members?: Pick<MembersGateway, 'getPublicProfileIdentities'>,
    private readonly adults?: AdultAuthorNames,
  ) {}

  async project<T extends AuthorSnapshot>(
    rows: T[],
    _audience: string,
    context?: HubActorIdentityContext,
  ): Promise<T[]> {
    context?.assertCurrent()
    const owner = context ? hubSubjectSnapshot(context) : null
    const qualified = rows.map((row) => ({
      ...row,
      viewerOwns: Boolean(owner && row.authorSubject && sameHubSubject(owner, row.authorSubject)),
    }))
    // Default legacy profiles share the account UUID. Only the identity authority
    // can distinguish them from staff accounts; snapshots cannot do so.
    const ids = [
      ...new Set(
        qualified
          .filter((row) => row.authorSubject?.subjectKind === 'learner_profile')
          .map((row) => row.authorId),
      ),
    ]
    const identities = new Map<string, { publicNickname: string; publicProfileEnabled: boolean }>()
    for (let offset = 0; offset < ids.length; offset += 200) {
      try {
        const batch = await this.members?.getPublicProfileIdentities?.(
          ids.slice(offset, offset + 200),
        )
        for (const [id, identity] of batch ?? []) identities.set(id, identity)
      } catch {
        /* Fail closed for identity; the creation remains available. */
      }
    }
    const adultIds = [
      ...new Set(
        qualified
          .filter((row) => row.authorSubject?.subjectKind === 'adult_account')
          .map((row) => row.authorId),
      ),
    ]
    const adultNames = (await this.adults?.current(adultIds)) ?? null
    context?.assertCurrent()
    return qualified.map((row) => {
      const identity =
        row.authorSubject?.subjectKind === 'learner_profile'
          ? identities.get(row.authorId)
          : undefined
      return {
        ...row,
        authorDisplayName:
          row.authorSubject?.subjectKind === 'adult_account'
            ? adultNames
              ? adultDisplayName(adultNames.get(row.authorId), row.authorDisplayName)
              : row.authorDisplayName
            : identity?.publicNickname.trim() || 'Criador(a)',
        authorPublic:
          row.authorSubject?.subjectKind === 'adult_account'
            ? row.authorPublic
            : identity?.publicProfileEnabled === true,
      }
    })
  }

  async one<T extends AuthorSnapshot>(
    row: T,
    audience: string,
    context?: HubActorIdentityContext,
  ): Promise<T> {
    const [projected] = await this.project([row], audience, context)
    if (!projected) throw new Error('Projeção de autor ausente.')
    return projected
  }
}
