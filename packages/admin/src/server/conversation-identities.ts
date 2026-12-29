import 'server-only'
import {
  ConversationRecipientPageSchema,
  type ConversationSummary,
} from '@sistemazero/core/conversations'
import type { LearningSubject } from '@sistemazero/core/learning-identity'
import { listConversationRecipients } from './teacher-threads'
import { batchGetUsers, listUsers } from './users'

/** Search sources declare their namespace; a payer/creator UUID never expands to children. */
export async function resolveConversationQuery(
  q: string | undefined,
  audience?: string,
): Promise<{ subjects: LearningSubject[] | null; hint?: 'refine' }> {
  if (!q?.trim()) return { subjects: null }
  const subjects: LearningSubject[] = [],
    query = q.trim()
  let refine = false
  if (audience !== 'adult') {
    const response = await listConversationRecipients(query)
    if (response.status !== 200) throw new Error('Não foi possível pesquisar os aprendizes agora.')
    const page = ConversationRecipientPageSchema.parse(response.body)
    subjects.push(...page.items.map((item) => item.subject))
    refine = page.nextCursor !== null
  }
  if (audience !== 'kids') {
    const response = await listUsers({ q: query, limit: 20 })
    if (response.status !== 200 || !response.body || !Array.isArray(response.body.items))
      throw new Error('Não foi possível pesquisar os alunos agora.')
    subjects.push(
      ...response.body.items.map((user) => ({
        kind: 'adult_account' as const,
        accountId: user.id,
      })),
    )
    refine ||= response.body.total > 20
  }
  return { subjects, hint: refine ? 'refine' : undefined }
}

/** Child names come from the current minimal directory. Adult accounts are looked up explicitly. */
export async function hydrateConversationIdentities(rows: readonly ConversationSummary[]) {
  const ids = [
      ...new Set(
        rows.flatMap((row) =>
          row.subject.kind === 'adult_account' ? [row.subject.accountId] : [],
        ),
      ),
    ],
    adults = new Map<string, { name: string; email: string }>()
  if (ids.length) {
    const response = await batchGetUsers(ids)
    if (response.status === 200 && response.body?.users)
      for (const user of response.body.users)
        if (ids.includes(user.id))
          adults.set(user.id, {
            name: `${user.firstName} ${user.lastName}`.trim(),
            email: user.email,
          })
  }
  return rows.map((row) => {
    const adult =
      row.subject.kind === 'adult_account' ? adults.get(row.subject.accountId) : undefined
    return {
      ...row,
      childName: row.subject.kind === 'learner_profile' ? (row.displayName ?? null) : null,
      accountName: adult?.name ?? null,
      accountEmail: adult?.email ?? null,
    }
  })
}
