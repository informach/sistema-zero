import type { InstitutionGrade, SchoolStaffRole } from '@sistemazero/core/institutions'
import { and, asc, desc, eq, inArray, isNotNull } from 'drizzle-orm'
import type { SchoolMemberRef, SchoolRun, SchoolSpaceRepository } from '../../../domain/school'
import type { SchoolWallStudent, SchoolWallTx } from '../../../domain/school-wall'
import type { Database } from './db'
import { classEnrollments, classes, classTeachers, learnerRegistrations } from './schema'
import { DrizzleSchoolTx, withConflicts } from './school.repository'
import { type Transaction, withInstitution } from './tenant'

const studentColumns = {
  enrollmentId: classEnrollments.id,
  profileId: classEnrollments.profileId,
  classId: classEnrollments.classId,
  className: classes.name,
  grade: classes.grade,
  fullName: learnerRegistrations.fullName,
}

type StudentRow = {
  enrollmentId: string
  profileId: string | null
  classId: string
  className: string
  grade: InstitutionGrade
  fullName: string
}

function student(row: StudentRow): SchoolWallStudent | null {
  if (!row.profileId) return null
  return { ...row, profileId: row.profileId.toLowerCase() }
}

/**
 * C4 (Sistema Zero Escola, S03): o que o mural da escola lê numa transação de `withInstitution`.
 * ⚠️ Sem filtro por `institution_id`: quem filtra é a política de linha. A matrícula ATIVA, a turma
 * e o perfil são os filtros de autorização (a fonte de agora, nunca o token).
 */
export class DrizzleSchoolWallTx implements SchoolWallTx {
  readonly school: DrizzleSchoolTx

  constructor(
    private readonly tx: Transaction,
    institutionId: string,
  ) {
    this.school = new DrizzleSchoolTx(tx, institutionId)
  }

  institution() {
    return this.school.institution()
  }

  async teacherClassIds(userId: string): Promise<string[]> {
    const rows = await this.tx
      .select({ classId: classTeachers.classId })
      .from(classTeachers)
      .where(eq(classTeachers.userId, userId))
    return rows.map((row) => row.classId)
  }

  private students() {
    return this.tx
      .select(studentColumns)
      .from(classEnrollments)
      .innerJoin(classes, eq(classes.id, classEnrollments.classId))
      .innerJoin(learnerRegistrations, eq(learnerRegistrations.id, classEnrollments.registrationId))
  }

  async wallStudentOfProfile(profileId: string): Promise<SchoolWallStudent | null> {
    const [row] = await this.students()
      .where(
        and(
          eq(classEnrollments.profileId, profileId.toLowerCase()),
          eq(classEnrollments.status, 'ativa'),
        ),
      )
      .orderBy(desc(classEnrollments.activatedAt), asc(classEnrollments.id))
      .limit(1)
    return row ? student(row) : null
  }

  async wallStudents(filter: {
    classIds?: readonly string[]
    grades?: readonly InstitutionGrade[]
  }): Promise<SchoolWallStudent[]> {
    if (filter.classIds && !filter.classIds.length) return []
    if (filter.grades && !filter.grades.length) return []
    const where = [eq(classEnrollments.status, 'ativa'), isNotNull(classEnrollments.profileId)]
    if (filter.classIds) where.push(inArray(classEnrollments.classId, [...filter.classIds]))
    if (filter.grades) where.push(inArray(classes.grade, [...filter.grades]))
    // Revisão final: sem teto. A lista é a autoridade de agora inteira (o aluno do fim do alfabeto
    // também abre o mural e conta na revisão); o serviço divide os autores em lotes para o hub.
    const rows = await this.students()
      .where(and(...where))
      .orderBy(asc(learnerRegistrations.fullName), asc(classEnrollments.id))
    const out: SchoolWallStudent[] = []
    const seen = new Set<string>()
    for (const row of rows) {
      const found = student(row)
      // Um perfil só uma vez (duas matrículas ativas do mesmo perfil não existem, mas o mural
      // nunca repete um autor).
      if (!found || seen.has(found.profileId)) continue
      seen.add(found.profileId)
      out.push(found)
    }
    return out
  }
}

/** A porta do espaço de UMA escola para o mural: cada `run` é uma transação. */
export class DrizzleSchoolWallTenantRepository implements SchoolSpaceRepository<SchoolWallTx> {
  constructor(
    private readonly db: Database,
    readonly institutionId: string,
  ) {}

  run<T>(
    member: SchoolMemberRef | null,
    work: (tx: SchoolWallTx, role: SchoolStaffRole | null) => Promise<T>,
  ): Promise<SchoolRun<T>> {
    return withConflicts(() =>
      withInstitution(this.db, this.institutionId, async (tx): Promise<SchoolRun<T>> => {
        // Só leitura: nada aqui grava (o envio e a decisão moram no hub).
        const reads = new DrizzleSchoolWallTx(tx, this.institutionId)
        if (!member) return { ok: true, value: await work(reads, null) }
        // O convite aceito NA MESMA transação (tirar da equipe vale na hora), como no E2.
        const role = await reads.school.acceptedRole(member.userId, member.roles)
        if (!role) return { ok: false }
        return { ok: true, value: await work(reads, role) }
      }),
    )
  }
}

/** Fábrica do espaço de cada escola para o mural (uma instância por pedido). */
export function schoolWallTenantFactory(db: Database) {
  return (institutionId: string): SchoolSpaceRepository<SchoolWallTx> =>
    new DrizzleSchoolWallTenantRepository(db, institutionId)
}
