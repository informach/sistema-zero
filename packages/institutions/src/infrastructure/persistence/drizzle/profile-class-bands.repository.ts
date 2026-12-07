import { and, desc, eq, gte, inArray, isNotNull, ne, not, type SQL, sql } from 'drizzle-orm'
import type {
  ActiveClassRow,
  EndedClassBandRow,
  ProfileClassBandsReader,
} from '../../../domain/school-age-bands'
import type { Database } from './db'
import { classEnrollments, classes, institutions, schoolYears } from './schema'
import { withStaff } from './tenant'

/** A turma e o ano letivo DA MESMA escola da matrícula (as FKs compostas). */
const CLASS_OF_ENROLLMENT = and(
  eq(classes.id, classEnrollments.classId),
  eq(classes.institutionId, classEnrollments.institutionId),
)
const YEAR_OF_CLASS = and(
  eq(schoolYears.id, classes.schoolYearId),
  eq(schoolYears.institutionId, classes.institutionId),
)
const SCHOOL_OF_ENROLLMENT = eq(institutions.id, classEnrollments.institutionId)

/**
 * A matrícula vigente: ativa (e por isso ativada), turma ativa, ano letivo ativo e ainda no prazo, e
 * a escola não encerrada.
 */
function inForce(today: string): SQL {
  const all = [
    eq(classEnrollments.status, 'ativa'),
    eq(classes.status, 'ativa'),
    eq(schoolYears.status, 'ativo'),
    gte(schoolYears.endsOn, today),
    ne(institutions.status, 'encerrada'),
  ]
  return sql`(${sql.join(all, sql` and `)})`
}

/**
 * Trilhas por faixa (T3): a porta do sistema (`withStaff`) que lê, em todas as escolas, a turma
 * vigente e a faixa da última turma terminada de cada perfil. Só `select`, pelo índice parcial
 * `class_enrollments_profile_idx`.
 */
export class DrizzleProfileClassBandsRepository implements ProfileClassBandsReader {
  constructor(private readonly db: Database) {}

  async activeClasses(profileIds: readonly string[], today: string): Promise<ActiveClassRow[]> {
    if (profileIds.length === 0) return []
    const rows = await withStaff(this.db, (tx) =>
      tx
        .selectDistinctOn([classEnrollments.profileId], {
          profileId: classEnrollments.profileId,
          institutionId: classEnrollments.institutionId,
          classId: classes.id,
          ageBand: classes.ageBand,
          endsOn: schoolYears.endsOn,
        })
        .from(classEnrollments)
        .innerJoin(classes, CLASS_OF_ENROLLMENT)
        .innerJoin(schoolYears, YEAR_OF_CLASS)
        .innerJoin(institutions, SCHOOL_OF_ENROLLMENT)
        .where(and(inArray(classEnrollments.profileId, [...profileIds]), inForce(today)))
        // Em duas escolas ao mesmo tempo (a transferência ainda sem fim na antiga), vale a última.
        .orderBy(
          classEnrollments.profileId,
          desc(classEnrollments.activatedAt),
          desc(classEnrollments.id),
        ),
    )
    return rows.flatMap((row) => (row.profileId ? [{ ...row, profileId: row.profileId }] : []))
  }

  async lastEndedClassBands(
    profileIds: readonly string[],
    today: string,
  ): Promise<EndedClassBandRow[]> {
    if (profileIds.length === 0) return []
    // O fim é o primeiro que aconteceu: a matrícula encerrou, a turma encerrou ou o ano letivo
    // acabou (o dia seguinte ao último). `least` ignora os nulos.
    const endedAt = sql`least(${classEnrollments.endedAt}, ${classes.endedAt}, (${schoolYears.endsOn} + 1)::timestamptz)`
    const rows = await withStaff(this.db, (tx) =>
      tx
        .selectDistinctOn([classEnrollments.profileId], {
          profileId: classEnrollments.profileId,
          ageBand: classes.ageBand,
        })
        .from(classEnrollments)
        .innerJoin(classes, CLASS_OF_ENROLLMENT)
        .innerJoin(schoolYears, YEAR_OF_CLASS)
        .innerJoin(institutions, SCHOOL_OF_ENROLLMENT)
        .where(
          and(
            inArray(classEnrollments.profileId, [...profileIds]),
            // Só a matrícula que chegou a valer (a solicitada que nunca ativou não deixa piso).
            isNotNull(classEnrollments.activatedAt),
            not(inForce(today)),
          ),
        )
        .orderBy(classEnrollments.profileId, desc(endedAt), desc(classEnrollments.id)),
    )
    return rows.flatMap((row) => (row.profileId ? [{ ...row, profileId: row.profileId }] : []))
  }
}
