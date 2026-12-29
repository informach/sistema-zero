import {
  SCHOOL_CLASS_RANKING_MAX_PROFILES,
  SchoolClassRankingResponseSchema,
  schoolBadgeNickname,
} from '@sistemazero/core/institutions'
import type { Logger } from '@sistemazero/core/logging'
import { saoPauloDayKey } from '@sistemazero/core/time'
import type { InstitutionsGateway } from '../domain/invitation'
import {
  type SchoolActor,
  type SchoolClassRecord,
  SchoolConflictError,
  type SchoolInstitution,
  SchoolNotFoundError,
} from '../domain/school'
import type {
  ClassStudentRef,
  SchoolActivitiesTenantRepository,
  SchoolActivitiesTx,
} from '../domain/school-activities'
import {
  type SchoolClassRankingGateway,
  type SchoolClassRankingStaffView,
  type SchoolClassRankingStudentView,
  SchoolClassRankingUnavailableError,
} from '../domain/school-class-ranking'
import { EVERYONE, SchoolAccess } from './school-access'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export const SCHOOL_CLASS_RANKING_MESSAGES = {
  class: 'Não encontramos esta turma.',
  notThisYear: 'O ranking é só das turmas do ano letivo em curso.',
  student: 'O ranking da turma abre para quem está matriculado.',
  tooMany: 'Esta turma passou de 60 alunos, e o ranking mostra até 60. Fale com a escola.',
} as const
const MSG = SCHOOL_CLASS_RANKING_MESSAGES

export interface SchoolClassRankingDeps {
  tenant: (institutionId: string) => SchoolActivitiesTenantRepository
  gateway: Pick<InstitutionsGateway, 'checkStaffLink'> & SchoolClassRankingGateway
  logger: Logger
  clock?: () => Date
}

/** A turma que pode mostrar o ranking e os alunos ATIVOS dela (lidos na mesma transação). */
interface RankingScope {
  klass: SchoolClassRecord
  students: ClassStudentRef[]
}

/** Uma linha do Members com o aluno da turma que ela aponta. */
interface RankedRow {
  position: number
  xp: number
  profileId: string
  student: ClassStudentRef
}

/**
 * A turma vigente (a régua do T3, `profile-class-bands`): a turma ativa, num ano letivo `ativo` cujo
 * último dia ainda não passou (São Paulo), numa escola não encerrada.
 */
async function inForce(
  tx: SchoolActivitiesTx,
  klass: SchoolClassRecord,
  institution: SchoolInstitution,
  today: string,
): Promise<boolean> {
  if (klass.status !== 'ativa' || institution.status === 'encerrada') return false
  const year = await tx.findYear(klass.schoolYearId)
  return year !== null && year.status === 'ativo' && year.endsOn >= today
}

/** A matrícula ativada por último primeiro (a sem data por último). */
function latestFirst(a: ClassStudentRef, b: ClassStudentRef): number {
  return (b.activatedAt ?? '').localeCompare(a.activatedAt ?? '')
}

/**
 * Trilhas por faixa (G1b, 07/12/2026): o ranking da turma, do mês, no app Escola e no tablet.
 *
 * - **Quem vê:** a equipe pela régua das telas de turma (A3, `classStudents`): a professora só nas
 *   turmas em que dá aula (a de outra é 404), a gestão e a coordenação em todas, pelo convite aceito
 *   no banco. No tablet, o aluno da sessão do crachá, só na turma da matrícula ATIVA dele.
 * - **A turma:** só a vigente (`inForce`). Para a equipe, a de outro ano é 409 `SCHOOL_CONFLICT`; no
 *   tablet, o aluno sem turma vigente recebe `{enabled: false}`.
 * - **Desligado** (`classes.ranking_enabled` falso): `{enabled: false}` e nada mais (nem o nome da
 *   turma), sem chamar o Members.
 * - **Ligado:** os alunos ativos da turma com perfil vão ao Members (até 60, o teto do contrato; a
 *   turma cabe 40, então passar disso é dado torto: 503 com log, nunca um corte calado). A ordem e
 *   as posições são as do Members (a chave dos pais, com o padrão pela faixa da IDADE desde
 *   07/12/2026, decide lá quem aparece: a criança da Faísca pela idade numa turma Explorador, sem a
 *   escolha dos pais, fica fora).
 *   O nome é o apelido do crachá (`schoolBadgeNickname`), como no mural; o tablet não recebe id de
 *   ninguém (só `isMe`), a equipe recebe a matrícula e o nome do cadastro, como na lista da turma.
 * - **Quem está fora do ranking:** a equipe recebe só quantos alunos ficaram de fora (`hiddenCount`).
 *   No tablet, o aluno que a família tirou do ranking (ou o da Faísca, que começa fora) recebe
 *   `{enabled: false}`: quem não aparece não vê a posição de ninguém (a regra do placar geral).
 * - **Members fora, lento ou torto:** 503 `CLASS_RANKING_UNAVAILABLE`, nunca a lista vazia.
 *
 * ⚠️ Nenhuma chamada HTTP dentro da transação: a turma e os alunos saem dela antes do Members.
 */
export class InstitutionSchoolClassRankingService {
  private readonly access: SchoolAccess<SchoolActivitiesTx>

  constructor(private readonly deps: SchoolClassRankingDeps) {
    this.access = new SchoolAccess<SchoolActivitiesTx>({
      tenant: deps.tenant,
      gateway: deps.gateway,
      logger: deps.logger,
    })
  }

  private now(): Date {
    return this.deps.clock?.() ?? new Date()
  }

  /** O ranking da turma para quem dá aula nela ou organiza a escola (app Escola). */
  async staffRanking(
    institutionId: string,
    classId: string,
    actor: SchoolActor,
  ): Promise<SchoolClassRankingStaffView> {
    if (!UUID.test(classId)) throw new SchoolNotFoundError(MSG.class)
    const id = classId.toLowerCase()
    const today = saoPauloDayKey(this.now())
    const scope = await this.access.read(
      institutionId,
      actor,
      EVERYONE,
      async (tx, institution, role): Promise<RankingScope | null> => {
        const klass = await tx.findClass(id)
        if (!klass || (role === 'professor' && !klass.teacherIds.includes(actor.userId)))
          throw new SchoolNotFoundError(MSG.class)
        if (!(await inForce(tx, klass, institution, today)))
          throw new SchoolConflictError(MSG.notThisYear)
        if (!klass.rankingEnabled) return null
        return { klass, students: await tx.classStudents(klass.id, ['ativa']) }
      },
    )
    if (!scope) return { enabled: false }
    const { monthKey, rows, hiddenCount } = await this.rank(institutionId, scope, null)
    return {
      enabled: true,
      className: scope.klass.name,
      monthKey,
      hiddenCount,
      entries: rows.map(({ position, xp, student }) => ({
        position,
        xp,
        firstName: schoolBadgeNickname(student.name),
        enrollmentId: student.enrollmentId,
        name: student.name,
      })),
    }
  }

  /**
   * O ranking da turma do aluno no tablet: a turma da matrícula ATIVA dele nesta escola (a escola da
   * sessão). Sem matrícula ativa do perfil: 404 (a rota corrige o perfil pelo Auth uma vez).
   */
  async studentRanking(
    institutionId: string,
    profileId: string,
  ): Promise<SchoolClassRankingStudentView> {
    const me = profileId.toLowerCase()
    const today = saoPauloDayKey(this.now())
    const result = await this.deps
      .tenant(institutionId)
      .run(null, async (tx): Promise<RankingScope | null> => {
        const institution = await tx.institution()
        if (institution?.kind !== 'escola') throw new SchoolNotFoundError(MSG.student)
        const enrollments = (await tx.enrollmentsOfProfile(me))
          .filter((e) => e.status === 'ativa')
          .sort(latestFirst)
        if (!enrollments.length) throw new SchoolNotFoundError(MSG.student)
        for (const enrollment of enrollments) {
          const klass = await tx.findClass(enrollment.classId)
          if (!klass || !(await inForce(tx, klass, institution, today))) continue
          // Desligado: nada da turma sai para o tablet.
          if (!klass.rankingEnabled) return null
          return { klass, students: await tx.classStudents(klass.id, ['ativa']) }
        }
        return null
      })
    if (!result.ok) throw new SchoolNotFoundError(MSG.student)
    const scope = result.value
    if (!scope) return { enabled: false }
    const ranked = await this.rank(institutionId, scope, me)
    // Quem está fora do ranking (a chave dos pais ou o padrão pela faixa da idade) não vê a posição de
    // ninguém.
    if (!ranked.viewerShown) return { enabled: false }
    const { monthKey, rows } = ranked
    return {
      enabled: true,
      className: scope.klass.name,
      monthKey,
      entries: rows.map(({ position, xp, profileId, student }) => ({
        position,
        xp,
        firstName: schoolBadgeNickname(student.name),
        isMe: profileId === me,
      })),
    }
  }

  /**
   * Os alunos ativos com perfil vão ao Members; a resposta é conferida contra o pedido (cada perfil
   * pedido no máximo uma vez). Turma sem nenhum perfil: a lista vazia do mês, sem ir ao Members.
   */
  private async rank(
    institutionId: string,
    scope: RankingScope,
    viewerProfileId: string | null,
  ): Promise<{
    monthKey: string
    rows: RankedRow[]
    hiddenCount: number
    viewerShown: boolean
  }> {
    const byProfile = new Map<string, ClassStudentRef>()
    for (const student of scope.students) {
      const profileId = student.profileId?.toLowerCase()
      if (profileId && !byProfile.has(profileId)) byProfile.set(profileId, student)
    }
    const profileIds = [...byProfile.keys()]
    // O aluno do tablet sem perfil entre os ativos da turma: fora, sem ir ao Members.
    if (viewerProfileId !== null && !byProfile.has(viewerProfileId))
      return {
        monthKey: `m:${saoPauloDayKey(this.now()).slice(0, 7)}`,
        rows: [],
        hiddenCount: 0,
        viewerShown: false,
      }
    if (!profileIds.length)
      return {
        monthKey: `m:${saoPauloDayKey(this.now()).slice(0, 7)}`,
        rows: [],
        hiddenCount: 0,
        viewerShown: true,
      }
    if (profileIds.length > SCHOOL_CLASS_RANKING_MAX_PROFILES) {
      this.deps.logger.warn('institutions.class_ranking.too_many', {
        institutionId,
        classId: scope.klass.id,
        students: profileIds.length,
      })
      throw new SchoolClassRankingUnavailableError(MSG.tooMany)
    }
    const result = await this.deps.gateway.classRanking(
      viewerProfileId === null ? { profileIds } : { profileIds, viewerProfileId },
    )
    const parsed =
      result.status === 200 ? SchoolClassRankingResponseSchema.safeParse(result.body) : null
    if (!parsed?.success) return this.unavailable(institutionId, result.status)
    const rows: RankedRow[] = []
    for (const entry of parsed.data.entries) {
      const student = byProfile.get(entry.profileId)
      // Um perfil que não foi pedido, ou repetido: a resposta inteira não vale.
      if (!student || rows.some((row) => row.profileId === entry.profileId))
        return this.unavailable(institutionId, result.status)
      rows.push({ ...entry, student })
    }
    // Pedido com quem vê e resposta sem dizer se ele está no ranking: a resposta não vale.
    if (viewerProfileId !== null && parsed.data.viewerShown === null)
      return this.unavailable(institutionId, result.status)
    if (parsed.data.hiddenCount !== profileIds.length - rows.length)
      return this.unavailable(institutionId, result.status)
    return {
      monthKey: parsed.data.monthKey,
      rows,
      hiddenCount: parsed.data.hiddenCount,
      viewerShown: parsed.data.viewerShown ?? true,
    }
  }

  private unavailable(institutionId: string, status: number): never {
    this.deps.logger.warn('institutions.class_ranking.members_failed', { institutionId, status })
    throw new SchoolClassRankingUnavailableError()
  }
}
