import { eq, sql } from 'drizzle-orm'
import {
  CreationSourceMigratingError,
  SchoolOriginProfileNotAdmittedError,
} from '../../../domain/creations/creation.errors'
import { CreationHistoryUnavailableError } from '../../../domain/creations/creation-history'
import { LearningCreationContext } from '../../../domain/creations/learning-creation-context'
import type { AuthorizedLessonCreationContext } from '../../../domain/creations/lesson-creation-context'
import type { LessonCreationStoreOrigin } from '../../../domain/creations/lesson-creation-protocol'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import { readCreationSourceState } from './creation-source-control'
import type { Database } from './db'
import {
  assertLearningLessonPublication,
  assertLessonSubject,
  lockLessonCourse,
} from './learning-lesson-context'
import { courses } from './schema'
import { readSchoolOriginAdmissionOn } from './school-origin-admission-sql'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
export async function assertLessonCreationSource(
  tx: Tx,
  beforeSql: () => Promise<void>,
  write = false,
  context?: LearningCreationContext,
) {
  // History contexts receive a transaction argument; a storage budget receives an optional deadline.
  const state = await readCreationSourceState(
    tx,
    { beforeSql: () => beforeSql() },
    write ? 'share' : 'snapshot',
  )
  if (state.mode === 'canonical') return
  // New institutional profiles have no V1 owner or source to migrate. Their sole store is
  // canonical, anchored before facts are accepted. Global freeze still closes their writers.
  if (state.mode === 'legacy' && context instanceof LearningCreationContext) {
    context.assertCurrent()
    const identity = context.identity
    if (identity.kind === 'learner_profile' && identity.creatorAccountSnapshotId === null) return
  }
  throw new CreationHistoryUnavailableError()
}

/**
 * Virada, lote V1 (Bloqueio A, parte de agora): o gravador canônico das ferramentas livres de um
 * sujeito da família (perfil com criador) ou adulto recusa enquanto a fonte global está em
 * `frozen` (503 com Retry-After, nada gravado). Em `legacy` e em `canonical` ele segue chamável:
 * nada vivo o monta hoje, e a recusa em `legacy` volta com a V5, quando o NativeFree for montado.
 * Depois das travas de conta, perfil e quota: a mesma trava compartilhada e a mesma leitura do
 * gatilho 0219 (o freeze não passa enquanto esta transação vive). Pontos de entrada:
 * `CreationSqlStore.writeSubject` com o store canônico livre (NativeFree,
 * `DrizzleCanonicalLearningCreationsRepository`) e o ramo canônico de `withPintaSqlStore`
 * (`DrizzleLearningPintaCausalRepository`). A importação do histórico da V4 grava pelo próprio
 * repositório e não passa por aqui. O perfil institucional (sem criador) segue a regra dele
 * (`assertLessonCreationSource`) e os fluxos da aula seguem `assertLessonCreationSqlContext`: aqui o
 * institucional volta sem ler nada.
 */
export async function assertCanonicalCreationWrite(
  tx: Tx,
  beforeSql: () => Promise<void>,
  context: LearningCreationContext,
) {
  if (!(context instanceof LearningCreationContext)) throw new LearningConflictError()
  context.assertCurrent()
  const identity = context.identity
  if (identity.kind === 'learner_profile' && identity.creatorAccountSnapshotId === null) return
  await beforeSql()
  await tx.execute(
    sql`select pg_advisory_xact_lock_shared(hashtextextended('creation-source:creations',0))`,
  )
  const state = await readCreationSourceState(tx, { beforeSql: () => beforeSql() }, 'share')
  context.assertCurrent()
  if (state.mode === 'frozen') throw new CreationSourceMigratingError()
}
/** After owner/profile/quota/generation; same publication lock order as the existing curriculum. */
export async function assertLessonCreationSqlContext(
  tx: Tx,
  origin: LessonCreationStoreOrigin,
  beforeSql: () => Promise<void>,
) {
  origin.assertCurrent()
  await beforeSql()
  await tx.execute(
    sql`select pg_advisory_xact_lock_shared(hashtextextended('creation-source:creations',0))`,
  )
  const creation = origin.context.creationContext(origin.context.selection.operation)
  await assertLessonCreationSource(tx, beforeSql, true, creation)
  // Revisão do C3b: a casa do perfil assumido da escola nunca admite. A admissão lida antes, numa
  // transação própria, é conferida de novo aqui, na transação do gravador e sob as travas dele (o
  // registro do perfil já travado pela escrita): registro vivo, âncora e recibo das criações.
  if (
    creation.requiresPriorAdmission &&
    !(await readSchoolOriginAdmissionOn(
      tx,
      { identity: creation.identity, authCreatedAtUTC6: creation.authCreatedAtUTC6 },
      { before: beforeSql, after: () => origin.assertCurrent() },
    ))
  )
    throw new SchoolOriginProfileNotAdmittedError()
  await assertCurrentOwnedLessonCurriculum(tx, origin.context, beforeSql)
  origin.assertCurrent()
}

/** Same curriculum locks/publication, without activating the global canonical storage cut. */
export async function assertCurrentOwnedLessonCurriculum(
  tx: Tx,
  context: AuthorizedLessonCreationContext,
  beforeSql: () => Promise<void>,
) {
  context.assertCurrent()
  const curriculum = context.curriculum
  if (curriculum) {
    const course = await lockLessonCourse(tx, curriculum.lessonId, beforeSql)
    assertLessonSubject(context.identity, course)
    await beforeSql()
    const [version] = await tx
      .select({ version: courses.version })
      .from(courses)
      .where(eq(courses.id, curriculum.courseId))
      .limit(1)
    if (version?.version !== curriculum.courseVersion) throw new LearningConflictError()
    await assertLearningLessonPublication(
      tx,
      curriculum.lessonId,
      course,
      curriculum.publication,
      beforeSql,
    )
  }
  context.assertCurrent()
}
