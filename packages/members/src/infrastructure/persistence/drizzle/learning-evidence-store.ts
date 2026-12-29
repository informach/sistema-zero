import { PintaLessonDeliverySchema, pintaLessonDeliveryForOwner } from '@sistemazero/core/learning'
import { and, desc, eq, lt, or, sql } from 'drizzle-orm'
import { creatorAccountMatches } from './creator-account-matches'
import type { Database } from './db'
import { lessonEvidence } from './schema'

type Coordinates = {
  userId: string
  accountId: string | null
  subjectKind: 'learner_profile' | 'adult_account'
}
export async function readLearningEvidence(
  db: Pick<Database, 'select'>,
  owner: Coordinates,
  lessonId: string,
  beforeId?: string,
) {
  const scope = and(
    eq(lessonEvidence.subjectKind, owner.subjectKind),
    eq(lessonEvidence.userId, owner.userId),
    creatorAccountMatches(lessonEvidence.accountId, owner.accountId),
    eq(lessonEvidence.lessonId, lessonId),
  )
  const [cursor] = beforeId
    ? await db
        // Preserve PostgreSQL microseconds when comparing the next page.
        .select({
          id: lessonEvidence.id,
          createdAt: sql<string>`${lessonEvidence.createdAt}::text`,
        })
        .from(lessonEvidence)
        .where(and(scope, eq(lessonEvidence.id, beforeId)))
        .limit(1)
    : []
  if (beforeId && !cursor) return []
  const rows = await db
    .select({
      id: lessonEvidence.id,
      kind: lessonEvidence.kind,
      blockId: lessonEvidence.blockId,
      sectionId: lessonEvidence.sectionId,
      revision: lessonEvidence.revision,
      createdAt: lessonEvidence.createdAt,
      payload: sql<
        Record<string, unknown>
      >`jsonb_build_object('sectionTitle', ${lessonEvidence.payload}->'sectionTitle', 'blockTitle', coalesce(${lessonEvidence.payload}->'definition'->'title', ${lessonEvidence.payload}->'definition'->'initialProject'->'name'), 'score', coalesce(${lessonEvidence.payload}->'score', ${lessonEvidence.payload}->'attempt'->'score'), 'passed', coalesce(${lessonEvidence.payload}->'passed', ${lessonEvidence.payload}->'attempt'->'passed'), 'results', ${lessonEvidence.payload}->'results', 'checks', ${lessonEvidence.payload}->'checks')`,
      // Só a referência congelada: o arquivo e a avaliação privada continuam
      // na leitura de detalhe autorizada. Projetos inline não são carregados.
      pintaReference: sql<unknown>`case when ${lessonEvidence.payload}->'project'->>'kind' = 'pinta-lesson-delivery' then ${lessonEvidence.payload}->'project' else null end`,
    })
    .from(lessonEvidence)
    .where(
      and(
        scope,
        cursor
          ? or(
              lt(lessonEvidence.createdAt, sql`${cursor.createdAt}::timestamptz`),
              and(
                eq(lessonEvidence.createdAt, sql`${cursor.createdAt}::timestamptz`),
                lt(lessonEvidence.id, cursor.id),
              ),
            )
          : undefined,
      ),
    )
    .orderBy(desc(lessonEvidence.createdAt), desc(lessonEvidence.id))
    .limit(101)
  return rows.map(({ pintaReference, ...row }) => {
    const parsed = PintaLessonDeliverySchema.safeParse(pintaReference)
    const reference = parsed.success
      ? pintaLessonDeliveryForOwner(parsed.data, {
          userId: owner.userId,
          // A exclusão do bloco faz SET NULL; o snapshot mantém sua referência
          // histórica e ainda precisa pertencer ao usuário autenticado.
          blockId: row.blockId ?? parsed.data.source.itemId,
        })
      : null
    return {
      ...row,
      payload: reference ? { ...row.payload, pintaDocument: reference } : row.payload,
      createdAt: row.createdAt.toISOString(),
    }
  })
}
export async function readLearningEvidenceItem(
  db: Pick<Database, 'select'>,
  owner: Coordinates,
  lessonId: string,
  id: string,
) {
  const [row] = await db
    .select({
      id: lessonEvidence.id,
      kind: lessonEvidence.kind,
      blockId: lessonEvidence.blockId,
      sectionId: lessonEvidence.sectionId,
      revision: lessonEvidence.revision,
      createdAt: lessonEvidence.createdAt,
      payload: lessonEvidence.payload,
    })
    .from(lessonEvidence)
    .where(
      and(
        eq(lessonEvidence.subjectKind, owner.subjectKind),
        eq(lessonEvidence.userId, owner.userId),
        creatorAccountMatches(lessonEvidence.accountId, owner.accountId),
        eq(lessonEvidence.lessonId, lessonId),
        eq(lessonEvidence.id, id),
      ),
    )
    .limit(1)
  return row ? { ...row, createdAt: row.createdAt.toISOString() } : null
}
