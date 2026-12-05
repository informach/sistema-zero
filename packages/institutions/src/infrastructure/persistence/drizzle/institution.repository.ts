import {
  type InstitutionDetailView,
  type InstitutionKind,
  type InstitutionStaffEntryView,
  type InstitutionView,
  institutionMuralDefaultOn,
  MAX_WALL_PARTICIPANTS,
} from '@sistemazero/core/institutions'
import { and, asc, count, desc, eq, inArray, isNotNull, isNull, lt, ne, or, sql } from 'drizzle-orm'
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
} from '../../../domain/institution'
import type {
  InstitutionMuralRecord,
  MuralRepository,
  MuralSyncSnapshot,
  MuralTenantRepository,
  MuralToggleResult,
} from '../../../domain/mural'
import { TeacherLimitError } from '../../../domain/school'
import type { Database } from './db'
import { endIdentityIntents } from './identity-intent-transitions'
import { isUniqueViolation } from './pg-errors'
import { enrollments, institutions, invitations, staffEntries } from './schema'
import {
  lockSchoolTeachers,
  professorInvitationsTaken,
  schoolTeacherLimit,
} from './school.repository'
import { type Transaction, withInstitution, withStaff } from './tenant'

type InstitutionRow = typeof institutions.$inferSelect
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
    unitName: row.unitName,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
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

// ── O mural (lote 17) ───────────────────────────────────────────────────────────────────────

/**
 * O próximo pedido de sincronização do mural: agora, mas pelo menos 1 ms depois do anterior. A
 * `version` que vai ao hub é este instante em ms, e o hub ignora a versão igual ou menor que a
 * guardada: dois pedidos no mesmo milissegundo perderiam o segundo. Colunas sem o nome da tabela:
 * só entra em `UPDATE institutions.institutions`.
 */
export const NEXT_MURAL_SYNC_REQUEST = sql`greatest(now(), "mural_sync_requested_at" + interval '1 millisecond')`

/**
 * Marca o pedido de sincronização do mural NA transação de quem mudou algo que o mural projeta.
 * Com `institutionId` (papel da equipe), só aquela instituição; com `null` (papel do ESPAÇO), sem
 * filtro: a política de linha deixa ver só a própria instituição.
 */
export async function markMuralSync(tx: Transaction, institutionId: string | null): Promise<void> {
  await tx
    .update(institutions)
    .set({ muralSyncRequestedAt: NEXT_MURAL_SYNC_REQUEST })
    .where(institutionId === null ? undefined : eq(institutions.id, institutionId))
}

/** O hub ainda não recebeu o pedido mais novo. */
const MURAL_PENDING = or(
  isNull(institutions.muralSyncedAt),
  lt(institutions.muralSyncedAt, institutions.muralSyncRequestedAt),
)

/**
 * As famílias (contas distintas) com uma inscrição confirmada que autorizou o mural. ⚠️ Com nomes
 * escritos: dentro de um `sql` no select, o drizzle escreve as colunas SEM a tabela, e o
 * `institution_id = id` do subselect comparava a inscrição com ela mesma (a bateria pegou).
 */
const MURAL_CONSENTS = sql<number>`(select count(distinct e.account_id) from institutions.enrollments e where e.institution_id = "institutions"."id" and e.status = 'confirmada' and e.mural_consent_at is not null)`

const muralStateColumns = {
  institutionId: institutions.id,
  kind: institutions.kind,
  name: institutions.name,
  status: institutions.status,
  muralOn: institutions.muralOn,
  syncedAt: institutions.muralSyncedAt,
  pending: sql<boolean>`(${MURAL_PENDING})`.mapWith(Boolean),
  consents: MURAL_CONSENTS.mapWith(Number),
}

type MuralStateRow = {
  institutionId: string
  kind: InstitutionMuralRecord['kind']
  name: string
  status: InstitutionMuralRecord['status']
  muralOn: boolean
  syncedAt: Date | null
  pending: boolean
  consents: number
}

function muralRecord(row: MuralStateRow): InstitutionMuralRecord {
  return {
    institutionId: row.institutionId,
    kind: row.kind,
    name: row.name,
    status: row.status,
    muralOn: row.muralOn,
    consents: row.consents,
    syncedAt: row.syncedAt?.toISOString() ?? null,
    pendingSync: row.pending,
  }
}

/**
 * Liga ou desliga o mural (só a clínica), com o pedido de sincronização no MESMO UPDATE. O mesmo
 * valor não grava nada (`changed: false`). `institutionId` nulo = papel do espaço (a política
 * filtra).
 */
async function toggleMural(
  tx: Transaction,
  institutionId: string | null,
  on: boolean,
): Promise<MuralToggleResult | null> {
  const scope = institutionId === null ? undefined : eq(institutions.id, institutionId)
  const updated = await tx
    .update(institutions)
    .set({ muralOn: on, muralSyncRequestedAt: NEXT_MURAL_SYNC_REQUEST, updatedAt: sql`now()` })
    .where(and(scope, eq(institutions.kind, 'clinica'), ne(institutions.muralOn, on)))
    .returning({ id: institutions.id })
  const [row] = await tx.select(muralStateColumns).from(institutions).where(scope).limit(1)
  return row ? { record: muralRecord(row), changed: updated.length > 0 } : null
}

/**
 * O instante do pedido como texto ISO com os microssegundos (independe do `DateStyle` e do fuso da
 * sessão): volta igual ao `markMuralSynced`, sem o arredondamento do `Date` do JavaScript.
 */
const REQUESTED_AT_TEXT = sql<string>`to_char(${institutions.muralSyncRequestedAt} at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`

/** O mesmo instante em ms (inteiro): a `version` que vai ao hub. */
const REQUESTED_AT_MS = sql<number>`floor(extract(epoch from ${institutions.muralSyncRequestedAt}) * 1000)::bigint`

/**
 * A porta do mural pelo lado da equipe e do sistema (papel `institutions_staff`): o bloco do
 * Admin, o interruptor pela equipe e a sincronização com o hub.
 */
export class DrizzleMuralRepository implements MuralRepository {
  constructor(private readonly db: Database) {}

  muralState(institutionId: string): Promise<InstitutionMuralRecord | null> {
    return withStaff(this.db, async (tx) => {
      const [row] = await tx
        .select(muralStateColumns)
        .from(institutions)
        .where(eq(institutions.id, institutionId))
        .limit(1)
      return row ? muralRecord(row) : null
    })
  }

  setMuralOn(institutionId: string, on: boolean): Promise<MuralToggleResult | null> {
    return withStaff(this.db, (tx) => toggleMural(tx, institutionId, on))
  }

  muralSnapshot(institutionId: string): Promise<MuralSyncSnapshot | null> {
    return withStaff(this.db, async (tx) => {
      const [row] = await tx
        .select({
          institutionId: institutions.id,
          kind: institutions.kind,
          name: institutions.name,
          status: institutions.status,
          muralOn: institutions.muralOn,
          requestedAt: REQUESTED_AT_TEXT,
          version: REQUESTED_AT_MS.mapWith(Number),
          pending: sql<boolean>`(${MURAL_PENDING})`.mapWith(Boolean),
        })
        .from(institutions)
        .where(eq(institutions.id, institutionId))
        .limit(1)
      if (!row) return null
      // Os participantes: perfis distintos das inscrições confirmadas com a autorização. Só a
      // clínica tem participante (escola e parceira: o vínculo de aluno basta). Um a mais que o
      // teto diz que a lista foi cortada.
      const participants =
        row.kind === 'clinica'
          ? await tx
              .selectDistinct({ profileId: enrollments.profileId })
              .from(enrollments)
              .where(
                and(
                  eq(enrollments.institutionId, institutionId),
                  eq(enrollments.status, 'confirmada'),
                  isNotNull(enrollments.muralConsentAt),
                  isNotNull(enrollments.profileId),
                ),
              )
              .orderBy(asc(enrollments.profileId))
              .limit(MAX_WALL_PARTICIPANTS + 1)
          : []
      const ids = participants.flatMap((p) => (p.profileId ? [p.profileId.toLowerCase()] : []))
      return {
        ...row,
        participants: ids.slice(0, MAX_WALL_PARTICIPANTS),
        participantsOverflow: ids.length > MAX_WALL_PARTICIPANTS,
      }
    })
  }

  listPendingMuralSync(limit: number): Promise<string[]> {
    return withStaff(this.db, async (tx) => {
      const rows = await tx
        .select({ id: institutions.id })
        .from(institutions)
        .where(and(ne(institutions.status, 'preparando'), MURAL_PENDING))
        .orderBy(asc(institutions.muralSyncRequestedAt), asc(institutions.id))
        .limit(limit)
      return rows.map((r) => r.id)
    })
  }

  markMuralSynced(institutionId: string, requestedAt: string): Promise<void> {
    return withStaff(this.db, async (tx) => {
      await tx
        .update(institutions)
        .set({
          muralSyncedAt: sql`greatest(coalesce("mural_synced_at", ${requestedAt}::timestamptz), ${requestedAt}::timestamptz)`,
        })
        .where(eq(institutions.id, institutionId))
    })
  }
}

/**
 * O mural pelo ESPAÇO de UMA instituição (papel `institutions_tenant`): ler o bloco e ligar ou
 * desligar. ⚠️ Sem filtro por `institution_id`: quem filtra é a política de linha. O espaço só
 * escreve `mural_on`, `mural_sync_requested_at` e `updated_at` (permissão por coluna, `0008`).
 */
export class DrizzleMuralTenantRepository implements MuralTenantRepository {
  constructor(
    private readonly db: Database,
    readonly institutionId: string,
  ) {}

  muralState(): Promise<InstitutionMuralRecord | null> {
    return withInstitution(this.db, this.institutionId, async (tx) => {
      const [row] = await tx.select(muralStateColumns).from(institutions).limit(1)
      return row ? muralRecord(row) : null
    })
  }

  setMuralOn(on: boolean): Promise<MuralToggleResult | null> {
    return withInstitution(this.db, this.institutionId, (tx) => toggleMural(tx, null, on))
  }
}

/** Fábrica do mural pelo espaço de cada instituição (uma instância por pedido). */
export function muralTenantFactory(db: Database) {
  return (institutionId: string): MuralTenantRepository =>
    new DrizzleMuralTenantRepository(db, institutionId)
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
          // Lote 17: escola e parceira nascem com o mural ligado; a clínica, desligada.
          muralOn: input.muralOn ?? institutionMuralDefaultOn(input.kind),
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
          ...(patch.unitName !== undefined ? { unitName: patch.unitName } : {}),
          // Lote 17: o nome e a situação vão ao mural do hub (pedido de sincronização junto).
          ...(patch.name !== undefined || patch.status !== undefined
            ? { muralSyncRequestedAt: NEXT_MURAL_SYNC_REQUEST }
            : {}),
          updatedAt: sql`now()`,
        })
        .where(eq(institutions.id, id))
        .returning()
      return row ? institutionView(row) : null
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
    /** Revisão da A2: quem age pela gestão da escola (app Escola), conferido em cada transação. */
    private readonly actingAs?: TenantActingMember,
  ) {}

  private run<T>(fn: (tx: Transaction) => Promise<T>): Promise<T> {
    return withInstitution(this.db, this.institutionId, async (tx) => {
      if (this.actingAs) await assertActingMember(tx, this.actingAs)
      return fn(tx)
    })
  }

  institution(): Promise<InstitutionView | null> {
    return this.run(async (tx) => {
      const [row] = await tx.select().from(institutions).limit(1)
      return row ? institutionView(row) : null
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
        // E2: o limite de professores do plano, na mesma transação e com a contagem travada (dois
        // convites ao mesmo tempo não passam do limite).
        if (input.role === 'professor') {
          await lockSchoolTeachers(tx, this.institutionId)
          const max = await schoolTeacherLimit(tx, null)
          if ((await professorInvitationsTaken(tx, null)) >= max) throw new TeacherLimitError(max)
        }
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
      if (row) await endIdentityIntents(tx, 'invitation', row.id)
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
      if (row) await endIdentityIntents(tx, 'invitation', row.id)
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
      if (row) await endIdentityIntents(tx, 'invitation', row.id)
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
            unitName: institutions.unitName,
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

/**
 * Revisão da A2: o convite aceito de quem age pela gestão, NA MESMA transação do trabalho (como o
 * `acceptedRole` do espaço da escola). Como as outras consultas do espaço, não filtra pela
 * instituição de propósito: quem filtra é a política de linha do papel do espaço.
 */
async function assertActingMember(tx: Transaction, member: TenantActingMember): Promise<void> {
  if (!member.roles.length) throw new StaffActorLeftError()
  const [row] = await tx
    .select({ id: invitations.id })
    .from(invitations)
    .where(
      and(
        eq(invitations.status, 'accepted'),
        eq(invitations.acceptedUserId, member.userId),
        inArray(invitations.role, [...member.roles]),
      ),
    )
    .limit(1)
  if (!row) throw new StaffActorLeftError()
}

/**
 * Fábrica do espaço de cada instituição (uma instância por pedido, presa ao id). Com `actingAs`,
 * cada transação confere antes o convite aceito de quem age pela gestão.
 */
export function tenantRepositoryFactory(db: Database) {
  return (institutionId: string, actingAs?: TenantActingMember): TenantInstitutionRepository =>
    new DrizzleTenantInstitutionRepository(db, institutionId, actingAs)
}
