import {
  COMMUNITY_AGREEMENT,
  type CommunityAgreementCommand,
  CommunityAgreementCommandSchema,
  CommunityAgreementReceiptSchema,
} from '@sistemazero/core/community-agreements'
import { CREATOR_CLUB_SLUGS, canonicalJson } from '@sistemazero/core/creations'
import { sha256Hex } from '@sistemazero/core/security'
import { and, desc, eq } from 'drizzle-orm'
import {
  assertCurrentCommunityAgreement,
  CommunityAgreementConflictError,
  CommunityAgreementRequiredError,
  communityAgreementSubject,
} from '../../../domain/community-agreements'
import { ChannelNotFoundError } from '../../../domain/hub-errors'
import type { HubActorIdentityContext } from '../../../domain/identity/hub-actor-identity'
import type { CommunityAgreementsRepository } from '../../../domain/ports/community-agreements-repository.port'
import type { Database } from './db'
import { type GeneralHubWork, withGeneralHubOperation } from './general-subject-context'
import { channels, communityAgreementReceipts, spaces } from './schema'

type Row = typeof communityAgreementReceipts.$inferSelect
function receiptOf(row: Row) {
  const command = CommunityAgreementCommandSchema.parse({
      operationId: row.operationId,
      version: row.version,
      documentHash: row.documentHash,
    }),
    subject = {
      kind: row.subjectKind,
      accountId: row.accountId,
      authCreatedAtUTC6: row.authCreatedAtUTC6,
    },
    receipt = CommunityAgreementReceiptSchema.parse({
      ...command,
      acceptedAt: row.acceptedAt.toISOString(),
    }),
    requestHash = sha256Hex(canonicalJson({ subject, command }))
  if (
    row.subjectKind !== 'adult_account' ||
    requestHash !== row.requestHash ||
    sha256Hex(canonicalJson({ subject, receipt, requestHash })) !== row.receiptHash
  )
    throw new CommunityAgreementConflictError()
  return receipt
}
async function readOn(scope: GeneralHubWork, current: HubActorIdentityContext) {
  const subject = communityAgreementSubject(current)
  await scope.budget()
  const [row] = await scope.tx
    .select()
    .from(communityAgreementReceipts)
    .where(
      and(
        eq(communityAgreementReceipts.accountId, subject.accountId),
        eq(communityAgreementReceipts.subjectKind, subject.kind),
        eq(communityAgreementReceipts.authCreatedAtUTC6, subject.authCreatedAtUTC6),
        eq(communityAgreementReceipts.version, COMMUNITY_AGREEMENT.version),
        eq(communityAgreementReceipts.documentHash, COMMUNITY_AGREEMENT.documentHash),
      ),
    )
    .orderBy(desc(communityAgreementReceipts.acceptedAt), communityAgreementReceipts.operationId)
    .limit(1)
  const receipt = row ? receiptOf(row) : null
  scope.assertCurrent()
  return receipt
}
/** Canal e espaço reais ficam sob SHARE até o efeito; o navegador não escolhe o âmbito. */
export async function assertCommunityAgreementOn(
  scope: GeneralHubWork,
  current: HubActorIdentityContext,
  channelId: string,
) {
  await scope.budget()
  const [destination] = await scope.tx
    .select({ slug: spaces.slug })
    .from(channels)
    .innerJoin(spaces, eq(spaces.id, channels.spaceId))
    .where(eq(channels.id, channelId))
    .for('share')
    .limit(1)
  if (!destination) throw new ChannelNotFoundError()
  if (destination.slug !== CREATOR_CLUB_SLUGS.adult) return
  if (!(await readOn(scope, current))) throw new CommunityAgreementRequiredError()
}
export class DrizzleCommunityAgreementsRepository implements CommunityAgreementsRepository {
  constructor(private readonly db: Database) {}
  async read(context: HubActorIdentityContext) {
    communityAgreementSubject(context)
    return withGeneralHubOperation(this.db, context, undefined, (scope) => readOn(scope, context))
  }
  async accept(context: HubActorIdentityContext, input: CommunityAgreementCommand) {
    const command = CommunityAgreementCommandSchema.parse(input),
      subject = communityAgreementSubject(context)
    assertCurrentCommunityAgreement(command)
    const requestHash = sha256Hex(canonicalJson({ subject, command }))
    return withGeneralHubOperation(this.db, context, undefined, async (scope) => {
      await scope.budget()
      const [previous] = await scope.tx
        .select()
        .from(communityAgreementReceipts)
        .where(eq(communityAgreementReceipts.operationId, command.operationId))
      if (previous) {
        if (previous.requestHash !== requestHash) throw new CommunityAgreementConflictError()
        return receiptOf(previous)
      }
      const acceptedAt = new Date(scope.assertCurrent()),
        receipt = { ...command, acceptedAt: acceptedAt.toISOString() },
        receiptHash = sha256Hex(canonicalJson({ subject, receipt, requestHash }))
      await scope.budget()
      await scope.tx
        .insert(communityAgreementReceipts)
        .values({
          ...command,
          subjectKind: subject.kind,
          accountId: subject.accountId,
          authCreatedAtUTC6: subject.authCreatedAtUTC6,
          requestHash,
          receiptHash,
          acceptedAt,
        })
        .onConflictDoNothing()
      await scope.budget()
      const [stored] = await scope.tx
        .select()
        .from(communityAgreementReceipts)
        .where(eq(communityAgreementReceipts.operationId, command.operationId))
      if (!stored || stored.requestHash !== requestHash) throw new CommunityAgreementConflictError()
      return receiptOf(stored)
    })
  }
}
