import type { HubSubjectSnapshot } from '@sistemazero/core/hub-moderation-delivery'
import type { HubSubjectReportRequest } from '@sistemazero/core/hub-subject-report'
import { HubSubjectReportResultSchema } from '@sistemazero/core/hub-subject-report'
import { and, desc, eq, gte, lt, sql } from 'drizzle-orm'
import { sameHubSubject } from '../../../domain/identity/hub-general-context'
import type { Database } from './db'
import { projectGeneralSubjects } from './general-subject-context'
import { threads } from './schema'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
/** Projeção showcase extraída literalmente da leitura interativa; sem adoção ou escrita. */
export async function readSubjectShowcase(
  scope: { tx: Tx; budget(): Promise<void>; assertCurrent(): number },
  subject: HubSubjectSnapshot,
  query: Extract<HubSubjectReportRequest['query'], { kind: 'showcase' }>,
) {
  const { tx, budget } = scope
  await budget()
  const rows = await tx
    .select({
      id: threads.id,
      authorId: threads.authorId,
      authorAccountId: threads.authorAccountId,
      title: threads.title,
      playId: threads.playId,
      createdAt: sql<string>`to_char(${threads.createdAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
    })
    .from(threads)
    .where(
      and(
        eq(threads.authorId, subject.subjectId),
        eq(threads.isShowcase, true),
        eq(threads.status, 'visible'),
        gte(threads.createdAt, sql`${query.from}::timestamptz`),
        lt(threads.createdAt, sql`${query.to}::timestamptz`),
        sql`exists(select 1 from hub.channels report_channel join hub.spaces report_space on report_space.id=report_channel.space_id where report_channel.id=${threads.channelId} and report_space.institution_id is null)`,
      ),
    )
    .orderBy(desc(threads.createdAt), desc(threads.id))
  await budget()
  const qualified = await projectGeneralSubjects(tx, 'thread', rows, budget)
  const pending = qualified.some((row) => !row.authorSubject)
  const owned = qualified
    .filter((row) => row.authorSubject && sameHubSubject(row.authorSubject, subject))
    .filter(
      (row) =>
        !query.after ||
        row.createdAt < query.after.createdAt ||
        (row.createdAt === query.after.createdAt && row.id < query.after.id),
    )
  const page = owned.slice(0, query.limit),
    tail = page.at(-1)
  const projection = HubSubjectReportResultSchema.parse({
    kind: 'showcase',
    legacyState: pending ? 'classification_pending' : 'known',
    items: page.map((row) => ({
      id: row.id,
      title: row.title,
      playId: row.playId,
      createdAt: row.createdAt,
    })),
    nextCursor:
      owned.length > page.length && tail ? { id: tail.id, createdAt: tail.createdAt } : null,
  })
  scope.assertCurrent()
  return projection
}
