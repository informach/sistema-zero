import type {
  InstitutionAreaRole,
  InstitutionContractMode,
  InstitutionKind,
  InstitutionStaffRole,
  InstitutionStatus,
} from '@sistemazero/core/institutions'
import { institutionIdentitySourceRef } from '@sistemazero/core/institutions'
import type {
  LessonEvidenceResponse,
  LessonEvidenceTimelineEvent,
} from '@sistemazero/core/lesson-sets'
import type { SkillId } from '@sistemazero/core/skills'
import { InstitutionAreaService } from '../../src/application/institution-area.service'
import { InstitutionEnrollmentService } from '../../src/application/institution-enrollment.service'
import { InstitutionPeopleService } from '../../src/application/institution-people.service'
import type {
  AreaChildRecord,
  AreaMemberRef,
  AreaProfessionalRecord,
  AreaRun,
  AreaSystemRepository,
  AreaTenantReads,
  AreaTenantRepository,
  ChildPlanRecord,
  FollowUpRecord,
} from '../../src/domain/area'
import type { AssignmentRecord } from '../../src/domain/assignment'
import type { EnrollmentRecord } from '../../src/domain/enrollment'
import type { GatewayResult, LessonEvidenceCall } from '../../src/domain/invitation'
import {
  InMemoryEnrollmentStore,
  InMemoryInvitationStore,
  InMemoryStaffRepository,
} from './in-memory'
import {
  FakeAssignmentsGateway,
  FakeClock,
  FakeEvidenceWorld,
  recordingLogger,
} from './in-memory-assignments'
import { inMemoryIdentity } from './in-memory-identity'

// Falsos do lote 19 (seção 15.3 do contrato `lote-19-area.md`): a área sobre as lojas de sempre
// (`in-memory.ts`: instituições, códigos, entradas da equipe, convites e inscrições com os CHECKs)
// e os planos no formato do lote 18. O espaço de uma instituição só vê as linhas dela (a política
// de linha); a equipe vê tudo, mas cada leitura filtra pela instituição e pela pessoa, ou pela
// conta, como as consultas de verdade. A borda de mentira responde as idades, os postos e as
// evidências com a linha do tempo e as habilidades programáveis.

let seq = 0
function id(prefix: string): string {
  seq += 1
  return `${prefix}-0000-4000-8000-${String(seq).padStart(12, '0')}`
}

/** O mundo da área: as lojas de sempre, os planos, a contagem do dia e as cortesias abertas. */
export class InMemoryAreaWorld {
  readonly staff = new InMemoryStaffRepository()
  readonly invitations = new InMemoryInvitationStore(this.staff)
  readonly enrollments = new InMemoryEnrollmentStore(this.staff, this.invitations)
  readonly plans: AssignmentRecord[] = []
  readonly counts = new Map<string, { count: number; countedOn: string }>()
  readonly openCourtesies = new Map<string, number>()
  /** Quantas transações do espaço rodaram (uma por leitura). */
  runs = 0

  constructor(
    readonly clock: FakeClock,
    readonly gateway: FakeAreaGateway,
  ) {}

  async addInstitution(input: {
    kind: InstitutionKind
    name?: string
    status?: InstitutionStatus
    contractModes?: InstitutionContractMode[]
    muralOn?: boolean
    code?: string
  }): Promise<string> {
    const created = await this.staff.createInstitution({
      kind: input.kind,
      name: input.name ?? 'Clínica Girassol',
      slug: `inst-${seq++}`,
      contractModes: input.contractModes ?? ['codigo'],
      document: null,
      createdBy: id('99999999'),
      muralOn: input.muralOn,
    })
    if (!created) throw new Error('instituição')
    this.staff.institutions.set(created.id, {
      ...created,
      status: input.status ?? 'em_uso',
      createdAt: '2026-03-10T15:00:00.000Z',
    })
    await this.staff.createCode(created.id, input.code ?? `CODIGO-${seq++}`, id('99999999'))
    return created.id
  }

  codeOf(institutionId: string): string {
    const code = [...this.staff.codes.values()].find((c) => c.institutionId === institutionId)
    if (!code) throw new Error('código')
    return code.id
  }

  /** Uma pessoa da equipe com o convite aceito (o vínculo do auth existe no falso). */
  member(
    institutionId: string,
    input: { name: string; role: InstitutionStaffRole; userId?: string; email?: string },
  ): { userId: string; invitationId: string } {
    const userId = input.userId ?? id('11111111')
    const invitationId = this.invitations.id()
    const linkId = id('aaaaaaaa')
    this.gateway.links.set(linkId, {
      key: `${userId}:${institutionId}:${input.role}`,
      ended: false,
    })
    this.invitations.rows.push({
      id: invitationId,
      institutionId,
      email: input.email ?? `${input.name.split(' ')[0]?.toLowerCase()}-${seq++}@exemplo.com`,
      role: input.role,
      status: 'accepted',
      tokenHash: `${seq++}`.padStart(64, '0'),
      createdAt: new Date(this.clock.ms - 30 * 86_400_000).toISOString(),
      expiresAt: new Date(this.clock.ms - 16 * 86_400_000).toISOString(),
      acceptedAt: new Date(this.clock.ms - 29 * 86_400_000 + seq).toISOString(),
      acceptedUserId: userId,
      acceptedName: input.name,
      authLinkId: linkId,
      endedAt: null,
    })
    return { userId, invitationId }
  }

  /** Um convite pendente (no prazo ou vencido). */
  pending(
    institutionId: string,
    input: { email: string; role: InstitutionStaffRole; expiresAt: string },
  ): string {
    const invitationId = this.invitations.id()
    this.invitations.rows.push({
      id: invitationId,
      institutionId,
      email: input.email,
      role: input.role,
      status: 'pending',
      tokenHash: `${seq++}`.padStart(64, 'f'),
      createdAt: new Date(this.clock.ms - 20 * 86_400_000).toISOString(),
      expiresAt: input.expiresAt,
      acceptedAt: null,
      acceptedUserId: null,
      acceptedName: null,
      authLinkId: null,
      endedAt: null,
    })
    return invitationId
  }

  /** Tira a pessoa da equipe direto no banco (o convite vira `ended`), sem mexer no token. */
  removeMember(invitationId: string): void {
    const row = this.invitations.rows.find((r) => r.id === invitationId)
    if (!row) throw new Error('convite')
    row.status = 'ended'
    row.endedAt = new Date(this.clock.ms).toISOString()
  }

  /** Uma criança com a inscrição confirmada (o vínculo `aluno` existe no falso). */
  enroll(
    institutionId: string,
    input: {
      childName: string
      profileId?: string
      accountId?: string
      professionalUserId?: string | null
      professionalName?: string | null
      confirmedAt?: string
      muralConsent?: boolean
    },
  ): EnrollmentRecord & { profileId: string } {
    const profileId = input.profileId ?? id('cccccccc')
    const linkId = id('bbbbbbbb')
    this.gateway.links.set(linkId, { key: `${profileId}:${institutionId}:aluno`, ended: false })
    const confirmedAt = input.confirmedAt ?? new Date(this.clock.ms - 2 * 86_400_000).toISOString()
    const enrollment = this.enrollments.insert({
      id: this.enrollments.id(),
      institutionId,
      codeId: this.codeOf(institutionId),
      accountId: input.accountId ?? id('dddddddd'),
      profileId,
      childName: input.childName,
      childBirthDate: null,
      childRef: `profile:${profileId}`,
      grade: null,
      professionalUserId: input.professionalUserId ?? null,
      professionalName: input.professionalName ?? null,
      status: 'confirmada',
      authorizationVersion: 'inscricao-2026-12-v1',
      authorizationText: 'Autorizo o acompanhamento.',
      authorizedAt: confirmedAt,
      authLinkId: linkId,
      confirmedAt,
      endedAt: null,
      endedBy: null,
      createdAt: confirmedAt,
      updatedAt: confirmedAt,
      muralConsentAt: input.muralConsent ? confirmedAt : null,
    })
    const institution = this.staff.institutions.get(institutionId)
    const ledger = this.enrollments.identity
    if (!institution || !ledger) throw new Error('fixture sem instituição ou ledger de identidade')
    const sourceRef = institutionIdentitySourceRef('enrollment', enrollment.id, profileId)
    const command = {
      sourceRef,
      version: 2,
      state: 'active' as const,
      scope: {
        subjectId: profileId,
        subjectKind: 'profile' as const,
        institutionId,
        institutionKind: institution.kind,
        role: 'aluno' as const,
        grade: enrollment.grade,
      },
    }
    // Retrato confirmado/ativo, equivalente à confirmação canônica e seu recibo já entregues.
    ledger.rows.set(sourceRef, {
      ...command,
      entityKind: 'enrollment',
      entityId: enrollment.id,
      payload: {
        kind: 'enrollment',
        accountId: enrollment.accountId,
        profileId,
        childName: enrollment.childName,
        expectedAuthorizationText: enrollment.authorizationText,
        plan: null,
        authorization: null,
      },
      acknowledgedVersion: 2,
      linkId,
      attempts: 0,
    })
    this.gateway.identitySources.set(sourceRef, structuredClone(command))
    this.gateway.profiles.set(profileId, {
      accountId: enrollment.accountId,
      name: input.childName,
      archived: false,
    })
    const link = this.gateway.links.get(linkId)
    if (link) link.active = true
    return { ...enrollment, profileId }
  }

  /** Um plano combinado (rascunho ou em andamento) de uma criança, no formato do lote 18. */
  addPlan(
    institutionId: string,
    profileId: string,
    input: {
      status?: 'rascunho' | 'ativa' | 'encerrada'
      lessons: { id: string; number: number | null; title: string }[]
      objective?: string
      weeklyLessons?: number | null
      reviewOn?: string | null
      focusSkills?: SkillId[]
      startsAt?: string
      createdBy?: string
    },
  ): AssignmentRecord {
    const status = input.status ?? 'ativa'
    const at = new Date(this.clock.ms - 3 * 86_400_000).toISOString()
    const plan: AssignmentRecord = {
      id: id('eeeeeeee'),
      institutionId,
      kind: 'plano',
      status,
      endedReason: status === 'encerrada' ? 'encerrada' : null,
      requestId: null,
      createdBy: input.createdBy ?? id('11111111'),
      createdByName: 'Camila Lima',
      createdByRole: 'profissional',
      lessonSetId: '77777777-0000-4000-8000-000000000001',
      lessonSetTitle: 'A Chave do Farol, aulas 1 a 3',
      courseId: '99999999-0000-4000-8000-000000000001',
      courseTitle: 'A Chave do Farol',
      lessonIds: input.lessons.map((lesson) => lesson.id),
      lessons: input.lessons.map((lesson) => ({ ...lesson })),
      draftProfileIds: status === 'rascunho' ? [profileId] : [],
      planProfileId: profileId,
      startsAt: status === 'rascunho' ? null : (input.startsAt ?? at),
      dueAt: null,
      passedAt: status === 'rascunho' ? null : at,
      acceptLate: false,
      grading: false,
      objective: input.objective ?? 'Terminar o que começa',
      weeklyLessons: input.weeklyLessons === undefined ? 2 : input.weeklyLessons,
      reviewOn: input.reviewOn ?? null,
      focusSkills: input.focusSkills ?? [],
      endedAt: status === 'encerrada' ? at : null,
      endedBy: null,
      resultsRecordedAt: null,
      closedAt: null,
      resultAttempts: 0,
      resultNextAttemptAt: null,
      createdAt: at,
      updatedAt: at,
    }
    this.plans.push(plan)
    return plan
  }

  /** A entrada da equipe com motivo, no instante dado. */
  staffEntry(institutionId: string, actorId: string, at: string): void {
    this.staff.entries.push({
      id: id('55555555'),
      institutionId,
      actorId,
      actorName: 'Equipe',
      reason: 'Conferir o espaço com a coordenação.',
      createdAt: at,
    })
  }

  tenant(institutionId: string): AreaTenantRepository {
    return new InMemoryAreaTenant(this, institutionId)
  }

  readonly system: AreaSystemRepository = new InMemoryAreaSystem(this)
}

/** As leituras do espaço de UMA instituição (a política de linha: só as linhas dela). */
class InMemoryAreaReads implements AreaTenantReads {
  constructor(
    private readonly world: InMemoryAreaWorld,
    private readonly institutionId: string,
  ) {}

  private invites() {
    return this.world.invitations.rows.filter((r) => r.institutionId === this.institutionId)
  }

  private confirmed() {
    return this.world.enrollments.rows.filter(
      (r) => r.institutionId === this.institutionId && r.status === 'confirmada' && r.profileId,
    )
  }

  private plans() {
    return this.world.plans.filter((p) => p.institutionId === this.institutionId)
  }

  private professionalInvite(userId: string | null) {
    if (!userId) return null
    const row = this.invites()
      .filter(
        (r) => r.status === 'accepted' && r.role === 'profissional' && r.acceptedUserId === userId,
      )
      .sort((a, b) => (a.acceptedAt ?? '').localeCompare(b.acceptedAt ?? ''))[0]
    return row ? { invitationId: row.id, name: row.acceptedName } : null
  }

  private childRecord(row: EnrollmentRecord): AreaChildRecord {
    return {
      enrollmentId: row.id,
      profileId: row.profileId ?? '',
      childName: row.childName,
      confirmedAt: row.confirmedAt ?? '',
      authorizedAt: row.authorizedAt,
      professionalUserId: row.professionalUserId,
      professionalName: row.professionalName,
      professional: this.professionalInvite(row.professionalUserId),
    }
  }

  async institution() {
    const found = this.world.staff.institutions.get(this.institutionId)
    if (!found) return null
    return {
      id: found.id,
      name: found.name,
      kind: found.kind,
      status: found.status,
      contractModes: [...found.contractModes],
      muralOn: this.world.staff.mural.get(found.id)?.on ?? false,
      createdAt: found.createdAt,
    }
  }

  async activeMember(userId: string, role: InstitutionAreaRole): Promise<boolean> {
    return this.invites().some(
      (r) => r.status === 'accepted' && r.acceptedUserId === userId && r.role === role,
    )
  }

  async counts(now: Date) {
    const children = this.confirmed()
    const professionals = new Set(
      this.invites()
        .filter((r) => r.status === 'accepted' && r.role === 'profissional' && r.acceptedUserId)
        .map((r) => r.acceptedUserId as string),
    )
    const profiles = new Set(children.map((r) => r.profileId as string))
    const withPlan = new Set(
      this.plans()
        .filter((p) => p.status === 'ativa' && p.planProfileId && profiles.has(p.planProfileId))
        .map((p) => p.planProfileId as string),
    )
    return {
      children: profiles.size,
      plansActive: withPlan.size,
      waitingPlan: profiles.size - withPlan.size,
      professionals: professionals.size,
      withoutProfessional: children.filter((r) => r.professionalUserId === null).length,
      professionalLeft: children.filter(
        (r) => r.professionalUserId !== null && !professionals.has(r.professionalUserId),
      ).length,
      expiredInvitations: this.invites().filter(
        (r) =>
          r.status === 'pending' &&
          r.role === 'profissional' &&
          Date.parse(r.expiresAt) <= now.getTime(),
      ).length,
      openCourtesies: this.world.openCourtesies.get(this.institutionId) ?? 0,
    }
  }

  async children(scope: { professionalUserId: string | null }, limit: number) {
    return this.confirmed()
      .filter((r) => !scope.professionalUserId || r.professionalUserId === scope.professionalUserId)
      .sort(
        (a, b) =>
          (b.confirmedAt ?? '').localeCompare(a.confirmedAt ?? '') || b.id.localeCompare(a.id),
      )
      .slice(0, limit)
      .map((r) => this.childRecord(r))
  }

  async child(profileId: string, professionalUserId: string) {
    const row = this.confirmed().find(
      (r) => r.profileId === profileId && r.professionalUserId === professionalUserId,
    )
    return row ? this.childRecord(row) : null
  }

  async enrollment(enrollmentId: string) {
    const row = this.world.enrollments.rows.find(
      (r) => r.id === enrollmentId && r.institutionId === this.institutionId,
    )
    return row
      ? {
          id: row.id,
          profileId: row.profileId,
          childName: row.childName,
          status: row.status,
          confirmedAt: row.confirmedAt,
        }
      : null
  }

  async professionals(): Promise<AreaProfessionalRecord[]> {
    const rows = this.invites().filter(
      (r) => r.role === 'profissional' && (r.status === 'pending' || r.status === 'accepted'),
    )
    const confirmed = this.confirmed()
    const active = this.plans().filter((p) => p.status === 'ativa')
    const record = (r: (typeof rows)[number]): AreaProfessionalRecord => {
      const userId = r.status === 'accepted' ? r.acceptedUserId : null
      const kids = userId ? confirmed.filter((e) => e.professionalUserId === userId) : []
      const kidProfiles = new Set(kids.map((e) => e.profileId))
      return {
        invitationId: r.id,
        status: r.status === 'accepted' ? 'accepted' : 'pending',
        email: r.email,
        createdAt: r.createdAt,
        expiresAt: r.expiresAt,
        acceptedAt: r.acceptedAt,
        acceptedUserId: r.acceptedUserId,
        acceptedName: r.acceptedName,
        children: kids.length,
        plansActive: active.filter((p) => kidProfiles.has(p.planProfileId)).length,
      }
    }
    return [
      ...rows
        .filter((r) => r.status === 'accepted')
        .sort((a, b) => (a.acceptedAt ?? '').localeCompare(b.acceptedAt ?? '')),
      ...rows
        .filter((r) => r.status === 'pending')
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    ].map(record)
  }

  async openPlansFor(profileIds: readonly string[]) {
    return this.plans()
      .filter(
        (p) =>
          (p.status === 'rascunho' || p.status === 'ativa') &&
          p.planProfileId !== null &&
          profileIds.includes(p.planProfileId),
      )
      .map((p) => ({ ...p }))
  }

  async oldestActiveCode() {
    const code = [...this.world.staff.codes.values()]
      .filter((c) => c.institutionId === this.institutionId && c.status === 'active')
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0]
    return code?.code ?? null
  }

  async latestCount() {
    return this.world.counts.get(this.institutionId) ?? null
  }

  async acceptedProfessional(ref: string) {
    const row = this.invites().find(
      (r) => r.id === ref && r.status === 'accepted' && r.role === 'profissional',
    )
    return row?.acceptedUserId
      ? { invitationId: row.id, userId: row.acceptedUserId, name: row.acceptedName }
      : null
  }

  async invitation(invitationId: string) {
    const row = this.invites().find((r) => r.id === invitationId)
    return row ? { id: row.id, role: row.role } : null
  }

  async childPlan(profileId: string): Promise<ChildPlanRecord | null> {
    const institution = await this.institution()
    const enrollment = this.confirmed().find((r) => r.profileId === profileId)
    if (!institution || !enrollment) return null
    const plan = this.plans().find((p) => p.status === 'ativa' && p.planProfileId === profileId)
    return {
      institution: { name: institution.name, kind: institution.kind },
      professionalName: this.professionalInvite(enrollment.professionalUserId)
        ? enrollment.professionalName
        : null,
      plan: plan ? { ...plan } : null,
    }
  }

  async setProfessional(
    enrollmentId: string,
    professional: { userId: string; name: string | null } | null,
  ) {
    const row = this.world.enrollments.rows.find(
      (r) => r.id === enrollmentId && r.institutionId === this.institutionId,
    )
    if (row?.status !== 'confirmada') return null
    const saved = this.world.enrollments.write(row, {
      professionalUserId: professional?.userId ?? null,
      professionalName: professional?.name ?? null,
    })
    return this.childRecord(saved)
  }
}

class InMemoryAreaTenant implements AreaTenantRepository {
  constructor(
    private readonly world: InMemoryAreaWorld,
    readonly institutionId: string,
  ) {}

  async run<T>(
    member: AreaMemberRef | null,
    work: (reads: AreaTenantReads) => Promise<T>,
  ): Promise<AreaRun<T>> {
    this.world.runs += 1
    const reads = new InMemoryAreaReads(this.world, this.institutionId)
    if (member && !(await reads.activeMember(member.userId, member.role))) return { ok: false }
    return { ok: true, value: await work(reads) }
  }
}

/** A equipe (`withStaff`): cada leitura filtra pela instituição e pela pessoa, ou pela conta. */
class InMemoryAreaSystem implements AreaSystemRepository {
  constructor(private readonly world: InMemoryAreaWorld) {}

  async recentStaffEntry(institutionId: string, actorId: string, since: Date) {
    const entry = this.world.staff.entries
      .filter(
        (e) =>
          e.institutionId === institutionId &&
          e.actorId === actorId &&
          Date.parse(e.createdAt) > since.getTime(),
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]
    return entry ? { at: entry.createdAt } : null
  }

  async followUpFor(enrollmentId: string, accountId: string): Promise<FollowUpRecord | null> {
    const row = this.world.enrollments.rows.find(
      (r) => r.id === enrollmentId && r.accountId === accountId,
    )
    const institution = row ? this.world.staff.institutions.get(row.institutionId) : undefined
    if (!row || !institution) return null
    const active = this.world.invitations.rows.some(
      (r) =>
        r.institutionId === row.institutionId &&
        r.status === 'accepted' &&
        r.role === 'profissional' &&
        r.acceptedUserId === row.professionalUserId,
    )
    return {
      enrollmentId: row.id,
      institutionId: row.institutionId,
      institution: { name: institution.name, kind: institution.kind },
      status: row.status,
      profileId: row.profileId,
      childName: row.childName,
      authorizedAt: row.authorizedAt,
      professionalName: row.professionalUserId && active ? row.professionalName : null,
    }
  }

  async coordinationNames(institutionId: string, limit: number) {
    return this.world.invitations.rows
      .filter(
        (r) =>
          r.institutionId === institutionId && r.status === 'accepted' && r.role === 'coordenacao',
      )
      .sort((a, b) => (a.acceptedAt ?? '').localeCompare(b.acceptedAt ?? ''))
      .slice(0, limit)
      .flatMap((r) => (r.acceptedName ? [r.acceptedName] : []))
  }

  async activePlanFor(institutionId: string, profileId: string) {
    const plan = this.world.plans.find(
      (p) =>
        p.institutionId === institutionId && p.status === 'ativa' && p.planProfileId === profileId,
    )
    return plan ? { ...plan } : null
  }
}

/**
 * A borda de mentira do lote 19: a do lote 18 (os conjuntos e as evidências de `world`) com a linha
 * do tempo (`timelines`) e as habilidades (`skillTimes`) de cada perfil, só quando pedidas.
 * `oldMembers` imita o members de antes do lote 19 (o Elysia apaga os campos novos e a resposta
 * vem sem eles).
 */
export class FakeAreaGateway extends FakeAssignmentsGateway {
  readonly timelines = new Map<string, LessonEvidenceTimelineEvent[]>()
  readonly skillTimes = new Map<string, { skill: SkillId; times: number }[]>()
  oldMembers = false

  override async lessonEvidence(input: LessonEvidenceCall): Promise<GatewayResult> {
    const result = await super.lessonEvidence(input)
    if (result.status !== 200 || this.oldMembers || this.evidenceBody !== undefined) return result
    const body = result.body as LessonEvidenceResponse
    const profile = body.profiles[0]
    if (profile && input.timelineSince) {
      const since = Date.parse(input.timelineSince)
      const until = Date.parse(input.until)
      profile.timeline = (this.timelines.get(profile.profileId) ?? []).filter(
        (event) => Date.parse(event.at) >= since && Date.parse(event.at) <= until,
      )
      profile.timelineTruncated = false
    }
    if (profile && input.skillsSince) profile.skills = this.skillTimes.get(profile.profileId) ?? []
    return result
  }
}

/** O serviço da área montado sobre os falsos, com o relógio falso (quarta, 25/11/2026). */
export function areaHarness(startIso = '2026-11-25T15:00:00.000Z') {
  const clock = new FakeClock(Date.parse(startIso))
  const world = new FakeEvidenceWorld()
  const gateway = new FakeAreaGateway(world)
  const area = new InMemoryAreaWorld(clock, gateway)
  const log = recordingLogger()
  const syncs: string[] = []
  const people = new InstitutionPeopleService({
    identity: inMemoryIdentity(area.invitations, gateway, clock.now),
    tenant: (institutionId) => area.invitations.tenant(institutionId),
    lookup: area.invitations,
    gateway,
    communityUrl: 'https://comunidade.exemplo',
    logger: log.logger,
    clock: clock.now,
  })
  const enrollments = new InstitutionEnrollmentService({
    identity: inMemoryIdentity(area.enrollments, gateway, clock.now),
    repo: area.enrollments,
    tenant: (institutionId) => area.enrollments.tenant(institutionId),
    gateway,
    logger: log.logger,
    clock: clock.now,
    syncMural: async (institutionId) => {
      syncs.push(institutionId)
    },
  })
  const service = new InstitutionAreaService({
    tenant: (institutionId) => area.tenant(institutionId),
    system: area.system,
    people,
    enrollments,
    gateway,
    logger: log.logger,
    clock: clock.now,
  })
  return { clock, world, gateway, area, log, syncs, people, enrollments, service }
}
