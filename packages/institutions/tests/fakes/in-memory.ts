import type { InstitutionIdentityCommand } from '@sistemazero/core/institutions'
import {
  ENROLLMENT_AUTHORIZATION_VERSION,
  INSTITUTION_ENROLLMENT_OPEN_STATUSES,
  type InstitutionDetailView,
  type InstitutionGrade,
  type InstitutionKind,
  type InstitutionStaffEntryView,
  type InstitutionView,
  institutionMuralDefaultOn,
} from '@sistemazero/core/institutions'
import type { Logger } from '@sistemazero/core/logging'
import { SCHOOL_MAX_TEACHERS } from '@sistemazero/core/school-pricing'
import { InstitutionEnrollmentService } from '../../src/application/institution-enrollment.service'
import type {
  EnrollmentInstitution,
  EnrollmentRecord,
  EnrollmentRepository,
  EnrollmentTenantRepository,
  EnrollmentWithContext,
} from '../../src/domain/enrollment'
import {
  type InstitutionPatch,
  type InvitationAcceptance,
  InvitationConflictError,
  type InvitationLookupRepository,
  type InvitationRecord,
  type InvitationWithInstitution,
  type NewInstitution,
  type NewInvitation,
  type StaffActor,
  StaffActorLeftError,
  type StaffInstitutionRepository,
  type TenantActingMember,
  type TenantInstitutionRepository,
} from '../../src/domain/institution'
import type {
  GatewayResult,
  InstitutionsGateway,
  LessonEvidenceCall,
  SendEmailInput,
} from '../../src/domain/invitation'
import { TeacherLimitError } from '../../src/domain/school'
import { type InMemoryIdentityIntentRepository, inMemoryIdentity } from './in-memory-identity'

export const silentLogger: Logger = {
  debug: () => {},
  info: () => {},
  warn: () => {},
  error: () => {},
}

/**
 * A trava do ciclo em memória: `held` simula outra réplica com a trava. (Morava no falso da
 * cortesia, que saiu no E1; o mural usa.)
 */
export class FakeCycleLock {
  held = false
  runs = 0
  readonly lock = async (work: () => Promise<void>): Promise<boolean> => {
    if (this.held) return false
    this.held = true
    try {
      this.runs += 1
      await work()
    } finally {
      this.held = false
    }
    return true
  }
}

/** Um logger que guarda tudo (para conferir o que vai e o que nunca vai ao log). */
export class RecordingLogger implements Logger {
  readonly entries: { level: string; event: string; data: unknown }[] = []
  debug = (event: string, data?: unknown) => this.entries.push({ level: 'debug', event, data })
  info = (event: string, data?: unknown) => this.entries.push({ level: 'info', event, data })
  warn = (event: string, data?: unknown) => this.entries.push({ level: 'warn', event, data })
  error = (event: string, data?: unknown) => this.entries.push({ level: 'error', event, data })
}

/**
 * Lote 17: o interruptor e a sincronização do mural de uma instituição (as colunas `mural_on`,
 * `mural_sync_requested_at` e `mural_synced_at`, em ms).
 */
export interface FakeMuralState {
  on: boolean
  requestedAt: number
  syncedAt: number | null
}

/** Repositório da equipe em memória (a regra do banco que importa aqui: o slug único). */
export class InMemoryStaffRepository implements StaffInstitutionRepository {
  readonly institutions = new Map<string, InstitutionView>()
  /** Lote 17: o mural de cada instituição. */
  readonly mural = new Map<string, FakeMuralState>()
  readonly entries: (InstitutionStaffEntryView & { institutionId: string })[] = []
  /** Slugs que fingem já existir (para provar a nova tentativa). */
  readonly takenSlugs = new Set<string>()
  private seq = 0

  private id(): string {
    this.seq += 1
    return `00000000-0000-4000-8000-${String(this.seq).padStart(12, '0')}`
  }

  /** O pedido de sincronização do mural (como o banco: agora, mas 1 ms depois do anterior). */
  markMuralSync(institutionId: string): void {
    const state = this.mural.get(institutionId)
    if (state) state.requestedAt = Math.max(Date.now(), state.requestedAt + 1)
  }

  async createInstitution(input: NewInstitution): Promise<InstitutionView | null> {
    if (this.takenSlugs.has(input.slug)) return null
    if ([...this.institutions.values()].some((i) => i.slug === input.slug)) return null
    const now = new Date().toISOString()
    const view: InstitutionView = {
      id: this.id(),
      kind: input.kind,
      name: input.name,
      slug: input.slug,
      contractModes: [...input.contractModes],
      status: 'preparando',
      document: input.document,
      unitName: null,
      createdAt: now,
      updatedAt: now,
    }
    this.institutions.set(view.id, view)
    this.mural.set(view.id, {
      on: input.muralOn ?? institutionMuralDefaultOn(input.kind),
      requestedAt: Date.now(),
      syncedAt: null,
    })
    return view
  }

  async listInstitutions(filter: { kind?: InstitutionKind }): Promise<InstitutionView[]> {
    return [...this.institutions.values()]
      .filter((i) => !filter.kind || i.kind === filter.kind)
      .sort((a, b) => a.name.localeCompare(b.name))
  }

  async findInstitution(id: string): Promise<InstitutionDetailView | null> {
    const found = this.institutions.get(id)
    if (!found) return null
    return {
      ...found,
      pendingInvitations: 0,
      staffEntries: this.entries
        .filter((e) => e.institutionId === id)
        .map(({ institutionId: _, ...e }) => e),
    }
  }

  async updateInstitution(id: string, patch: InstitutionPatch): Promise<InstitutionView | null> {
    const found = this.institutions.get(id)
    if (!found) return null
    const updated = { ...found, ...patch, updatedAt: new Date().toISOString() }
    this.institutions.set(id, updated)
    // Lote 17: o nome e a situação vão ao mural (pedido de sincronização na mesma gravação).
    if (patch.name !== undefined || patch.status !== undefined) this.markMuralSync(id)
    return updated
  }

  async recordStaffEntry(
    institutionId: string,
    actor: StaffActor,
    reason: string,
  ): Promise<InstitutionStaffEntryView | null> {
    if (!this.institutions.has(institutionId)) return null
    const entry = {
      id: this.id(),
      actorId: actor.id,
      actorName: actor.name,
      reason,
      createdAt: new Date().toISOString(),
    }
    this.entries.push({ ...entry, institutionId })
    return entry
  }

  async countByStatus(): Promise<Record<string, number>> {
    const out: Record<string, number> = {}
    for (const i of this.institutions.values()) out[i.status] = (out[i.status] ?? 0) + 1
    return out
  }
}

// ── Convites (lote 11) ──────────────────────────────────────────────────────────────────────

type StoredInvitation = InvitationRecord & { tokenHash: string }

function strip(row: StoredInvitation): InvitationRecord {
  const { tokenHash: _, ...record } = row
  return { ...record }
}

/**
 * Os convites em memória, com as regras do banco que importam aqui: token único, um convite ABERTO
 * (pendente ou aceito) por e-mail em cada instituição, e o espaço de uma instituição sem ver os
 * convites de outra (a política de linha do banco).
 */
export class InMemoryInvitationStore implements InvitationLookupRepository {
  identity?: InMemoryIdentityIntentRepository
  readonly rows: StoredInvitation[] = []
  /**
   * E2: até quantos professores cabem na escola (o contrato em vigor; sem ele, 4). O falso da
   * escola (`in-memory-school.ts`) liga aqui o contrato dele.
   */
  teacherLimit: (institutionId: string) => number = () => SCHOOL_MAX_TEACHERS
  private seq = 0

  constructor(readonly staff: InMemoryStaffRepository) {}

  id(): string {
    this.seq += 1
    return `00000000-0000-4000-9000-${String(this.seq).padStart(12, '0')}`
  }

  /** Com `actingAs`, cada chamada confere antes o convite aceito de quem age (como o banco). */
  tenant(institutionId: string, actingAs?: TenantActingMember): TenantInstitutionRepository {
    const repo = new InMemoryTenantRepository(this, institutionId)
    if (!actingAs) return repo
    const check = () => {
      const accepted = this.rows.some(
        (r) =>
          r.institutionId === institutionId &&
          r.status === 'accepted' &&
          r.acceptedUserId === actingAs.userId &&
          actingAs.roles.includes(r.role),
      )
      if (!accepted) throw new StaffActorLeftError()
    }
    // Cada método é uma transação no banco: a conferência vem antes de cada um.
    return new Proxy(repo, {
      get(target, key, receiver) {
        const value = Reflect.get(target, key, receiver)
        if (typeof value !== 'function') return value
        return async (...args: unknown[]) => {
          check()
          return value.apply(target, args)
        }
      },
    })
  }

  byToken(tokenHash: string): StoredInvitation | undefined {
    return this.rows.find((r) => r.tokenHash === tokenHash)
  }

  async findByTokenHash(tokenHash: string): Promise<InvitationWithInstitution | null> {
    const row = this.byToken(tokenHash)
    const institution = row ? this.staff.institutions.get(row.institutionId) : undefined
    if (!row || !institution) return null
    return {
      invitation: strip(row),
      institution: {
        id: institution.id,
        name: institution.name,
        kind: institution.kind,
        status: institution.status,
        unitName: institution.unitName,
      },
    }
  }
}

class InMemoryTenantRepository implements TenantInstitutionRepository {
  constructor(
    private readonly store: InMemoryInvitationStore,
    readonly institutionId: string,
  ) {}

  private own(): StoredInvitation[] {
    return this.store.rows.filter((r) => r.institutionId === this.institutionId)
  }

  private find(id: string): StoredInvitation | undefined {
    return this.own().find((r) => r.id === id)
  }

  async institution(): Promise<InstitutionView | null> {
    return this.store.staff.institutions.get(this.institutionId) ?? null
  }

  async invitations(): Promise<InvitationRecord[]> {
    // Mais novos primeiro (a ordem de criação desempata o mesmo milissegundo).
    return this.own().slice().reverse().map(strip)
  }

  async staffEntries(): Promise<InstitutionStaffEntryView[]> {
    return []
  }

  async findInvitation(id: string): Promise<InvitationRecord | null> {
    const row = this.find(id)
    return row ? strip(row) : null
  }

  async openInvitationFor(email: string): Promise<InvitationRecord | null> {
    const row = this.own().find(
      (r) => r.email === email && (r.status === 'pending' || r.status === 'accepted'),
    )
    return row ? strip(row) : null
  }

  async createInvitation(input: NewInvitation): Promise<InvitationRecord> {
    if (this.store.byToken(input.tokenHash)) throw new Error('token repetido')
    if (await this.openInvitationFor(input.email)) throw new InvitationConflictError()
    // E2: o limite de professores do plano (convites enviados, também vencidos, ou aceitos).
    if (input.role === 'professor') {
      const max = this.store.teacherLimit(this.institutionId)
      const taken = this.own().filter(
        (r) => r.role === 'professor' && (r.status === 'pending' || r.status === 'accepted'),
      ).length
      if (taken >= max) throw new TeacherLimitError(max)
    }
    const row: StoredInvitation = {
      id: this.store.id(),
      institutionId: this.institutionId,
      email: input.email,
      role: input.role,
      status: 'pending',
      tokenHash: input.tokenHash,
      createdAt: new Date().toISOString(),
      expiresAt: input.expiresAt.toISOString(),
      acceptedAt: null,
      acceptedUserId: null,
      acceptedName: null,
      authLinkId: null,
      endedAt: null,
    }
    this.store.rows.push(row)
    return strip(row)
  }

  async renewInvitation(
    id: string,
    tokenHash: string,
    expiresAt: Date,
  ): Promise<InvitationRecord | null> {
    const row = this.find(id)
    if (row?.status !== 'pending') return null
    row.tokenHash = tokenHash
    row.expiresAt = expiresAt.toISOString()
    this.store.identity?.endEntity('invitation', id)
    return strip(row)
  }

  async revokeInvitation(id: string): Promise<InvitationRecord | null> {
    const row = this.find(id)
    if (row?.status !== 'pending') return null
    row.status = 'revoked'
    this.store.identity?.endEntity('invitation', id)
    return strip(row)
  }

  async markAccepted(
    id: string,
    tokenHash: string,
    acceptance: InvitationAcceptance,
  ): Promise<InvitationRecord | null> {
    const row = this.find(id)
    if (row?.status !== 'pending' || row.tokenHash !== tokenHash) return null
    row.status = 'accepted'
    row.acceptedAt = acceptance.acceptedAt.toISOString()
    row.acceptedUserId = acceptance.userId
    row.acceptedName = acceptance.name
    row.authLinkId = acceptance.authLinkId
    return strip(row)
  }

  async markEnded(id: string, endedAt: Date): Promise<InvitationRecord | null> {
    const row = this.find(id)
    if (row?.status !== 'accepted') return null
    row.status = 'ended'
    row.endedAt = endedAt.toISOString()
    this.store.identity?.endEntity('invitation', id)
    return strip(row)
  }

  async otherAcceptedWithLink(authLinkId: string, exceptInvitationId: string): Promise<boolean> {
    return this.own().some(
      (r) => r.authLinkId === authLinkId && r.status === 'accepted' && r.id !== exceptInvitationId,
    )
  }
}

type SaveLinkInput = {
  userId: string
  institutionId: string
  institutionKind: InstitutionKind
  role: import('@sistemazero/core/institutions').InstitutionStaffRole
}
type StudentLinkInput = {
  profileId: string
  institutionId: string
  institutionKind: InstitutionKind
  grade: import('@sistemazero/core/institutions').InstitutionGrade | null
}
type CheckLinkInput = Parameters<InstitutionsGateway['checkStaffLink']>[0]
type WallSyncInput = Parameters<InstitutionsGateway['syncInstitutionWall']>[1]

/** Um perfil de criança no auth de mentira. */
export interface FakeProfile {
  accountId: string
  name: string
  archived?: boolean
}

/**
 * A borda de mentira: grava os pedidos e responde como o auth (vínculo idempotente pelo mesmo
 * sujeito, instituição e papel não encerrado; 404 no encerrar de um id desconhecido; o dono do
 * perfil) e como o Messaging (202). `down` derruba o auth, `emailDown` derruba o e-mail,
 * `beforeSave` e `beforeStudentSave` seguram a gravação do vínculo (para montar corridas), e
 * `studentLinkStatus` força uma resposta (com o código do erro em `studentLinkCode`; sem ele, o corpo
 * vem vazio, como o de uma rota que a borda não conhece). A checagem do vínculo no auth
 * (`linkActive`, `down`). `calls` guarda a ordem das chamadas que mudam algo (o vínculo do aluno).
 * E1: o perfil criado pela inscrição, a liberação da cortesia, os pagantes, as idades e os postos
 * saíram.
 */
export class FakeInstitutionsGateway implements InstitutionsGateway {
  readonly saves: SaveLinkInput[] = []
  readonly studentSaves: StudentLinkInput[] = []
  readonly ends: string[] = []
  readonly emails: { input: SendEmailInput; idempotencyKey: string }[] = []
  readonly links = new Map<string, { key: string; ended: boolean; active?: boolean }>()
  readonly identityCommands: InstitutionIdentityCommand[] = []
  readonly identitySources = new Map<string, InstitutionIdentityCommand>()
  beforeIdentityApply: ((command: InstitutionIdentityCommand) => Promise<void>) | null = null
  /** Os perfis do auth (id → perfil). */
  readonly profiles = new Map<string, FakeProfile>()
  readonly ownershipChecks: { accountId: string; profileId: string }[] = []
  studentLinkStatus: number | null = null
  studentLinkCode: string | null = null
  down = false
  emailDown = false
  beforeSave: (() => Promise<void>) | null = null
  beforeStudentSave: (() => Promise<void>) | null = null
  /** As checagens do vínculo no auth. */
  readonly linkChecks: CheckLinkInput[] = []
  /** A ordem das chamadas que mudam algo: `studentLink`. */
  readonly calls: string[] = []
  linkActive = true
  /** E2: os papéis cujo vínculo o auth diz encerrado (`active: false`), mesmo com `linkActive`. */
  readonly inactiveLinkRoles = new Set<string>()
  /**
   * Lote 17: as sincronizações do mural pedidas ao hub, a versão guardada por instituição (como o
   * hub: só aplica a versão maior), `hubDown`/`hubStatus` forçam a falha e `beforeWallSync` roda
   * antes de responder (para montar a corrida de um pedido novo no meio do empurrão).
   */
  readonly wallSyncs: { institutionId: string; input: WallSyncInput }[] = []
  readonly hubVersions = new Map<string, number>()
  hubDown = false
  hubStatus: number | null = null
  beforeWallSync: (() => Promise<void>) | null = null
  private seq = 0
  private profileSeq = 0

  private openLink(key: string): GatewayResult {
    const open = [...this.links.entries()].find(([, link]) => link.key === key && !link.ended)
    if (open) return { status: 200, body: { link: { id: open[0] }, created: false } }
    this.seq += 1
    const id = `aaaaaaaa-0000-4000-8000-${String(this.seq).padStart(12, '0')}`
    this.links.set(id, { key, ended: false })
    return { status: 201, body: { link: { id }, created: true } }
  }

  async applyIdentitySource(command: InstitutionIdentityCommand): Promise<GatewayResult> {
    this.identityCommands.push(structuredClone(command))
    if (this.beforeIdentityApply) await this.beforeIdentityApply(command)
    if (this.down) return { status: 502, body: null }
    const scope = command.scope
    const key = `${scope.subjectId}:${scope.institutionId}:${scope.role}`
    if (command.state !== 'ended' && scope.subjectKind === 'profile') {
      const profile = this.profiles.get(scope.subjectId)
      if (!profile || profile.archived)
        return { status: 404, body: { error: { code: 'PROFILE_NOT_FOUND' } } }
    }
    if (command.state === 'prepared') {
      if (scope.subjectKind === 'profile') {
        this.studentSaves.push({
          profileId: scope.subjectId,
          institutionId: scope.institutionId,
          institutionKind: scope.institutionKind,
          grade: scope.grade,
        })
        this.calls.push('studentLink')
        if (this.beforeStudentSave) await this.beforeStudentSave()
        if (this.studentLinkStatus !== null)
          return {
            status: this.studentLinkStatus,
            body: { error: { code: this.studentLinkCode } },
          }
        const profile = this.profiles.get(scope.subjectId)
        if (!profile || profile.archived)
          return { status: 404, body: { error: { code: 'PROFILE_NOT_FOUND' } } }
      } else {
        this.saves.push({
          userId: scope.subjectId,
          institutionId: scope.institutionId,
          institutionKind: scope.institutionKind,
          role: scope.role as SaveLinkInput['role'],
        })
        if (this.beforeSave) await this.beforeSave()
      }
    }
    const previous = this.identitySources.get(command.sourceRef)
    if (!previous || previous.version < command.version)
      this.identitySources.set(command.sourceRef, structuredClone(command))
    const source = this.identitySources.get(command.sourceRef)!
    const aggregate = [...this.identitySources.values()].filter(
      (row) => `${row.scope.subjectId}:${row.scope.institutionId}:${row.scope.role}` === key,
    )
    const active = aggregate.some((row) => row.state === 'active')
    const prepared = aggregate.some((row) => row.state === 'prepared')
    let open = [...this.links.entries()].find(([, row]) => row.key === key && !row.ended)
    if (!open && (active || prepared)) {
      const saved = this.openLink(key).body as { link: { id: string } }
      open = [saved.link.id, this.links.get(saved.link.id)!]
    }
    if (open) {
      open[1].active = active
      open[1].ended = !active && !prepared
    }
    if (command.state === 'ended' && open?.[1].ended) this.ends.push(open[0])
    return {
      status: 200,
      body: {
        sourceRef: source.sourceRef,
        version: source.version,
        state: source.state,
        linkId: open?.[0] ?? null,
        active,
      },
    }
  }

  /** Um perfil de criança que já existe na conta. */
  addProfile(accountId: string, name: string, archived = false): string {
    this.profileSeq += 1
    const id = `cccccccc-0000-4000-8000-${String(this.profileSeq).padStart(12, '0')}`
    this.profiles.set(id, { accountId, name, archived })
    return id
  }

  async saveStaffLink(input: SaveLinkInput): Promise<GatewayResult> {
    this.saves.push(input)
    if (this.beforeSave) await this.beforeSave()
    if (this.down) return { status: 502, body: { error: { code: 'GATEWAY_UNREACHABLE' } } }
    return this.openLink(`${input.userId}:${input.institutionId}:${input.role}`)
  }

  async saveStudentLink(input: StudentLinkInput): Promise<GatewayResult> {
    this.studentSaves.push(input)
    this.calls.push('studentLink')
    if (this.beforeStudentSave) await this.beforeStudentSave()
    if (this.down) return { status: 502, body: { error: { code: 'GATEWAY_UNREACHABLE' } } }
    if (this.studentLinkStatus !== null) {
      const code = this.studentLinkCode
      return { status: this.studentLinkStatus, body: code ? { error: { code } } : null }
    }
    const profile = this.profiles.get(input.profileId)
    if (!profile || profile.archived) {
      return { status: 404, body: { error: { code: 'PROFILE_NOT_FOUND' } } }
    }
    return this.openLink(`${input.profileId}:${input.institutionId}:aluno`)
  }

  async profileOwnership(input: { accountId: string; profileId: string }): Promise<GatewayResult> {
    this.ownershipChecks.push(input)
    if (this.down) return { status: 502, body: { error: { code: 'GATEWAY_UNREACHABLE' } } }
    const profile = this.profiles.get(input.profileId)
    if (!profile || profile.archived || profile.accountId !== input.accountId) {
      return { status: 200, body: { valid: false } }
    }
    return { status: 200, body: { valid: true, name: 'Criador(a)', fullName: profile.name } }
  }

  async endLink(linkId: string): Promise<GatewayResult> {
    this.ends.push(linkId)
    if (this.down) return { status: 502, body: null }
    const link = this.links.get(linkId)
    if (!link) return { status: 404, body: { error: { code: 'INSTITUTION_LINK_NOT_FOUND' } } }
    link.ended = true
    return { status: 200, body: { link: { id: linkId } } }
  }

  async sendEmail(input: SendEmailInput, idempotencyKey: string): Promise<GatewayResult> {
    this.emails.push({ input, idempotencyKey })
    if (this.emailDown) return { status: 503, body: null }
    return { status: 202, body: { id: 'mensagem' } }
  }

  async checkStaffLink(input: CheckLinkInput): Promise<GatewayResult> {
    this.linkChecks.push(input)
    if (this.down) return { status: 502, body: { error: { code: 'GATEWAY_UNREACHABLE' } } }
    const active = this.linkActive && !this.inactiveLinkRoles.has(input.role)
    return { status: 200, body: { active, links: [] } }
  }

  async syncInstitutionWall(institutionId: string, input: WallSyncInput): Promise<GatewayResult> {
    this.wallSyncs.push({
      institutionId,
      input: { ...input, participants: [...input.participants] },
    })
    if (this.beforeWallSync) {
      const hook = this.beforeWallSync
      this.beforeWallSync = null
      await hook()
    }
    if (this.hubDown) return { status: 502, body: { error: { code: 'GATEWAY_UNREACHABLE' } } }
    if (this.hubStatus !== null) {
      return { status: this.hubStatus, body: { error: { code: 'NOT_FOUND' } } }
    }
    const applied = input.version > (this.hubVersions.get(institutionId) ?? 0)
    if (applied) this.hubVersions.set(institutionId, input.version)
    return { status: 200, body: { applied, spaceSlug: `mural-${institutionId}` } }
  }

  /** Lote 18: o members sem conjuntos (o `FakeAssignmentsGateway` os programa). */
  async lessonSets(): Promise<GatewayResult> {
    return { status: 200, body: { sets: [] } }
  }

  async lessonSet(_lessonSetId: string): Promise<GatewayResult> {
    return { status: 404, body: { error: { code: 'LESSON_SET_NOT_FOUND' } } }
  }

  async lessonEvidence(_input: LessonEvidenceCall): Promise<GatewayResult> {
    return { status: 502, body: { error: { code: 'GATEWAY_UNREACHABLE' } } }
  }
}

// ── Inscrições (lote 14) ────────────────────────────────────────────────────────────────────

/** O único parcial das abertas da mesma criança (o banco recusaria a gravação). */
export class OpenEnrollmentConflict extends Error {
  constructor() {
    super('Já existe uma inscrição aberta desta criança nesta instituição')
    this.name = 'OpenEnrollmentConflict'
  }
}

/** O que `seed` grava (E1: a inscrição pelo código saiu; os testes semeiam direto na loja). */
export interface SeedEnrollmentInput {
  institutionId: string
  accountId: string
  status?: 'aguardando_pagamento' | 'aguardando_crianca' | 'confirmada'
  childName?: string
  /** O perfil da confirmada (sem ele, um perfil novo no auth de mentira, quando há `gateway`). */
  profileId?: string
  grade?: InstitutionGrade | null
  professionalUserId?: string | null
  professionalName?: string | null
  authorizationText?: string
}

/** Uma regra do banco (CHECK) foi violada: o serviço tentou gravar algo que o Postgres recusaria. */
export class CheckViolation extends Error {
  constructor(rule: string) {
    super(`CHECK ${rule}`)
    this.name = 'CheckViolation'
  }
}

const OPEN_STATUSES = new Set<string>(INSTITUTION_ENROLLMENT_OPEN_STATUSES)

/** Os CHECKs de regra da tabela `enrollments` (a mesma régua da migration 0003). */
function assertEnrollmentRules(row: EnrollmentRecord): void {
  if (
    row.status === 'confirmada' &&
    (row.profileId === null || row.authLinkId === null || row.confirmedAt === null)
  )
    throw new CheckViolation('enrollments_confirmed_check')
  if (row.status === 'aguardando_crianca' && row.confirmedAt === null)
    throw new CheckViolation('enrollments_waiting_child_check')
  if ((row.status === 'cancelada' || row.status === 'encerrada') !== (row.endedAt !== null))
    throw new CheckViolation('enrollments_ended_check')
  if (
    row.childBirthDate !== null &&
    !(row.status === 'aguardando_pagamento' && row.profileId === null)
  )
    throw new CheckViolation('enrollments_birth_check')
  if (row.authorizationText.length > 2000)
    throw new CheckViolation('enrollments_authorization_text_check')
  if (!/^(profile:[0-9a-f-]{36}|novo:[0-9a-f]{64})$/.test(row.childRef))
    throw new CheckViolation('enrollments_child_ref_check')
  // Lote 17: a autorização do mural só na confirmada (com o perfil).
  if (row.muralConsentAt !== null && !(row.status === 'confirmada' && row.profileId !== null))
    throw new CheckViolation('enrollments_mural_consent_check')
}

/**
 * As inscrições em memória, com as regras do banco que importam aqui: uma ABERTA por criança em
 * cada instituição (o único parcial), os CHECKs de regra, e o espaço de uma instituição sem ver as
 * inscrições de outra (a política de linha). `seed` grava direto (a inscrição pelo código saiu).
 */
export class InMemoryEnrollmentStore implements EnrollmentRepository {
  identity?: InMemoryIdentityIntentRepository
  readonly rows: EnrollmentRecord[] = []
  private seq = 0
  private linkSeq = 0

  constructor(
    readonly staff: InMemoryStaffRepository,
    readonly invitations: InMemoryInvitationStore,
  ) {}

  id(): string {
    this.seq += 1
    return `eeeeeeee-0000-4000-8000-${String(this.seq).padStart(12, '0')}`
  }

  tenant(institutionId: string): EnrollmentTenantRepository {
    return new InMemoryEnrollmentTenant(this, institutionId)
  }

  private institutionOf(id: string): EnrollmentInstitution | null {
    const found = this.staff.institutions.get(id)
    return found
      ? {
          id: found.id,
          name: found.name,
          kind: found.kind,
          status: found.status,
          contractModes: [...found.contractModes],
          muralOn: this.staff.mural.get(found.id)?.on ?? false,
        }
      : null
  }

  context(row: EnrollmentRecord): EnrollmentWithContext | null {
    const institution = this.institutionOf(row.institutionId)
    if (!institution) return null
    return { enrollment: { ...row }, institution }
  }

  /**
   * Grava uma inscrição direto na loja, como o banco guardaria: esperando o pagamento (com a criança
   * nova), esperando a criança ou confirmada (com o perfil, o vínculo e a data).
   */
  seed(input: SeedEnrollmentInput, gateway?: FakeInstitutionsGateway): EnrollmentRecord {
    const status = input.status ?? 'confirmada'
    const childName = input.childName ?? 'Theo Lima'
    const now = new Date().toISOString()
    let profileId: string | null = null
    if (status === 'confirmada') {
      profileId = input.profileId ?? gateway?.addProfile(input.accountId, childName) ?? null
      if (!profileId) throw new Error('seed: a confirmada precisa de um perfil')
    }
    this.linkSeq += 1
    return this.insert({
      id: this.id(),
      institutionId: input.institutionId,
      accountId: input.accountId,
      profileId,
      childName,
      childBirthDate: status === 'aguardando_pagamento' ? '2017-04-10' : null,
      childRef: profileId ? `profile:${profileId}` : `novo:${String(this.seq).padStart(64, '0')}`,
      grade: input.grade ?? null,
      professionalUserId: input.professionalUserId ?? null,
      professionalName: input.professionalName ?? null,
      status,
      authorizationVersion: ENROLLMENT_AUTHORIZATION_VERSION,
      authorizationText: input.authorizationText ?? 'Texto da autorização.',
      authorizedAt: now,
      authLinkId:
        status === 'confirmada'
          ? `bbbbbbbb-0000-4000-8000-${String(this.linkSeq).padStart(12, '0')}`
          : null,
      confirmedAt: status === 'aguardando_pagamento' ? null : now,
      endedAt: null,
      endedBy: null,
      createdAt: now,
      updatedAt: now,
      muralConsentAt: null,
    })
  }

  private contexts(rows: EnrollmentRecord[]): EnrollmentWithContext[] {
    return rows
      .slice()
      .reverse()
      .flatMap((row) => {
        const ctx = this.context(row)
        return ctx ? [ctx] : []
      })
  }

  /** Grava a mudança, conferindo o único parcial (lança `OpenEnrollmentConflict`) e os CHECKs. */
  write(row: EnrollmentRecord, next: Partial<EnrollmentRecord>): EnrollmentRecord {
    const candidate = { ...row, ...next, updatedAt: new Date().toISOString() }
    assertEnrollmentRules(candidate)
    if (
      OPEN_STATUSES.has(candidate.status) &&
      this.rows.some(
        (r) =>
          r.id !== row.id &&
          OPEN_STATUSES.has(r.status) &&
          r.institutionId === candidate.institutionId &&
          r.accountId === candidate.accountId &&
          r.childRef === candidate.childRef,
      )
    )
      throw new OpenEnrollmentConflict()
    Object.assign(row, candidate)
    return { ...row }
  }

  insert(row: EnrollmentRecord): EnrollmentRecord {
    assertEnrollmentRules(row)
    if (
      this.rows.some(
        (r) =>
          OPEN_STATUSES.has(r.status) &&
          r.institutionId === row.institutionId &&
          r.accountId === row.accountId &&
          r.childRef === row.childRef,
      )
    )
      throw new OpenEnrollmentConflict()
    this.rows.push(row)
    return { ...row }
  }

  async findForAccount(id: string, accountId: string): Promise<EnrollmentWithContext | null> {
    const row = this.rows.find((r) => r.id === id && r.accountId === accountId)
    return row ? this.context(row) : null
  }

  async listForAccount(accountId: string, limit: number): Promise<EnrollmentWithContext[]> {
    return this.contexts(this.rows.filter((r) => r.accountId === accountId)).slice(0, limit)
  }

  async findOpenByChild(
    institutionId: string,
    accountId: string,
    childRef: string,
  ): Promise<EnrollmentRecord | null> {
    const row = this.rows.find(
      (r) =>
        r.institutionId === institutionId &&
        r.accountId === accountId &&
        r.childRef === childRef &&
        OPEN_STATUSES.has(r.status),
    )
    return row ? { ...row } : null
  }
}

class InMemoryEnrollmentTenant implements EnrollmentTenantRepository {
  constructor(
    private readonly store: InMemoryEnrollmentStore,
    readonly institutionId: string,
  ) {}

  /** A política de linha: só as desta instituição, e das escritas da família, só as da conta. */
  private own(id: string, accountId: string): EnrollmentRecord | undefined {
    return this.store.rows.find(
      (r) => r.id === id && r.institutionId === this.institutionId && r.accountId === accountId,
    )
  }

  async cancel(id: string, accountId: string, at: Date): Promise<EnrollmentRecord | null> {
    const row = this.own(id, accountId)
    if (row?.status !== 'aguardando_pagamento') return null
    this.store.identity?.endEntity('enrollment', id)
    return this.store.write(row, {
      status: 'cancelada',
      endedAt: at.toISOString(),
      endedBy: 'familia',
      childBirthDate: null,
    })
  }

  async end(id: string, accountId: string, at: Date): Promise<EnrollmentRecord | null> {
    const row = this.own(id, accountId)
    if (!row || !(['confirmada', 'aguardando_crianca'] as string[]).includes(row.status))
      return null
    const hadConsent = row.muralConsentAt !== null
    this.store.identity?.endEntity('enrollment', id)
    const saved = this.store.write(row, {
      status: 'encerrada',
      endedAt: at.toISOString(),
      endedBy: 'familia',
      // Lote 17: a autorização sai no mesmo UPDATE (o CHECK recusaria).
      muralConsentAt: null,
    })
    if (hadConsent) this.store.staff.markMuralSync(this.institutionId)
    return saved
  }

  async setMuralConsent(
    id: string,
    accountId: string,
    consent: boolean,
  ): Promise<{ record: EnrollmentRecord; changed: boolean } | null> {
    const row = this.own(id, accountId)
    if (row?.status !== 'confirmada') return null
    if ((row.muralConsentAt !== null) === consent) return { record: { ...row }, changed: false }
    const record = this.store.write(row, {
      muralConsentAt: consent ? new Date().toISOString() : null,
    })
    this.store.staff.markMuralSync(this.institutionId)
    return { record, changed: true }
  }

  /** Lote 19: a inscrição pelo id, só desta instituição (a política de linha), sem a conta. */
  private inSpace(id: string): EnrollmentRecord | undefined {
    return this.store.rows.find((r) => r.id === id && r.institutionId === this.institutionId)
  }

  async findInSpace(id: string): Promise<EnrollmentRecord | null> {
    const row = this.inSpace(id)
    return row ? { ...row } : null
  }

  async endByInstitution(id: string, at: Date): Promise<EnrollmentRecord | null> {
    const row = this.inSpace(id)
    if (row?.status !== 'confirmada') return null
    const hadConsent = row.muralConsentAt !== null
    this.store.identity?.endEntity('enrollment', id)
    const saved = this.store.write(row, {
      status: 'encerrada',
      endedAt: at.toISOString(),
      endedBy: 'instituicao',
      // A autorização sai no mesmo UPDATE (o CHECK recusaria).
      muralConsentAt: null,
    })
    if (hadConsent) this.store.staff.markMuralSync(this.institutionId)
    return saved
  }
}

/** O serviço da inscrição sobre a loja em memória (para os testes que só precisam montar o app). */
export function inMemoryEnrollments(
  staff: InMemoryStaffRepository,
  invitations: InMemoryInvitationStore,
  gateway: InstitutionsGateway = new FakeInstitutionsGateway(),
) {
  const store = new InMemoryEnrollmentStore(staff, invitations)
  const service = new InstitutionEnrollmentService({
    identity: inMemoryIdentity(store, gateway),
    repo: store,
    tenant: (id) => store.tenant(id),
    gateway,
    logger: silentLogger,
  })
  return { store, service }
}
