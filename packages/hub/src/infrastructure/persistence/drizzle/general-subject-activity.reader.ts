import { and, eq, inArray, sql } from 'drizzle-orm'
import {
  HubSubjectClassificationRequiredError,
  type HubSubjectSnapshot,
  HubSubjectSnapshotSchema,
  sameHubSubject,
} from '../../../domain/identity/hub-general-context'
import type { GeneralHubWork } from './general-subject-context'
import { projectGeneralSubjects } from './general-subject-context'
import { comments, threads } from './schema'

export interface QualifiedHubAuthorActivity {
  subject: HubSubjectSnapshot
  legacyState: 'known' | 'classification_pending'
  clubThreads: number
  clubComments: number
  lastClubActivityAt: Date | null
  showcasePublished: number
  showcasePlays: number
  lastShowcaseAt: Date | null
}
/** Primitiva interna: Root fornece TX, autorização atual e orçamento originais; snapshots não concedem leitura. */
export async function readGeneralActivityForSubjects(
  scope: Pick<GeneralHubWork, 'tx' | 'budget' | 'assertCurrent'>,
  input: readonly HubSubjectSnapshot[],
): Promise<QualifiedHubAuthorActivity[]> {
  const subjects = input.map((value) => HubSubjectSnapshotSchema.parse(value)),
    unique = new Map<string, HubSubjectSnapshot>()
  for (const subject of subjects) {
    const key = `${subject.subjectKind}:${subject.subjectId}`,
      previous = unique.get(key)
    if (previous && !sameHubSubject(previous, subject))
      throw new HubSubjectClassificationRequiredError()
    unique.set(key, subject)
  }
  if (!subjects.length) return []
  const ids = [...new Set(subjects.map((subject) => subject.subjectId))]
  await scope.budget()
  const threadRows = await scope.tx
    .select({
      id: threads.id,
      authorId: threads.authorId,
      authorAccountId: threads.authorAccountId,
      isShowcase: threads.isShowcase,
      playsCount: threads.playsCount,
      createdAt: threads.createdAt,
    })
    .from(threads)
    .where(
      and(
        eq(threads.status, 'visible'),
        inArray(threads.authorId, ids),
        sql`exists(select 1 from hub.channels report_channel join hub.spaces report_space on report_space.id=report_channel.space_id where report_channel.id=${threads.channelId} and report_space.institution_id is null)`,
      ),
    )
  await scope.budget()
  const commentRows = await scope.tx
    .select({
      id: comments.id,
      authorId: comments.authorId,
      authorAccountId: comments.authorAccountId,
      createdAt: comments.createdAt,
      isShowcase: threads.isShowcase,
    })
    .from(comments)
    .innerJoin(threads, eq(threads.id, comments.threadId))
    .where(
      and(
        eq(comments.status, 'visible'),
        eq(threads.status, 'visible'),
        inArray(comments.authorId, ids),
        sql`exists(select 1 from hub.channels report_channel join hub.spaces report_space on report_space.id=report_channel.space_id where report_channel.id=${threads.channelId} and report_space.institution_id is null)`,
      ),
    )
  const acceptedThreads = await projectGeneralSubjects(scope.tx, 'thread', threadRows)
  await scope.budget()
  const acceptedComments = await projectGeneralSubjects(scope.tx, 'comment', commentRows)
  const later = (a: Date | null, b: Date) => (!a || b > a ? b : a)
  const result = subjects.map((subject) => {
    const mineThreads = acceptedThreads.filter(
        (row) => row.authorSubject && sameHubSubject(row.authorSubject, subject),
      ),
      mineComments = acceptedComments.filter(
        (row) => row.authorSubject && sameHubSubject(row.authorSubject, subject),
      )
    const clubs = mineThreads.filter((row) => !row.isShowcase),
      clubComments = mineComments.filter((row) => !row.isShowcase),
      showcase = mineThreads.filter((row) => row.isShowcase)
    return {
      subject,
      legacyState:
        acceptedThreads.some((row) => row.authorId === subject.subjectId && !row.authorSubject) ||
        acceptedComments.some((row) => row.authorId === subject.subjectId && !row.authorSubject)
          ? ('classification_pending' as const)
          : ('known' as const),
      clubThreads: clubs.length,
      clubComments: clubComments.length,
      lastClubActivityAt: [...clubs, ...clubComments].reduce<Date | null>(
        (at, row) => later(at, row.createdAt),
        null,
      ),
      showcasePublished: showcase.length,
      showcasePlays: showcase.reduce((sum, row) => sum + row.playsCount, 0),
      lastShowcaseAt: showcase.reduce<Date | null>((at, row) => later(at, row.createdAt), null),
    }
  })
  scope.assertCurrent()
  return result
}
