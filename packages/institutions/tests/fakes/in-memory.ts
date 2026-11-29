import type { InstitutionIdentityCommand } from '@sistemazero/core/institutions'
import {
  CODE_PLAN_ELIGIBLE_ENROLLMENT_STATUSES,
  INSTITUTION_ENROLLMENT_OPEN_STATUSES,
  type InstitutionCodeView,
  type InstitutionDetailView,
  type InstitutionKind,
  type InstitutionStaffEntryView,
  type InstitutionView,
  institutionMuralDefaultOn,
} from '@sistemazero/core/institutions'
import type { Logger } from '@sistemazero/core/logging'
import { InstitutionEnrollmentService } from '../../src/application/institution-enrollment.service'
import {
  type CodeWithInstitution,
  EnrollmentConflictError,
  type EnrollmentInstitution,
  type EnrollmentPlanInput,
  type EnrollmentRecord,
  type EnrollmentRepository,
  type EnrollmentTenantRepository,
  type EnrollmentWithContext,
  type NewEnrollment,
  type PendingEnrollmentPatch,
  type ProfessionalRecord,
} from '../../src/domain/enrollment'
import {
  InstitutionCodeTakenError,
  type InstitutionPatch,
  type InvitationAcceptance,
  InvitationConflictError,
  type InvitationLookupRepository,
  type InvitationRecord,
  type InvitationWithInstitution,
  type NewInstitution,
  type NewInvitation,
  type StaffActor,
  type StaffInstitutionRepository,
  type TenantInstitutionRepository,
} from '../../src/domain/institution'
import type {
  GatewayResult,
  InstitutionsGateway,
  LessonEvidenceCall,
  SendEmailInput,
} from '../../src/domain/invitation'
import { type InMemoryIdentityIntentRepository, inMemoryIdentity } from './in-memory-identity'

export const silentLogger: Logger = {
  debug: () => {},
  info: () => {},
  warn: () => {},
  error: () => {},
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

/** Repositório da equipe em memória (as regras do banco que importam aqui: slug e código únicos). */
export class InMemoryStaffRepository implements StaffInstitutionRepository {
  readonly institutions = new Map<string, InstitutionView>()
  /** Lote 17: o mural de cada instituição. */
  readonly mural = new Map<string, FakeMuralState>()
  readonly codes = new Map<string, InstitutionCodeView & { institutionId: string }>()
  readonly entries: (InstitutionStaffEntryView & { institutionId: string })[] = []
  /** Slugs que fingem já existir (para provar a nova tentativa). */
  readonly takenSlugs = new Set<string>()
  /** Códigos que fingem já existir. */
  readonly takenCodes = new Set<string>()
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
      codes: [...this.codes.values()]
        .filter((c) => c.institutionId === id)
        .map(({ institutionId: _, ...c }) => c),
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

  async createCode(
    institutionId: string,
    code: string,
    _createdBy: string,
  ): Promise<InstitutionCodeView | null> {
    if (!this.institutions.has(institutionId)) return null
    if (this.takenCodes.has(code) || this.codes.has(code)) throw new InstitutionCodeTakenError()
    const view = {
      id: this.id(),
      code,
      status: 'active' as const,
      createdAt: new Date().toISOString(),
    }
    this.codes.set(code, { ...view, institutionId })
    return view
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
  private seq = 0

  constructor(readonly staff: InMemoryStaffRepository) {}

  id(): string {
    this.seq += 1
    return `00000000-0000-4000-9000-${String(this.seq).padStart(12, '0')}`
  }

  tenant(institutionId: string): TenantInstitutionRepository {
    return new InMemoryTenantRepository(this, institutionId)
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

  async codes(): Promise<InstitutionCodeView[]> {
    return []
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
type CreateProfileInput = Parameters<InstitutionsGateway['createChildProfile']>[0]
type GrantCourtesyInput = Parameters<InstitutionsGateway['grantCourtesy']>[0]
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
 * sujeito, instituição e papel não encerrado; 404 no encerrar de um id desconhecido; perfil criado
 * uma vez por `requestId` e dentro do teto `profileLimit`) e como o Messaging (202). `down` derruba
 * o auth, `emailDown` derruba o e-mail, `beforeSave` e `beforeStudentSave` seguram a gravação do
 * vínculo (para montar corridas), e `createProfileStatus`/`studentLinkStatus` forçam uma resposta
 * (com o código do erro em `createProfileCode`/`studentLinkCode`; sem ele, o corpo vem vazio, como
 * o de uma rota que a borda não conhece). Lote 16: o `grant-manual` do members (idempotente pelo
 * `x-delivery-id`; `membersDown` e `grantStatus` forçam a falha), a rota dos pagantes (as contas
 * de `payingAccounts`; `payersStatus` força a resposta) e a checagem do vínculo no auth
 * (`linkActive`, `down`). `calls` guarda a ordem das chamadas (concessão, perfil, vínculo).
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
  readonly profileRequests: CreateProfileInput[] = []
  readonly ownershipChecks: { accountId: string; profileId: string }[] = []
  /** Teto de perfis por conta (`null` = sem teto). */
  profileLimit: number | null = null
  createProfileStatus: number | null = null
  createProfileCode: string | null = null
  studentLinkStatus: number | null = null
  studentLinkCode: string | null = null
  down = false
  emailDown = false
  beforeSave: (() => Promise<void>) | null = null
  beforeStudentSave: (() => Promise<void>) | null = null
  /** Lote 16: as liberações pedidas ao members, as perguntas dos pagantes e as checagens. */
  readonly grants: GrantCourtesyInput[] = []
  readonly payerQueries: string[][] = []
  readonly linkChecks: CheckLinkInput[] = []
  /** As contas que pagam o plano pelo código (o que o members responderia). */
  readonly payingAccounts = new Set<string>()
  /** A ordem das chamadas que mudam algo: `grant`, `profile`, `studentLink`. */
  readonly calls: string[] = []
  membersDown = false
  grantStatus: number | null = null
  payersStatus: number | null = null
  linkActive = true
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
  private readonly deliveries = new Set<string>()
  private readonly byRequest = new Map<string, string>()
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

  async createChildProfile(input: CreateProfileInput): Promise<GatewayResult> {
    this.profileRequests.push(input)
    this.calls.push('profile')
    if (this.down) return { status: 502, body: { error: { code: 'GATEWAY_UNREACHABLE' } } }
    if (this.createProfileStatus !== null) {
      const code = this.createProfileCode
      return { status: this.createProfileStatus, body: code ? { error: { code } } : null }
    }
    const key = `${input.accountId}:${input.requestId}`
    const existing = this.byRequest.get(key)
    if (existing) return { status: 201, body: { profile: { id: existing, name: input.name } } }
    const count = [...this.profiles.values()].filter(
      (p) => p.accountId === input.accountId && !p.archived,
    ).length
    if (this.profileLimit !== null && count >= this.profileLimit) {
      return { status: 409, body: { error: { code: 'PROFILE_LIMIT_REACHED' } } }
    }
    const id = this.addProfile(input.accountId, input.name)
    this.byRequest.set(key, id)
    return { status: 201, body: { profile: { id, name: input.name } } }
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

  async grantCourtesy(input: GrantCourtesyInput): Promise<GatewayResult> {
    this.grants.push(input)
    this.calls.push('grant')
    if (this.membersDown) return { status: 502, body: { error: { code: 'GATEWAY_UNREACHABLE' } } }
    if (this.grantStatus !== null) {
      return { status: this.grantStatus, body: { ok: false, error: 'FORCADO' } }
    }
    if (this.deliveries.has(input.deliveryId))
      return { status: 200, body: { ok: true, deduped: true } }
    this.deliveries.add(input.deliveryId)
    return { status: 200, body: { ok: true, granted: 9 } }
  }

  async codePlanPayers(accountIds: readonly string[]): Promise<GatewayResult> {
    this.payerQueries.push([...accountIds])
    if (this.membersDown) return { status: 502, body: { error: { code: 'GATEWAY_UNREACHABLE' } } }
    if (this.payersStatus !== null) return { status: this.payersStatus, body: null }
    return { status: 200, body: { payers: accountIds.filter((id) => this.payingAccounts.has(id)) } }
  }

  async checkStaffLink(input: CheckLinkInput): Promise<GatewayResult> {
    this.linkChecks.push(input)
    if (this.down) return { status: 502, body: { error: { code: 'GATEWAY_UNREACHABLE' } } }
    return { status: 200, body: { active: this.linkActive, links: [] } }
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

  /**
   * Lote 19: as idades (o auth: perfil → anos; ausente = `null`) e os postos guardados (o members).
   * `down` derruba o auth e `membersDown` o members; `agesStatus`/`levelsStatus` forçam a resposta.
   */
  readonly ages = new Map<string, number | null>()
  readonly levels = new Map<string, string | null>()
  readonly ageCalls: string[][] = []
  readonly levelCalls: string[][] = []
  agesStatus: number | null = null
  levelsStatus: number | null = null

  async profileAges(profileIds: readonly string[]): Promise<GatewayResult> {
    this.ageCalls.push([...profileIds])
    if (this.down) return { status: 502, body: { error: { code: 'GATEWAY_UNREACHABLE' } } }
    if (this.agesStatus !== null) return { status: this.agesStatus, body: null }
    return {
      status: 200,
      body: {
        ages: profileIds.map((profileId) => ({ profileId, age: this.ages.get(profileId) ?? null })),
      },
    }
  }

  async journeyLevels(profileIds: readonly string[]): Promise<GatewayResult> {
    this.levelCalls.push([...profileIds])
    if (this.membersDown) return { status: 502, body: { error: { code: 'GATEWAY_UNREACHABLE' } } }
    if (this.levelsStatus !== null) return { status: this.levelsStatus, body: null }
    return {
      status: 200,
      body: {
        levels: profileIds.map((profileId) => ({
          profileId,
          level: this.levels.get(profileId) ?? null,
        })),
      },
    }
  }
}

// ── Inscrições pelo código (lote 14) ────────────────────────────────────────────────────────

/** A linha do plano em memória (a instituição não lê). */
export interface StoredPlan extends EnrollmentPlanInput {
  enrollmentId: string
  institutionId: string
  accountId: string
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
 * cada instituição (o único parcial), um `pagamento` por lead, os CHECKs de regra, e o espaço de
 * uma instituição sem ver as inscrições de outra (a política de linha). `beforeCreate` roda antes
 * de gravar (para montar a corrida de duas abas).
 */
export class InMemoryEnrollmentStore implements EnrollmentRepository {
  identity?: InMemoryIdentityIntentRepository
  readonly rows: EnrollmentRecord[] = []
  readonly plans: StoredPlan[] = []
  beforeCreate: (() => Promise<void>) | null = null
  private seq = 0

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
    const code = [...this.staff.codes.values()].find((c) => c.id === row.codeId)
    const institution = this.institutionOf(row.institutionId)
    if (!code || !institution) return null
    return {
      enrollment: { ...row },
      code: { code: code.code, status: code.status },
      institution,
    }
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

  /** Grava a mudança, conferindo o único parcial (lança `EnrollmentConflictError`) e os CHECKs. */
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
      throw new EnrollmentConflictError()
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
      throw new EnrollmentConflictError()
    this.rows.push(row)
    return { ...row }
  }

  /** A régua do `writePlan` do banco (lote 16: a `cortesia` como o `plano-existente`). */
  writePlan(row: EnrollmentRecord, plan: EnrollmentPlanInput): void {
    const own = this.plans.find((p) => p.enrollmentId === row.id)
    const leadTaken =
      plan.source === 'pagamento' &&
      this.plans.some(
        (p) => p.source === 'pagamento' && p.leadId === plan.leadId && p.enrollmentId !== row.id,
      )
    if (!own) {
      this.plans.push({
        ...plan,
        source: leadTaken ? 'plano-existente' : plan.source,
        enrollmentId: row.id,
        institutionId: row.institutionId,
        accountId: row.accountId,
      })
      return
    }
    if (
      (own.source === 'plano-existente' || own.source === 'cortesia') &&
      plan.source === 'pagamento' &&
      !leadTaken
    ) {
      Object.assign(own, {
        source: 'pagamento',
        sku: plan.sku,
        offerSlug: plan.offerSlug,
        leadId: plan.leadId,
      })
    }
  }

  async findCode(code: string): Promise<CodeWithInstitution | null> {
    const found = this.staff.codes.get(code)
    const institution = found ? this.institutionOf(found.institutionId) : null
    if (!found || !institution) return null
    return { code: { id: found.id, code: found.code, status: found.status }, institution }
  }

  async findForAccount(id: string, accountId: string): Promise<EnrollmentWithContext | null> {
    const row = this.rows.find((r) => r.id === id && r.accountId === accountId)
    return row ? this.context(row) : null
  }

  async listForAccount(accountId: string, limit: number): Promise<EnrollmentWithContext[]> {
    return this.contexts(this.rows.filter((r) => r.accountId === accountId)).slice(0, limit)
  }

  async listOpenForAccountAt(
    accountId: string,
    institutionId: string,
  ): Promise<EnrollmentWithContext[]> {
    return this.contexts(
      this.rows.filter(
        (r) =>
          r.accountId === accountId &&
          r.institutionId === institutionId &&
          OPEN_STATUSES.has(r.status),
      ),
    )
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

  async findWithContext(id: string): Promise<EnrollmentWithContext | null> {
    const row = this.rows.find((r) => r.id === id)
    return row ? this.context(row) : null
  }

  async listCodePlanCandidates(accountId: string, limit: number): Promise<EnrollmentWithContext[]> {
    const eligible = new Set<string>(CODE_PLAN_ELIGIBLE_ENROLLMENT_STATUSES)
    return this.rows
      .filter((r) => r.accountId === accountId && eligible.has(r.status))
      .sort(
        (a, b) =>
          (a.confirmedAt ?? '').localeCompare(b.confirmedAt ?? '') || a.id.localeCompare(b.id),
      )
      .flatMap((row) => {
        const ctx = this.context(row)
        return ctx ? [ctx] : []
      })
      .slice(0, limit)
  }

  async confirm(input: {
    enrollmentId: string
    profileId: string
    authLinkId: string
    plan: EnrollmentPlanInput
  }): Promise<EnrollmentRecord | null> {
    const row = this.rows.find((r) => r.id === input.enrollmentId)
    if (!row || !(['aguardando_pagamento', 'aguardando_crianca'] as string[]).includes(row.status))
      return null
    const saved = this.write(row, {
      status: 'confirmada',
      profileId: input.profileId,
      authLinkId: input.authLinkId,
      childRef: `profile:${input.profileId}`,
      childBirthDate: null,
      confirmedAt: new Date().toISOString(),
    })
    this.writePlan(row, input.plan)
    return saved
  }

  async waitForChild(id: string, plan: EnrollmentPlanInput): Promise<EnrollmentRecord | null> {
    const row = this.rows.find((r) => r.id === id)
    if (row?.status !== 'aguardando_pagamento') return null
    const saved = this.write(row, {
      status: 'aguardando_crianca',
      childBirthDate: null,
      confirmedAt: new Date().toISOString(),
    })
    this.writePlan(row, plan)
    return saved
  }

  async ensurePlan(id: string, plan: EnrollmentPlanInput): Promise<void> {
    const row = this.rows.find((r) => r.id === id)
    if (row?.confirmedAt) this.writePlan(row, plan)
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

  private professionalRows() {
    return this.store.invitations.rows.filter(
      (r) =>
        r.institutionId === this.institutionId &&
        r.status === 'accepted' &&
        r.role === 'profissional' &&
        r.acceptedUserId !== null,
    )
  }

  async professionals(): Promise<ProfessionalRecord[]> {
    return this.professionalRows().map((r) => ({
      invitationId: r.id,
      userId: r.acceptedUserId ?? '',
      name: r.acceptedName,
    }))
  }

  async findProfessional(invitationId: string): Promise<ProfessionalRecord | null> {
    const row = this.professionalRows().find((r) => r.id === invitationId)
    return row
      ? { invitationId: row.id, userId: row.acceptedUserId ?? '', name: row.acceptedName }
      : null
  }

  async createEnrollment(input: NewEnrollment): Promise<EnrollmentRecord> {
    if (this.store.beforeCreate) {
      const hook = this.store.beforeCreate
      this.store.beforeCreate = null
      await hook()
    }
    const now = new Date().toISOString()
    return this.store.insert({
      id: this.store.id(),
      institutionId: this.institutionId,
      codeId: input.codeId,
      accountId: input.accountId,
      profileId: input.profileId,
      childName: input.childName,
      childBirthDate: input.childBirthDate,
      childRef: input.childRef,
      grade: input.grade,
      professionalUserId: input.professionalUserId,
      professionalName: input.professionalName,
      status: 'aguardando_pagamento',
      authorizationVersion: input.authorizationVersion,
      authorizationText: input.authorizationText,
      authorizedAt: input.authorizedAt.toISOString(),
      authLinkId: null,
      confirmedAt: null,
      endedAt: null,
      endedBy: null,
      createdAt: now,
      updatedAt: now,
      muralConsentAt: null,
    })
  }

  async updatePending(
    id: string,
    accountId: string,
    patch: PendingEnrollmentPatch,
  ): Promise<EnrollmentRecord | null> {
    const row = this.own(id, accountId)
    if (row?.status !== 'aguardando_pagamento') return null
    this.store.identity?.endEntity('enrollment', id)
    return this.store.write(row, { ...patch, authorizedAt: patch.authorizedAt.toISOString() })
  }

  async chooseChild(
    id: string,
    accountId: string,
    child: { profileId: string; name: string; authLinkId: string },
  ): Promise<EnrollmentRecord | null> {
    const row = this.own(id, accountId)
    if (row?.status !== 'aguardando_crianca') return null
    return this.store.write(row, {
      status: 'confirmada',
      profileId: child.profileId,
      childName: child.name,
      childRef: `profile:${child.profileId}`,
      authLinkId: child.authLinkId,
    })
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
