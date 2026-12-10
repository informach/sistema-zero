import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type { LearningStorageIdentity } from '@sistemazero/core/learning-identity'
import { and, desc, eq, gt, inArray, sql } from 'drizzle-orm'
import {
  type LearningConversationCursor,
  LearningConversationCursorSchema,
  type StaffConversationReply,
  StaffConversationReplySchema,
} from '../../../domain/conversations/learning-conversation'
import { ContentNotFoundError } from '../../../domain/course/course.errors'
import { LearnerProfileConflictError } from '../../../domain/learning/learner-profile.errors'
import type {
  SchoolWorkshopHelpConversationRecord,
  SchoolWorkshopHelpConversations,
} from '../../../domain/ports/school-workshop-help.port'
import { assertAdultNamespaceOpen } from './adult-namespace-lifecycle'
import { assertCanonicalConversationSource } from './conversation-source-control'
import type { Database } from './db'
import { readLearningConversationMessagePage } from './learning-conversation.repository'
import { withPrivateLearningStorage } from './private-learning-storage'
import {
  canonicalLearnerProfiles,
  learningConversations as conversations,
  learningConversationMessages as messages,
  learningConversationStaffReads as staffReads,
} from './schema'
import { appendStaffConversationMessage, recordStaffRead } from './staff-conversation.repository'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
type Row = typeof conversations.$inferSelect

const SCOPE = { audience: 'kids', scopeKey: 'profile' } as const
/** O prazo de cada transação da educadora (a borda espera 15 s). */
const STATEMENT_TIMEOUT = '5000ms'

/** Só as conversas de oficina da criança (o "Preciso de ajuda" com origem no encontro). */
const isWorkshopHelp = and(
  eq(conversations.contextType, 'workshop_occurrence'),
  eq(conversations.subjectKind, 'learner_profile'),
  eq(conversations.audience, SCOPE.audience),
  eq(conversations.scopeKey, SCOPE.scopeKey),
)

/**
 * As conversas com recado da criança depois do último que esta educadora leu. Consulta própria,
 * com join: numa seleção de tabela única o Drizzle tira o nome da tabela das colunas dentro de
 * `sql`, e uma subconsulta correlacionada passaria a comparar a coluna da própria mensagem.
 */
async function unreadIds(tx: Transaction, ids: string[], educatorId: string) {
  if (ids.length === 0) return new Set<string>()
  const rows = await tx
    .selectDistinct({ id: messages.conversationId })
    .from(messages)
    .leftJoin(
      staffReads,
      and(
        eq(staffReads.conversationId, messages.conversationId),
        eq(staffReads.staffUserId, educatorId),
      ),
    )
    .where(
      and(
        inArray(messages.conversationId, ids),
        eq(messages.authorRole, 'student'),
        gt(messages.sequence, sql`coalesce(${staffReads.readSequence}, 0)`),
      ),
    )
  return new Set(rows.map((row) => row.id))
}
sql<boolean>`exists (select 1 from ${messages} m where m.conversation_id = ${conversations.id} and m.author_role = 'student' and m.sequence > coalesce((select r.read_sequence from ${staffReads} r where r.conversation_id = ${conversations.id} and r.staff_user_id = ${educatorId}::uuid), 0))`

function record(row: Row, unread: boolean): SchoolWorkshopHelpConversationRecord {
  return {
    id: row.id,
    profileId: row.subjectId,
    occurrenceId: row.contextRef ?? '',
    title: row.title ?? 'Oficina',
    workflowStatus: row.workflowStatus,
    lastMessageAt: row.lastMessageAt,
    createdAt: row.createdAt,
    unread,
  }
}

/**
 * A identidade de quem é a conversa, pela linha canônica travada: o perfil criado pela família
 * leva a conta criadora; o criado pela escola, a origem dela (a mesma impressão da conversa).
 */
function identityOf(
  row: Row,
  profile: typeof canonicalLearnerProfiles.$inferSelect,
): LearningStorageIdentity {
  if (profile.deletedAt || profile.creatorAccountSnapshotId !== row.creatorAccountSnapshotId)
    throw new LearnerProfileConflictError()
  if (profile.creatorAccountSnapshotId !== null)
    return {
      kind: 'learner_profile',
      profileId: profile.profileId,
      creatorAccountSnapshotId: profile.creatorAccountSnapshotId,
    }
  if (
    !profile.originInstitutionId ||
    !profile.originRegistrationId ||
    !profile.institutionOriginSha256 ||
    profile.institutionOriginSha256 !== row.institutionOriginSha256
  )
    throw new LearnerProfileConflictError()
  return {
    kind: 'learner_profile',
    profileId: profile.profileId,
    creatorAccountSnapshotId: null,
    provenance: {
      kind: 'institution',
      institutionId: profile.originInstitutionId,
      registrationId: profile.originRegistrationId,
    },
  }
}

/**
 * E-7: as conversas de ajuda das oficinas para a educadora da escola. A educadora escreve como
 * `teacher` com o próprio id (a mesma gravação da equipe), e a leitura dela fica guardada como a de
 * quem atende. Quem pode ver cada encontro já foi decidido pelo serviço das oficinas.
 */
export class DrizzleSchoolWorkshopHelpConversations implements SchoolWorkshopHelpConversations {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  private readOnly<T>(work: (tx: Transaction) => Promise<T>) {
    return withPrivateLearningStorage(() =>
      this.db.transaction(
        async (tx) => {
          await tx.execute(sql`select set_config('statement_timeout', ${STATEMENT_TIMEOUT}, true)`)
          await assertCanonicalConversationSource(tx)
          return work(tx)
        },
        { isolationLevel: 'repeatable read', accessMode: 'read only' },
      ),
    )
  }

  async list(occurrenceIds: readonly string[], educatorId: string) {
    const ids = [...new Set(occurrenceIds)]
    if (!ids.length) return []
    const educator = IdentityUuidSchema.parse(educatorId)
    return this.readOnly(async (tx) => {
      const rows = await tx
        .select()
        .from(conversations)
        .where(and(isWorkshopHelp, inArray(conversations.contextRef, ids)))
        .orderBy(desc(conversations.lastMessageAt), desc(conversations.id))
        .limit(50)
      const unread = await unreadIds(
        tx,
        rows.map((row) => row.id),
        educator,
      )
      return rows.map((row) => record(row, unread.has(row.id)))
    })
  }

  async origin(conversationId: string) {
    const id = IdentityUuidSchema.parse(conversationId)
    return this.readOnly(async (tx) => {
      const [row] = await tx
        .select()
        .from(conversations)
        .where(and(eq(conversations.id, id), isWorkshopHelp))
      return row?.contextRef ? { occurrenceId: row.contextRef, profileId: row.subjectId } : null
    })
  }

  async read(conversationId: string, educatorId: string, beforeInput?: LearningConversationCursor) {
    const id = IdentityUuidSchema.parse(conversationId),
      educator = IdentityUuidSchema.parse(educatorId),
      before = beforeInput ? LearningConversationCursorSchema.parse(beforeInput) : undefined
    return this.readOnly(async (tx) => {
      const [found] = await tx
        .select()
        .from(conversations)
        .where(and(eq(conversations.id, id), isWorkshopHelp))
      if (!found) throw new ContentNotFoundError('Conversa não encontrada.')
      const unread = await unreadIds(tx, [found.id], educator)
      return {
        conversation: record(found, unread.has(found.id)),
        ...(await readLearningConversationMessagePage(tx, id, before)),
      }
    })
  }

  /** As travas da gravação da equipe: contas, perfil e cota, a linha canônica e a fonte. */
  private write<T>(
    conversationId: string,
    educatorId: string,
    work: (
      tx: Transaction,
      identity: LearningStorageIdentity,
      profileId: string,
      at: Date,
    ) => Promise<T>,
  ) {
    const id = IdentityUuidSchema.parse(conversationId),
      educator = IdentityUuidSchema.parse(educatorId)
    return withPrivateLearningStorage(() =>
      this.db.transaction(async (tx) => {
        await tx.execute(sql`select set_config('statement_timeout', ${STATEMENT_TIMEOUT}, true)`)
        const [row] = await tx
          .select()
          .from(conversations)
          .where(and(eq(conversations.id, id), isWorkshopHelp))
        if (!row) throw new ContentNotFoundError('Conversa não encontrada.')
        const accounts = [
          ...new Set([
            educator,
            ...(row.creatorAccountSnapshotId ? [row.creatorAccountSnapshotId] : []),
          ]),
        ].sort()
        for (const account of accounts)
          await tx.execute(
            sql`select pg_advisory_xact_lock(hashtextextended(${`members-account:${account}`},0))`,
          )
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`learner-profile:${row.subjectId}`},0))`,
        )
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`creation-quota:${row.subjectId}`},0))`,
        )
        const [profile] = await tx
          .select()
          .from(canonicalLearnerProfiles)
          .where(eq(canonicalLearnerProfiles.profileId, row.subjectId))
          .for('update')
        if (!profile) throw new LearnerProfileConflictError()
        const identity = identityOf(row, profile)
        await assertAdultNamespaceOpen(tx, educator)
        await assertCanonicalConversationSource(tx)
        return work(tx, identity, row.subjectId, this.clock())
      }),
    )
  }

  async reply(educatorId: string, commandInput: StaffConversationReply) {
    const command = StaffConversationReplySchema.parse(commandInput)
    return this.write(command.conversationId, educatorId, (tx, identity, profileId, at) =>
      appendStaffConversationMessage(
        tx,
        identity,
        { subject: { kind: 'learner_profile', profileId }, scope: SCOPE },
        command,
        educatorId,
        at,
      ),
    )
  }

  async markRead(conversationId: string, educatorId: string) {
    await this.write(conversationId, educatorId, async (tx, _identity, _profileId, at) => {
      const [row] = await tx
        .select({ sequence: conversations.lastMessageSequence })
        .from(conversations)
        .where(eq(conversations.id, conversationId))
      if (row) await recordStaffRead(tx, conversationId, educatorId, row.sequence, at)
    })
  }
}
