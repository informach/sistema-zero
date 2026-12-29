import type { LearnerStorageIdentity } from '@sistemazero/core/learning-identity'
import { and, desc, eq, inArray, sql } from 'drizzle-orm'
import type { LearningConversationCursor } from '../../../domain/conversations/learning-conversation'
import type { GuardianActionAuthorization } from '../../../domain/guardians/guardian-action-authorization'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import type { GuardianConversationReader } from '../../../domain/ports/guardian-conversation-reader.port'
import {
  guardianConversationHeader,
  readGuardianConversationContext,
} from './conversation-lesson-context'
import { assertCanonicalConversationSource } from './conversation-source-control'
import type { Database } from './db'
import { withGuardianSubjectRead } from './guardian-learning-read'
import {
  findOwnedLearningConversation,
  readLearningConversationMessagePage,
} from './learning-conversation.repository'
import { helpRequests, helpRoutes, learningConversations } from './schema'
import { qualifyHelpRequest, toHelpRouteRecord } from './support-routing.repository'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]

/** Communicate authority lasts through the complete read-only snapshot. Never marks the child's inbox. */
export class DrizzleGuardianConversationReader implements GuardianConversationReader {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  private readSubject<T>(
    authority: GuardianActionAuthorization,
    work: (tx: Tx, identity: LearnerStorageIdentity) => Promise<T>,
  ) {
    return withGuardianSubjectRead(
      this.db,
      authority,
      'communicate',
      this.clock,
      async (tx, identity) => {
        await assertCanonicalConversationSource(tx)
        return work(tx, identity)
      },
    )
  }
  list(authority: GuardianActionAuthorization, page: number) {
    return this.readSubject(authority, async (tx, identity) => {
      if (identity.kind !== 'learner_profile') throw new LearningConflictError()
      const ownership = and(
        eq(learningConversations.subjectKind, 'learner_profile'),
        eq(learningConversations.subjectId, identity.profileId),
        eq(learningConversations.audience, 'kids'),
        eq(learningConversations.scopeKey, 'profile'),
      )
      const [divergent] = await tx
        .select({ id: learningConversations.id })
        .from(learningConversations)
        .where(
          and(
            ownership,
            sql`${learningConversations.creatorAccountSnapshotId} is distinct from ${identity.creatorAccountSnapshotId}::uuid`,
          ),
        )
        .limit(1)
      if (divergent) throw new LearningConflictError()
      const rows = await tx
          .select()
          .from(learningConversations)
          .where(ownership)
          .orderBy(desc(learningConversations.lastMessageAt), desc(learningConversations.id))
          .limit(51)
          .offset(page * 50),
        visible = rows.slice(0, 50),
        ids = visible.map((row) => row.id),
        routes = ids.length
          ? await tx.select().from(helpRoutes).where(inArray(helpRoutes.conversationId, ids))
          : []
      for (const route of routes)
        if (route.subjectKind !== 'profile' || route.subjectId !== identity.profileId)
          throw new LearningConflictError()
      const contexts = await readGuardianConversationContext(tx, visible)
      return {
        conversations: visible.map((row) => guardianConversationHeader(row, contexts.get(row.id))),
        routes: new Map(routes.map((route) => [route.conversationId, toHelpRouteRecord(route)])),
        hasMore: rows.length > 50,
      }
    })
  }
  read(authority: GuardianActionAuthorization, id: string, before?: LearningConversationCursor) {
    return this.readSubject(authority, async (tx, identity) => {
      const conversation = await findOwnedLearningConversation(
          tx,
          identity,
          { audience: 'kids', scopeKey: 'profile' },
          id,
        ),
        page = await readLearningConversationMessagePage(tx, id, before),
        [route] = await tx.select().from(helpRoutes).where(eq(helpRoutes.conversationId, id))
      if (
        route &&
        (identity.kind !== 'learner_profile' ||
          route.subjectKind !== 'profile' ||
          route.subjectId !== identity.profileId)
      )
        throw new LearningConflictError()
      const contexts = await readGuardianConversationContext(tx, [conversation])
      return {
        conversation: guardianConversationHeader(conversation, contexts.get(conversation.id)),
        route: route ? toHelpRouteRecord(route) : null,
        ...page,
      }
    })
  }
  requests(authority: GuardianActionAuthorization) {
    return this.readSubject(authority, async (tx, identity) => {
      if (identity.kind !== 'learner_profile') throw new LearningConflictError()
      const rows = await tx
        .select()
        .from(helpRequests)
        .where(
          and(
            eq(helpRequests.profileId, identity.profileId),
            inArray(helpRequests.state, ['route_pending', 'delivering']),
          ),
        )
        .orderBy(desc(helpRequests.createdAt), desc(helpRequests.id))
        .limit(50)
      return rows.map((row) => qualifyHelpRequest(row, identity))
    })
  }
}
