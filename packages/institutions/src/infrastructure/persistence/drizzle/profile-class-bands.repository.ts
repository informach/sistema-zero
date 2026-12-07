import { and, desc, eq, gte, inArray, isNotNull, ne, type SQL, sql } from 'drizzle-orm'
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
 * A matrícula que TERMINOU de verdade (o piso). Definida pelo que aconteceu, nunca como "não
 * vigente": a turma do ano seguinte, ainda planejado, não terminou, só não começou.
 * - O ano letivo chegou a começar (`ativo` ou `encerrado`, com o primeiro dia já passado) e a
 *   matrícula terminou depois desse primeiro dia (a mudada de turma antes das aulas não conta).
 * - E algo terminou: a matrícula, a turma, o ano letivo (encerrado ou depois do último dia) ou a
 *   escola.
 */
function ended(today: string, endedAt: SQL): SQL {
  const happened = [
    eq(classEnrollments.status, 'encerrada'),
    eq(classes.status, 'encerrada'),
    eq(schoolYears.status, 'encerrado'),
    sql`${schoolYears.endsOn} < ${today}`,
    eq(institutions.status, 'encerrada'),
  ]
  return sql`(${schoolYears.status} in ('ativo', 'encerrado') and ${schoolYears.startsOn} <= ${today}
    and ${endedAt} >= (${schoolYears.startsOn}::timestamp at time zone 'America/Sao_Paulo')
    and (${sql.join(happened, sql` or `)}))`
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
    // O fim é o primeiro que aconteceu, nunca depois de agora: a matrícula encerrou, a turma
    // encerrou, o ano letivo acabou (0h do dia seguinte ao último, em São Paulo) ou a escola
    // encerrou (a escola não guarda a data do encerramento: vale a última mudança da escola
    // encerrada). `least` ignora os nulos.
    const endedAt = sql`least(
      ${classEnrollments.endedAt},
      ${classes.endedAt},
      ((${schoolYears.endsOn} + 1)::timestamp at time zone 'America/Sao_Paulo'),
      case when ${institutions.status} = 'encerrada' then ${institutions.updatedAt} end,
      now()
    )`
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
            ended(today, endedAt),
          ),
        )
        .orderBy(classEnrollments.profileId, desc(endedAt), desc(classEnrollments.id)),
    )
    return rows.flatMap((row) => (row.profileId ? [{ ...row, profileId: row.profileId }] : []))
  }
}
