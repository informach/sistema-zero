import 'server-only'
import type {
  HubModerationExcerptView,
  HubPendingItemView,
  HubReportedContentView,
  HubReportView,
} from '@/lib/hub-types'
import type { HydratedIdentity } from '@/server/identities'
import { batchGetProfiles, batchGetUsers } from '@/server/users'

type IdentityRef = { userId: string; kind: 'adult_account' | 'learner_profile' | 'unknown' }
/** Somente o namespace factual permite consultar o diretório correspondente. A origem A não é guarda. */
async function resolveQualifiedIdentities(
  refs: readonly IdentityRef[],
): Promise<(ref: IdentityRef) => HydratedIdentity> {
  const profiles = new Map<string, string>(),
    users = new Map<string, { name: string; email: string }>()
  const load = async (kind: 'adult_account' | 'learner_profile') => {
    const ids = [...new Set(refs.filter((ref) => ref.kind === kind).map((ref) => ref.userId))]
    for (let start = 0; start < ids.length; start += 100) {
      const batch = ids.slice(start, start + 100)
      try {
        if (kind === 'learner_profile') {
          const result = await batchGetProfiles(batch)
          if (result.status === 200 && result.body)
            for (const row of result.body.profiles)
              if (batch.includes(row.id)) profiles.set(row.id, row.name)
        } else {
          const result = await batchGetUsers(batch)
          if (result.status === 200 && result.body)
            for (const row of result.body.users)
              if (batch.includes(row.id))
                users.set(row.id, {
                  name: `${row.firstName} ${row.lastName}`.trim(),
                  email: row.email,
                })
        }
      } catch {
        /* Identidade auxiliar indisponível: conservar apenas o nome snapshot do conteúdo. */
      }
    }
  }
  await Promise.all([load('adult_account'), load('learner_profile')])
  return (ref) => ({
    accountName: ref.kind === 'adult_account' ? (users.get(ref.userId)?.name ?? null) : null,
    accountEmail: ref.kind === 'adult_account' ? (users.get(ref.userId)?.email ?? null) : null,
    childName: ref.kind === 'learner_profile' ? (profiles.get(ref.userId) ?? null) : null,
  })
}

function authorRef(author: { authorId: string; authorKind: IdentityRef['kind'] }): IdentityRef {
  return { userId: author.authorId, kind: author.authorKind }
}

function refsForContent(content: HubPendingItemView): IdentityRef[] {
  const refs = [authorRef(content)]
  if (content.context.thread) refs.push(authorRef(content.context.thread))
  if (content.context.replyTo) refs.push(authorRef(content.context.replyTo))
  return refs
}

function hydrateExcerpt(
  excerpt: HubModerationExcerptView | null,
  identityOf: (ref: IdentityRef) => ReturnTypeIdentity,
): HubModerationExcerptView | null {
  return excerpt ? { ...excerpt, authorIdentity: identityOf(authorRef(excerpt)) } : null
}

type ReturnTypeIdentity = HydratedIdentity

function hydrateContent<T extends HubPendingItemView>(
  content: T,
  identityOf: (ref: IdentityRef) => ReturnTypeIdentity,
): T {
  return {
    ...content,
    authorIdentity: identityOf(authorRef(content)),
    context: {
      ...content.context,
      thread: hydrateExcerpt(content.context.thread, identityOf),
      replyTo: hydrateExcerpt(content.context.replyTo, identityOf),
    },
  }
}

export async function hydratePendingItems(
  items: HubPendingItemView[],
): Promise<HubPendingItemView[]> {
  const identityOf = await resolveQualifiedIdentities(items.flatMap(refsForContent))
  return items.map((item) => hydrateContent(item, identityOf))
}

export async function hydrateReportItems(items: HubReportView[]): Promise<HubReportView[]> {
  const refs = items.flatMap((item) => [
    { userId: item.reporterId, kind: item.reporterKind },
    ...(item.content ? refsForContent(item.content) : []),
  ])
  const identityOf = await resolveQualifiedIdentities(refs)
  return items.map((item) => ({
    ...item,
    reporterIdentity: identityOf({
      userId: item.reporterId,
      kind: item.reporterKind,
    }),
    content: item.content ? hydrateContent<HubReportedContentView>(item.content, identityOf) : null,
  }))
}
