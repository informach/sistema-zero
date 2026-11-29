import type {
  InstitutionCodeView,
  InstitutionDetailView,
  InstitutionKind,
  InstitutionStaffEntryView,
  InstitutionView,
} from '@sistemazero/core/institutions'
import type { Logger } from '@sistemazero/core/logging'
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
  SendEmailInput,
} from '../../src/domain/invitation'

export const silentLogger: Logger = {
  debug: () => {},
  info: () => {},
  warn: () => {},
  error: () => {},
}

/** Repositório da equipe em memória (as regras do banco que importam aqui: slug e código únicos). */
export class InMemoryStaffRepository implements StaffInstitutionRepository {
  readonly institutions = new Map<string, InstitutionView>()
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
    return strip(row)
  }

  async revokeInvitation(id: string): Promise<InvitationRecord | null> {
    const row = this.find(id)
    if (row?.status !== 'pending') return null
    row.status = 'revoked'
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
    return strip(row)
  }

  async otherAcceptedWithLink(authLinkId: string, exceptInvitationId: string): Promise<boolean> {
    return this.own().some(
      (r) => r.authLinkId === authLinkId && r.status === 'accepted' && r.id !== exceptInvitationId,
    )
  }
}

type SaveLinkInput = Parameters<InstitutionsGateway['saveStaffLink']>[0]

/**
 * A borda de mentira: grava os pedidos e responde como o auth (vínculo idempotente pelo mesmo
 * sujeito, instituição e papel não encerrado; 404 no encerrar de um id desconhecido) e como o
 * Messaging (202). `down` derruba o auth, `emailDown` derruba o e-mail e `beforeSave` segura a
 * gravação do vínculo (para montar corridas).
 */
export class FakeInstitutionsGateway implements InstitutionsGateway {
  readonly saves: SaveLinkInput[] = []
  readonly ends: string[] = []
  readonly emails: { input: SendEmailInput; idempotencyKey: string }[] = []
  readonly links = new Map<string, { key: string; ended: boolean }>()
  down = false
  emailDown = false
  beforeSave: (() => Promise<void>) | null = null
  private seq = 0

  async saveStaffLink(input: SaveLinkInput): Promise<GatewayResult> {
    this.saves.push(input)
    if (this.beforeSave) await this.beforeSave()
    if (this.down) return { status: 502, body: { error: { code: 'GATEWAY_UNREACHABLE' } } }
    const key = `${input.userId}:${input.institutionId}:${input.role}`
    const open = [...this.links.entries()].find(([, link]) => link.key === key && !link.ended)
    if (open) return { status: 200, body: { link: { id: open[0] }, created: false } }
    this.seq += 1
    const id = `aaaaaaaa-0000-4000-8000-${String(this.seq).padStart(12, '0')}`
    this.links.set(id, { key, ended: false })
    return { status: 201, body: { link: { id }, created: true } }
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
}
