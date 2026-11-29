import type {
  InstitutionCodeView,
  InstitutionDetailView,
  InstitutionKind,
  InstitutionStaffEntryView,
  InstitutionView,
} from '@sistemazero/core/institutions'
import { and, asc, count, desc, eq, inArray, ne, sql } from 'drizzle-orm'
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
} from '../../../domain/institution'
import type { Database } from './db'
import { isUniqueViolation } from './pg-errors'
import { institutionCodes, institutions, invitations, staffEntries } from './schema'
import { type Transaction, withInstitution, withStaff } from './tenant'

type InstitutionRow = typeof institutions.$inferSelect
type CodeRow = typeof institutionCodes.$inferSelect
type InvitationRow = typeof invitations.$inferSelect
type StaffEntryRow = typeof staffEntries.$inferSelect

/** Até onde a lista do Admin vai (uma página só, por enquanto). */
const LIST_LIMIT = 500
const STAFF_ENTRIES_SHOWN = 20

function institutionView(row: InstitutionRow): InstitutionView {
  return {
    id: row.id,
    kind: row.kind,
    name: row.name,
    slug: row.slug,
    contractModes: [...row.contractModes],
    status: row.status,
    document: row.document,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

function codeView(row: CodeRow): InstitutionCodeView {
  return { id: row.id, code: row.code, status: row.status, createdAt: row.createdAt.toISOString() }
}

function staffEntryView(row: StaffEntryRow): InstitutionStaffEntryView {
  return {
    id: row.id,
    actorId: row.actorId,
    actorName: row.actorName,
    reason: row.reason,
    createdAt: row.createdAt.toISOString(),
  }
}

function invitationRecord(row: InvitationRow): InvitationRecord {
  return {
    id: row.id,
    institutionId: row.institutionId,
    email: row.email,
    role: row.role,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
    expiresAt: row.expiresAt.toISOString(),
    acceptedAt: row.acceptedAt?.toISOString() ?? null,
    acceptedUserId: row.acceptedUserId,
    acceptedName: row.acceptedName,
    authLinkId: row.authLinkId,
    endedAt: row.endedAt?.toISOString() ?? null,
  }
}

/** A porta da equipe do Sistema Zero: toda chamada no papel `institutions_staff`. */
export class DrizzleStaffInstitutionRepository implements StaffInstitutionRepository {
  constructor(private readonly db: Database) {}

  createInstitution(input: NewInstitution): Promise<InstitutionView | null> {
    return withStaff(this.db, async (tx) => {
      const [row] = await tx
        .insert(institutions)
        .values({
          kind: input.kind,
          name: input.name,
          slug: input.slug,
          contractModes: input.contractModes,
          document: input.document,
          createdBy: input.createdBy,
        })
        .onConflictDoNothing({ target: institutions.slug })
        .returning()
      return row ? institutionView(row) : null
    })
  }

  listInstitutions(filter: { kind?: InstitutionKind }): Promise<InstitutionView[]> {
    return withStaff(this.db, async (tx) => {
      const rows = await tx
        .select()
        .from(institutions)
        .where(filter.kind ? eq(institutions.kind, filter.kind) : undefined)
        .orderBy(asc(institutions.name), asc(institutions.id))
        .limit(LIST_LIMIT)
      return rows.map(institutionView)
    })
  }

  findInstitution(id: string): Promise<InstitutionDetailView | null> {
    return withStaff(this.db, async (tx) => {
      const [row] = await tx.select().from(institutions).where(eq(institutions.id, id)).limit(1)
      if (!row) return null
      const codes = await tx
        .select()
        .from(institutionCodes)
        .where(eq(institutionCodes.institutionId, id))
        .orderBy(asc(institutionCodes.createdAt), asc(institutionCodes.id))
      const [pending] = await tx
        .select({ n: count() })
        .from(invitations)
        .where(and(eq(invitations.institutionId, id), eq(invitations.status, 'pending')))
      const entries = await tx
        .select()
        .from(staffEntries)
        .where(eq(staffEntries.institutionId, id))
        .orderBy(desc(staffEntries.createdAt), desc(staffEntries.id))
        .limit(STAFF_ENTRIES_SHOWN)
      return {
        ...institutionView(row),
        codes: codes.map(codeView),
        pendingInvitations: Number(pending?.n ?? 0),
        staffEntries: entries.map(staffEntryView),
      }
    })
  }

  updateInstitution(id: string, patch: InstitutionPatch): Promise<InstitutionView | null> {
    return withStaff(this.db, async (tx) => {
      const [row] = await tx
        .update(institutions)
        .set({
          ...(patch.name !== undefined ? { name: patch.name } : {}),
          ...(patch.status !== undefined ? { status: patch.status } : {}),
          ...(patch.contractModes !== undefined ? { contractModes: patch.contractModes } : {}),
          updatedAt: sql`now()`,
        })
        .where(eq(institutions.id, id))
        .returning()
      return row ? institutionView(row) : null
    })
  }

  createCode(
    institutionId: string,
    code: string,
    createdBy: string,
  ): Promise<InstitutionCodeView | null> {
    return withStaff(this.db, async (tx) => {
      if (!(await exists(tx, institutionId))) return null
      const [row] = await tx
        .insert(institutionCodes)
        .values({ institutionId, code, createdBy })
        .onConflictDoNothing({ target: institutionCodes.code })
        .returning()
      if (!row) throw new InstitutionCodeTakenError()
      return codeView(row)
    })
  }

  recordStaffEntry(
    institutionId: string,
    actor: StaffActor,
    reason: string,
  ): Promise<InstitutionStaffEntryView | null> {
    return withStaff(this.db, async (tx) => {
      if (!(await exists(tx, institutionId))) return null
      const [row] = await tx
        .insert(staffEntries)
        .values({ institutionId, actorId: actor.id, actorName: actor.name, reason })
        .returning()
      return row ? staffEntryView(row) : null
    })
  }

  countByStatus(): Promise<Record<string, number>> {
    return withStaff(this.db, async (tx) => {
      const rows = await tx
        .select({ status: institutions.status, n: count() })
        .from(institutions)
        .groupBy(institutions.status)
      return Object.fromEntries(rows.map((r) => [r.status, Number(r.n)]))
    })
  }
}

async function exists(tx: Transaction, institutionId: string): Promise<boolean> {
  const [row] = await tx
    .select({ id: institutions.id })
    .from(institutions)
    .where(eq(institutions.id, institutionId))
    .limit(1)
  return Boolean(row)
}

/**
 * A porta do espaço de UMA instituição. ⚠️ As consultas não filtram por `institution_id` de
 * propósito: quem filtra é a política de linha do banco, no papel `institutions_tenant`. Um filtro
 * aqui esconderia um defeito na política (a bateria de isolamento confere a política, não o filtro).
 */
export class DrizzleTenantInstitutionRepository implements TenantInstitutionRepository {
  constructor(
    private readonly db: Database,
    readonly institutionId: string,
  ) {}

  private run<T>(fn: (tx: Transaction) => Promise<T>): Promise<T> {
    return withInstitution(this.db, this.institutionId, fn)
  }

  institution(): Promise<InstitutionView | null> {
    return this.run(async (tx) => {
      const [row] = await tx.select().from(institutions).limit(1)
      return row ? institutionView(row) : null
    })
  }

  codes(): Promise<InstitutionCodeView[]> {
    return this.run(async (tx) => {
      const rows = await tx
        .select()
        .from(institutionCodes)
        .orderBy(asc(institutionCodes.createdAt), asc(institutionCodes.id))
      return rows.map(codeView)
    })
  }

  invitations(): Promise<InvitationRecord[]> {
    return this.run(async (tx) => {
      const rows = await tx
        .select()
        .from(invitations)
        .orderBy(desc(invitations.createdAt), desc(invitations.id))
      return rows.map(invitationRecord)
    })
  }

  staffEntries(): Promise<InstitutionStaffEntryView[]> {
    return this.run(async (tx) => {
      const rows = await tx
        .select()
        .from(staffEntries)
        .orderBy(desc(staffEntries.createdAt), desc(staffEntries.id))
        .limit(STAFF_ENTRIES_SHOWN)
      return rows.map(staffEntryView)
    })
  }

  findInvitation(invitationId: string): Promise<InvitationRecord | null> {
    return this.run(async (tx) => {
      const [row] = await tx
        .select()
        .from(invitations)
        .where(eq(invitations.id, invitationId))
        .limit(1)
      return row ? invitationRecord(row) : null
    })
  }

  openInvitationFor(email: string): Promise<InvitationRecord | null> {
    return this.run(async (tx) => {
      const [row] = await tx
        .select()
        .from(invitations)
        .where(
          and(eq(invitations.email, email), inArray(invitations.status, ['pending', 'accepted'])),
        )
        .limit(1)
      return row ? invitationRecord(row) : null
    })
  }

  async createInvitation(input: NewInvitation): Promise<InvitationRecord> {
    try {
      return await this.run(async (tx) => {
        const [row] = await tx
          .insert(invitations)
          .values({
            institutionId: this.institutionId,
            email: input.email,
            role: input.role,
            tokenHash: input.tokenHash,
            invitedBy: input.invitedBy,
            expiresAt: input.expiresAt,
          })
          .returning()
        if (!row) throw new Error('Convite não gravado')
        return invitationRecord(row)
      })
    } catch (error) {
      // O único parcial dos abertos (pendente ou aceito) do mesmo e-mail; a transação já caiu.
      if (isUniqueViolation(error)) throw new InvitationConflictError()
      throw error
    }
  }

  renewInvitation(
    invitationId: string,
    tokenHash: string,
    expiresAt: Date,
  ): Promise<InvitationRecord | null> {
    return this.run(async (tx) => {
      const [row] = await tx
        .update(invitations)
        .set({ tokenHash, expiresAt })
        .where(and(eq(invitations.id, invitationId), eq(invitations.status, 'pending')))
        .returning()
      return row ? invitationRecord(row) : null
    })
  }

  revokeInvitation(invitationId: string): Promise<InvitationRecord | null> {
    return this.run(async (tx) => {
      const [row] = await tx
        .update(invitations)
        .set({ status: 'revoked' })
        .where(and(eq(invitations.id, invitationId), eq(invitations.status, 'pending')))
        .returning()
      return row ? invitationRecord(row) : null
    })
  }

  markAccepted(
    invitationId: string,
    tokenHash: string,
    acceptance: InvitationAcceptance,
  ): Promise<InvitationRecord | null> {
    return this.run(async (tx) => {
      const [row] = await tx
        .update(invitations)
        .set({
          status: 'accepted',
          acceptedAt: acceptance.acceptedAt,
          acceptedUserId: acceptance.userId,
          acceptedName: acceptance.name,
          authLinkId: acceptance.authLinkId,
        })
        .where(
          and(
            eq(invitations.id, invitationId),
            eq(invitations.tokenHash, tokenHash),
            eq(invitations.status, 'pending'),
          ),
        )
        .returning()
      return row ? invitationRecord(row) : null
    })
  }

  markEnded(invitationId: string, endedAt: Date): Promise<InvitationRecord | null> {
    return this.run(async (tx) => {
      const [row] = await tx
        .update(invitations)
        .set({ status: 'ended', endedAt })
        .where(and(eq(invitations.id, invitationId), eq(invitations.status, 'accepted')))
        .returning()
      return row ? invitationRecord(row) : null
    })
  }

  otherAcceptedWithLink(authLinkId: string, exceptInvitationId: string): Promise<boolean> {
    return this.run(async (tx) => {
      const [row] = await tx
        .select({ id: invitations.id })
        .from(invitations)
        .where(
          and(
            eq(invitations.authLinkId, authLinkId),
            eq(invitations.status, 'accepted'),
            ne(invitations.id, exceptInvitationId),
          ),
        )
        .limit(1)
      return Boolean(row)
    })
  }
}

/**
 * O convite pelo token, em qualquer instituição, no papel da EQUIPE (`withStaff`): é o próprio
 * serviço procurando, antes de saber de que instituição ele é (página pública e aceite). Só leitura:
 * o aceite grava depois pelo espaço da instituição (`withInstitution`).
 */
export class DrizzleInvitationLookupRepository implements InvitationLookupRepository {
  constructor(private readonly db: Database) {}

  findByTokenHash(tokenHash: string): Promise<InvitationWithInstitution | null> {
    return withStaff(this.db, async (tx) => {
      const [row] = await tx
        .select({
          invitation: invitations,
          institution: {
            id: institutions.id,
            name: institutions.name,
            kind: institutions.kind,
            status: institutions.status,
          },
        })
        .from(invitations)
        .innerJoin(institutions, eq(institutions.id, invitations.institutionId))
        .where(eq(invitations.tokenHash, tokenHash))
        .limit(1)
      return row
        ? { invitation: invitationRecord(row.invitation), institution: row.institution }
        : null
    })
  }
}

/** Fábrica do espaço de cada instituição (uma instância por pedido, presa ao id). */
export function tenantRepositoryFactory(db: Database) {
  return (institutionId: string): TenantInstitutionRepository =>
    new DrizzleTenantInstitutionRepository(db, institutionId)
}
