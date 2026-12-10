import {
  SCHOOL_ACCESS_BATCH_MAX,
  SCHOOL_DEVICE_STATUSES,
  type SchoolDeviceView,
  type SchoolProfileLink,
} from '@sistemazero/core/institutions'
import type { Logger } from '@sistemazero/core/logging'
import { type InstitutionsGateway, isSuccess, UpstreamUnavailableError } from '../domain/invitation'
import {
  type SchoolActor,
  SchoolConflictError,
  SchoolInvalidError,
  SchoolNotFoundError,
  type SchoolTenantRepository,
  type SchoolTenantTx,
} from '../domain/school'
import {
  SCHOOL_ACCESS_MESSAGES,
  type SchoolAccessGateway,
  type SchoolBadgePrint,
  type SchoolProfileLinksRepository,
  type SchoolTicketPrint,
} from '../domain/school-access'
import { ORGANIZERS, SchoolAccess } from './school-access'
import type { SchoolLicenseSyncService } from './school-license-sync.service'

// Sistema Zero Escola, lote E5 (04/12/2026): o acesso do aluno da escola pelo lado do serviço das
// escolas. O Auth guarda o perfil provisório, o bilhete, o tablet e o crachá; aqui a escola pede
// (G10 Bilhetes e crachás, G11 Tablets da escola) e o `profile_id` de cada matrícula acompanha o
// perfil de agora do aluno. ⚠️ Nenhuma chamada HTTP dentro de transação. Nenhum código no log.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const YEAR_CLOSED = 'Este ano letivo já foi encerrado.'
const CLASS_NOT_FOUND = 'Não encontramos esta turma nesta escola.'
/** Na impressão, até quantos perfis que faltavam vão ao Auth ao mesmo tempo. */
const PROFILE_CONCURRENCY = 5
/**
 * O tempo para buscar os perfis que faltavam antes de imprimir. Passou: nada é emitido (a borda
 * corta o pedido em 30 segundos, e um código emitido depois disso se perderia).
 */
const PROFILE_BUDGET_MS = 15_000

export interface SchoolAccessServiceDeps {
  tenant: (institutionId: string) => SchoolTenantRepository
  gateway: Pick<InstitutionsGateway, 'checkStaffLink'> & SchoolAccessGateway
  links: SchoolProfileLinksRepository
  logger: Logger
  clock?: () => Date
  /**
   * E6: a vaga no Members acompanha o perfil de agora da matrícula. Quando a família liga o perfil
   * que já tinha, o provisório solta a vaga e o perfil da família ocupa a dele.
   */
  licenses?: Pick<SchoolLicenseSyncService, 'registrationsChanging'>
}

/** Um aluno da turma, como a impressão precisa (o cadastro de agora e a matrícula ativa). */
interface PrintStudent {
  enrollmentId: string
  registrationId: string
  fullName: string
  birthDate: string
  profileId: string | null
}

function isLink(value: unknown): value is SchoolProfileLink {
  if (!value || typeof value !== 'object') return false
  const link = value as Record<string, unknown>
  return (
    typeof link.institutionId === 'string' &&
    UUID.test(link.institutionId) &&
    typeof link.registrationId === 'string' &&
    UUID.test(link.registrationId) &&
    typeof link.profileId === 'string' &&
    UUID.test(link.profileId) &&
    typeof link.provisional === 'boolean'
  )
}

/** A frase do 400 do Auth (a régua do texto), ou `null`. */
function authMessage(body: unknown): string | null {
  const message = (body as { error?: { message?: unknown } } | null)?.error?.message
  return typeof message === 'string' && message.length <= 300 ? message : null
}

export class InstitutionSchoolAccessService {
  private readonly access: SchoolAccess

  constructor(private readonly deps: SchoolAccessServiceDeps) {
    this.access = new SchoolAccess(deps)
  }

  // ── O perfil do aluno ──────────────────────────────────────────────────────────────────────

  /**
   * O perfil do aluno no Auth pela matrícula (o provisório na primeira vez) e o `profile_id` nas
   * matrículas abertas dele. Chamado depois que a matrícula fica ativa. Nunca lança: o Auth fora
   * deixa a matrícula ativa sem perfil, e ativar de novo (ou imprimir) tenta outra vez.
   */
  async ensureProfile(
    institutionId: string,
    registration: { id: string; fullName: string; birthDate: string },
  ): Promise<string | null> {
    try {
      const result = await this.deps.gateway.ensureLearnerProfile({
        requestId: registration.id,
        institutionId,
        registrationId: registration.id,
        fullName: registration.fullName,
        birthDate: registration.birthDate,
      })
      const body = result.body as { profileId?: unknown; provisional?: unknown } | null
      const profileId = typeof body?.profileId === 'string' ? body.profileId.toLowerCase() : null
      if (!isSuccess(result) || !profileId || !UUID.test(profileId)) {
        this.deps.logger.warn('institutions.school_access.profile_failed', {
          institutionId,
          registrationId: registration.id,
          status: result.status,
        })
        return null
      }
      await this.applyLinks(institutionId, [
        {
          institutionId,
          registrationId: registration.id,
          profileId,
          provisional: body?.provisional === true,
        },
      ])
      return profileId
    } catch (error) {
      this.deps.logger.warn('institutions.school_access.profile_failed', {
        institutionId,
        registrationId: registration.id,
        error: error instanceof Error ? error.name : 'unknown',
      })
      return null
    }
  }

  /**
   * A matrícula acabou (o aluno saiu da escola): o bilhete, o crachá e a sessão param no Auth.
   * Nunca lança (a matrícula já foi encerrada): a falha fica no log, e o crachá vence no fim do ano
   * letivo de qualquer jeito.
   */
  async revokeLearner(institutionId: string, registrationId: string): Promise<void> {
    const result = await this.deps.gateway.revokeSchoolLearner({ institutionId, registrationId })
    if (!isSuccess(result))
      this.deps.logger.warn('institutions.school_access.revoke_failed', {
        institutionId,
        registrationId,
        status: result.status,
      })
  }

  /**
   * O aluno entrou com um perfil que a matrícula ainda não conhece (a família ligou o perfil que já
   * tinha): o Auth diz de qual cadastro ele é nesta escola e a matrícula passa a apontar o perfil.
   * Devolve se mudou alguma matrícula. Sem o Auth, nada muda.
   */
  async syncStudentProfile(institutionId: string, profileId: string): Promise<boolean> {
    if (await this.deps.links.hasOpenEnrollment(institutionId, profileId)) return false
    const result = await this.deps.gateway.resolveSchoolProfiles({ profileId, institutionId })
    const links = (result.body as { links?: unknown } | null)?.links
    if (!isSuccess(result) || !Array.isArray(links)) {
      this.deps.logger.warn('institutions.school_access.resolve_failed', {
        institutionId,
        status: result.status,
      })
      return false
    }
    const mine = links
      .filter(isLink)
      .filter(
        (link) =>
          link.institutionId.toLowerCase() === institutionId &&
          link.profileId.toLowerCase() === profileId,
      )
    return mine.length > 0 && (await this.applyLinks(institutionId, mine)) > 0
  }

  /**
   * Lote F: depois do resgate do bilhete (a família ligou o perfil que já tinha), as matrículas de
   * todas as escolas passam a apontar o perfil que o Auth diz ser o de agora, e as vagas acompanham
   * (E6). Quem chama confere antes que o perfil é da família. Devolve quantas matrículas mudaram;
   * repetir não muda nada. O Auth fora sobe como indisponível (a tela diz que a escola atualiza
   * depois), nunca como "nada mudou".
   */
  async syncProfileLinks(profileId: string): Promise<number> {
    const id = profileId.toLowerCase()
    const result = await this.deps.gateway.resolveSchoolProfiles({ profileId: id })
    const links = (result.body as { links?: unknown } | null)?.links
    if (!isSuccess(result) || !Array.isArray(links)) {
      this.deps.logger.warn('institutions.school_access.family_sync_failed', {
        status: result.status,
      })
      throw new UpstreamUnavailableError()
    }
    const byInstitution = new Map<string, SchoolProfileLink[]>()
    for (const link of links.filter(isLink)) {
      if (link.profileId.toLowerCase() !== id) continue
      const institutionId = link.institutionId.toLowerCase()
      byInstitution.set(institutionId, [
        ...(byInstitution.get(institutionId) ?? []),
        { ...link, institutionId, profileId: id },
      ])
    }
    let changed = 0
    for (const [institutionId, mine] of byInstitution)
      changed += await this.applyLinks(institutionId, mine)
    return changed
  }

  /** Grava o perfil nas matrículas e, com o E6, acerta as vagas no Members (de antes e de agora). */
  private applyLinks(institutionId: string, links: readonly SchoolProfileLink[]): Promise<number> {
    const work = () => this.deps.links.apply(links)
    if (!this.deps.licenses) return work()
    return this.deps.licenses.registrationsChanging(
      institutionId,
      [...new Set(links.map((link) => link.registrationId.toLowerCase()))],
      work,
    )
  }

  // ── Bilhetes e crachás (G10) ───────────────────────────────────────────────────────────────

  /**
   * Os bilhetes das famílias da turma (ou dos alunos escolhidos): cada um troca o anterior daquele
   * aluno. Quem já fez o primeiro acesso volta `redeemed`, sem código.
   */
  async tickets(
    institutionId: string,
    classId: string,
    input: { enrollmentIds?: string[] },
    actor: SchoolActor,
  ): Promise<{ tickets: SchoolTicketPrint[] }> {
    const prepared = await this.access.write(institutionId, actor, async (tx, institution) => {
      const klass = await tx.findClass(classId.toLowerCase())
      if (!klass) throw new SchoolNotFoundError(CLASS_NOT_FOUND)
      return {
        institutionName: institution.name,
        className: klass.name,
        students: await this.printStudents(tx, klass.id, input.enrollmentIds),
      }
    })
    await this.ensureMissingProfiles(institutionId, prepared.students)
    const result = await this.deps.gateway.issueSchoolTickets({
      institutionId,
      institutionName: prepared.institutionName,
      issuedBy: actor.userId,
      items: prepared.students.map((student) => ({
        registrationId: student.registrationId,
        className: prepared.className,
        fullName: student.fullName,
        birthDate: student.birthDate,
      })),
    })
    const issued = (result.body as { tickets?: unknown } | null)?.tickets
    if (!isSuccess(result) || !Array.isArray(issued)) throw this.upstream('tickets', result.status)
    const byRegistration = new Map(
      issued.map((row) => [(row as { registrationId?: string }).registrationId, row]),
    )
    this.deps.logger.info('institutions.school_access.tickets_issued', {
      institutionId,
      classId: classId.toLowerCase(),
      count: prepared.students.length,
      actorId: actor.userId,
    })
    return {
      tickets: prepared.students.map((student): SchoolTicketPrint => {
        const row = byRegistration.get(student.registrationId) as
          | { outcome?: string; code?: string; expiresAt?: string }
          | undefined
        const outcome =
          row?.outcome === 'issued' || row?.outcome === 'redeemed' ? row.outcome : 'no_profile'
        return {
          enrollmentId: student.enrollmentId,
          studentName: student.fullName,
          className: prepared.className,
          outcome,
          code: outcome === 'issued' ? (row?.code ?? null) : null,
          expiresAt: outcome === 'issued' ? (row?.expiresAt ?? null) : null,
        }
      }),
    }
  }

  /** Os crachás da turma (ou dos alunos escolhidos): cada um troca o anterior e vale o ano letivo. */
  async badges(
    institutionId: string,
    classId: string,
    input: { enrollmentIds?: string[] },
    actor: SchoolActor,
  ): Promise<{ badges: SchoolBadgePrint[] }> {
    const prepared = await this.access.write(institutionId, actor, async (tx, institution) => {
      const klass = await tx.findClass(classId.toLowerCase())
      if (!klass) throw new SchoolNotFoundError(CLASS_NOT_FOUND)
      const year = await tx.findYear(klass.schoolYearId)
      if (!year || year.status === 'encerrado') throw new SchoolConflictError(YEAR_CLOSED)
      return {
        institutionName: institution.name,
        className: klass.name,
        validThrough: year.endsOn,
        students: await this.printStudents(tx, klass.id, input.enrollmentIds),
      }
    })
    await this.ensureMissingProfiles(institutionId, prepared.students)
    const result = await this.deps.gateway.issueSchoolBadges({
      institutionId,
      institutionName: prepared.institutionName,
      issuedBy: actor.userId,
      validThrough: prepared.validThrough,
      items: prepared.students.map((student) => ({
        registrationId: student.registrationId,
        className: prepared.className,
        fullName: student.fullName,
      })),
    })
    const issued = (result.body as { badges?: unknown } | null)?.badges
    if (result.status === 400) throw new SchoolInvalidError(authMessage(result.body) ?? YEAR_CLOSED)
    if (!isSuccess(result) || !Array.isArray(issued)) throw this.upstream('badges', result.status)
    const byRegistration = new Map(
      issued.map((row) => [(row as { registrationId?: string }).registrationId, row]),
    )
    this.deps.logger.info('institutions.school_access.badges_issued', {
      institutionId,
      classId: classId.toLowerCase(),
      count: prepared.students.length,
      actorId: actor.userId,
    })
    return {
      badges: prepared.students.map((student): SchoolBadgePrint => {
        const row = byRegistration.get(student.registrationId) as
          | {
              outcome?: string
              nickname?: string
              code?: string
              qr?: string
              validThrough?: string
            }
          | undefined
        const issuedNow = row?.outcome === 'issued'
        return {
          enrollmentId: student.enrollmentId,
          className: prepared.className,
          outcome: issuedNow ? 'issued' : 'no_profile',
          nickname: issuedNow ? (row?.nickname ?? null) : null,
          code: issuedNow ? (row?.code ?? null) : null,
          qr: issuedNow ? (row?.qr ?? null) : null,
          validThrough: issuedNow ? (row?.validThrough ?? null) : null,
        }
      }),
    }
  }

  // ── Tablets da escola (G11) ────────────────────────────────────────────────────────────────

  /** O código de 10 minutos para preparar um tablet: quem trabalha na escola (vínculo em vigor). */
  async deviceCode(
    institutionId: string,
    input: { label?: string; location?: string | null },
    actor: SchoolActor,
  ): Promise<{ code: string; expiresAt: string }> {
    const institutionName = await this.access.teach(
      institutionId,
      actor,
      async (_tx, institution) => institution.name,
    )
    const result = await this.deps.gateway.createSchoolDeviceCode({
      institutionId,
      institutionName,
      createdBy: actor.userId,
      label: input.label ?? '',
      location: input.location ?? null,
    })
    const body = result.body as { code?: unknown; expiresAt?: unknown } | null
    if (result.status === 400)
      throw new SchoolInvalidError(
        authMessage(result.body) ?? 'Confira o nome e o lugar do tablet.',
      )
    if (!isSuccess(result) || typeof body?.code !== 'string' || typeof body.expiresAt !== 'string')
      throw this.upstream('device_code', result.status)
    this.deps.logger.info('institutions.school_access.device_code', {
      institutionId,
      actorId: actor.userId,
    })
    return { code: body.code, expiresAt: body.expiresAt }
  }

  /** Os tablets da escola, com a situação (pronto, sem uso, desligado). */
  async devices(
    institutionId: string,
    actor: SchoolActor,
  ): Promise<{ devices: SchoolDeviceView[] }> {
    await this.access.read(institutionId, actor, ORGANIZERS, async () => null)
    const result = await this.deps.gateway.listSchoolDevices(institutionId)
    const devices = (result.body as { devices?: unknown } | null)?.devices
    if (!isSuccess(result) || !Array.isArray(devices)) throw this.upstream('devices', result.status)
    return {
      devices: devices.filter(
        (device): device is SchoolDeviceView =>
          !!device &&
          typeof (device as SchoolDeviceView).id === 'string' &&
          SCHOOL_DEVICE_STATUSES.includes((device as SchoolDeviceView).status),
      ),
    }
  }

  /** "Tablet perdido ou trocado": desliga o tablet na hora (a sessão aberta nele sai). */
  async revokeDevice(
    institutionId: string,
    deviceId: string,
    actor: SchoolActor,
  ): Promise<{ revoked: true }> {
    await this.access.write(institutionId, actor, async () => null)
    const result = await this.deps.gateway.revokeSchoolDevice({
      institutionId,
      deviceId: deviceId.toLowerCase(),
      revokedBy: actor.userId,
    })
    const revoked = (result.body as { revoked?: unknown } | null)?.revoked
    if (!isSuccess(result) || typeof revoked !== 'boolean')
      throw this.upstream('device_revoke', result.status)
    if (!revoked) throw new SchoolNotFoundError(SCHOOL_ACCESS_MESSAGES.device)
    this.deps.logger.info('institutions.school_access.device_revoked', {
      institutionId,
      deviceId: deviceId.toLowerCase(),
      actorId: actor.userId,
    })
    return { revoked: true }
  }

  // ── Apoio ──────────────────────────────────────────────────────────────────────────────────

  /**
   * Os alunos com matrícula ativa na turma (ou os escolhidos, que precisam estar entre eles), até
   * 40 por vez, com o cadastro de agora. Os escolhidos são lidos pelo id (a turma e a situação
   * conferidas no banco), nunca recortados da primeira página da lista por nome: o aluno do fim do
   * alfabeto numa turma grande também imprime.
   */
  private async printStudents(
    tx: SchoolTenantTx,
    classId: string,
    enrollmentIds: string[] | undefined,
  ): Promise<PrintStudent[]> {
    const wanted =
      enrollmentIds === undefined
        ? undefined
        : [...new Set(enrollmentIds.map((id) => id.toLowerCase()))]
    if (wanted !== undefined) {
      if (!wanted.length || !wanted.every((id) => UUID.test(id)))
        throw new SchoolInvalidError(SCHOOL_ACCESS_MESSAGES.noStudents)
      if (wanted.length > SCHOOL_ACCESS_BATCH_MAX)
        throw new SchoolInvalidError(SCHOOL_ACCESS_MESSAGES.tooMany)
    }
    const records = await tx.students(
      { classId, status: 'ativa', ...(wanted ? { enrollmentIds: wanted } : {}) },
      { after: null, limit: (wanted?.length ?? SCHOOL_ACCESS_BATCH_MAX * 2) + 1 },
    )
    const active = records.flatMap((record): PrintStudent[] =>
      record.enrollment?.status === 'ativa' && record.enrollment.classId === classId
        ? [
            {
              enrollmentId: record.enrollment.id,
              registrationId: record.registration.id,
              fullName: record.registration.fullName,
              birthDate: record.registration.birthDate,
              profileId: record.enrollment.profileId,
            },
          ]
        : [],
    )
    if (wanted !== undefined && active.length !== wanted.length)
      throw new SchoolInvalidError(SCHOOL_ACCESS_MESSAGES.noStudents)
    if (!active.length) throw new SchoolInvalidError(SCHOOL_ACCESS_MESSAGES.noStudents)
    if (active.length > SCHOOL_ACCESS_BATCH_MAX)
      throw new SchoolInvalidError(SCHOOL_ACCESS_MESSAGES.tooMany)
    return active
  }

  /**
   * A matrícula ativa sem perfil (a ativação não alcançou o Auth): tenta de novo, até 5 ao mesmo
   * tempo. Um perfil que não veio, ou o tempo que passou do limite, param a impressão ANTES de
   * emitir qualquer código (502): o código emitido para um pedido que a borda já cortou se perde.
   */
  private async ensureMissingProfiles(institutionId: string, students: readonly PrintStudent[]) {
    const missing = students.filter((student) => !student.profileId)
    const started = this.now()
    for (let at = 0; at < missing.length; at += PROFILE_CONCURRENCY) {
      const round = missing.slice(at, at + PROFILE_CONCURRENCY)
      const found = await Promise.all(
        round.map((student) =>
          this.ensureProfile(institutionId, {
            id: student.registrationId,
            fullName: student.fullName,
            birthDate: student.birthDate,
          }),
        ),
      )
      if (found.some((profileId) => profileId === null)) throw this.upstream('profiles', 502)
      if (this.now() - started > PROFILE_BUDGET_MS) throw this.upstream('profiles_slow', 504)
    }
  }

  private now(): number {
    return (this.deps.clock?.() ?? new Date()).getTime()
  }

  private upstream(step: string, status: number): UpstreamUnavailableError {
    this.deps.logger.warn('institutions.school_access.upstream_failed', { step, status })
    return new UpstreamUnavailableError()
  }
}
