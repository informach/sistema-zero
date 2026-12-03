/** Auth HTTP/Study e Members SQL reais. Não assina R2 nem qualifica bytes/documento do upload. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { LearningDeliveryActor } from '@sistemazero/core/learning-identity'
import { eq, inArray, sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/postgres-js'
import { FreeToolAccessService } from '../../../members/src/application/creations/free-tool-access.service'
import { NativeFreeCreationsService } from '../../../members/src/application/creations/native-free-creations.service'
import { AccessDeniedError } from '../../../members/src/domain/entitlement/entitlement.errors'
import { createCurrentLearningActorHttpGateway } from '../../../members/src/infrastructure/gateways/current-learning-actor-http.gateway'
import { DrizzleFreeToolAccessReader } from '../../../members/src/infrastructure/persistence/drizzle/free-tool-access.reader'
import { DrizzleCanonicalLearningCreationsRepository } from '../../../members/src/infrastructure/persistence/drizzle/learning-creations.repository'
import {
  entitlements,
  schema as membersSchema,
} from '../../../members/src/infrastructure/persistence/drizzle/schema'
import {
  numberedAcceptanceFixture,
  numberedProofFixture,
} from '../../../members/tests/support/numbered-creation-intent-fixture'
import {
  familyAccounts,
  refreshTokenFamilies,
  users,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { type P102Stack, p102DatabaseUrl, startP102Stack } from './support/p102-stack'

const configured = p102DatabaseUrl()
describe.skipIf(!configured)('aplicação livre nativa — Auth HTTP e SQL reais', () => {
  let stack: P102Stack | undefined
  beforeAll(async () => {
    if (!configured) throw new Error('Banco local ausente.')
    stack = await startP102Stack(configured)
  }, 240_000)
  afterAll(async () => {
    await stack?.stop()
  }, 60_000)
  test('P de A estuda com B e C licencia só a reserva; revogação não perde intenção aceita ou recuperação', async () => {
    if (!stack) throw new Error('Stack ausente.')
    const s = stack,
      home = await s.household(),
      source = await s.familySource(home.familyId, [{ kind: 'journey', audience: 'kids' }], 2),
      profileId = await s.prepareChild(home, source),
      payer = await s.user()
    expect((await s.settleAdmission(profileId)).profile).toBe('ready')
    const guest = await s.inviteGuardian(home, profileId, [
        'read_progress',
        'organize_activities',
        'manage_consents',
      ]),
      study = await s.studySession(guest.guestId, profileId),
      actor: LearningDeliveryActor = {
        kind: 'learner_profile',
        actor: { userId: guest.guestId, profileId, sessionId: study.sessionId },
        sessionExpiresAt: new Date(Date.now() + 3600000).toISOString(),
      },
      db = drizzle(s.membersSql, { schema: membersSchema }),
      clock = () => new Date(),
      reader = new DrizzleFreeToolAccessReader(db, clock),
      access = new FreeToolAccessService({
        actors: createCurrentLearningActorHttpGateway({
          baseUrl: s.authUrl,
          internalToken: 'p102-auth-internal-token-0123456789abcdef',
          clock,
        }),
        reader,
        subjects: reader,
        shadow: { observeTools: () => {} },
        clock,
      }),
      app = new NativeFreeCreationsService({
        access,
        creations: new DrizzleCanonicalLearningCreationsRepository(db, clock),
      }),
      id = randomUUID(),
      productId = randomUUID(),
      at = new Date(),
      command = {
        tool: 'molda' as const,
        catalogAudience: 'kids' as const,
        itemId: randomUUID(),
        name: '  Modelo real  ',
        kind: 'model',
        itemUpdatedAt: at,
        bytes: 20,
        formatVersion: 1,
        baseRevision: 0,
        numberedIntent: numberedAcceptanceFixture(),
      }
    await s.db
      .update(familyAccounts)
      .set({
        legacyOwnerUserId: payer,
        state: 'recovery_pending',
        principalUserId: null,
        version: sql`${familyAccounts.version}+1`,
      })
      .where(eq(familyAccounts.id, home.familyId))
    await db.insert(entitlements).values({
      id,
      userId: payer,
      productId,
      productKind: 'content',
      accessType: 'community',
      courseRef: 'molda',
      sourceKind: 'manual',
      sourceId: id,
      idempotencyKey: id,
      snapshot: {
        offerId: id,
        offerSlug: 'fixture',
        productId,
        sku: 'molda',
        name: 'Molda QA',
        kind: 'content',
        accessType: 'community',
        courseRef: 'molda',
        fulfillment: null,
        resolvedAt: at.toISOString(),
      },
      grantedAt: at,
      createdAt: at,
      updatedAt: at,
    })
    // Exclusão só nas fixtures: não representa execução operacional V2.
    await s.db.delete(users).where(inArray(users.id, [home.principalId, payer]))
    const ticket = await app.reserve(actor, command)
    expect(ticket.result.storageKey).toContain(
      `subject-creations/v1/learner_profile/creations/${profileId}/molda/`,
    )
    await db
      .update(entitlements)
      .set({ status: 'revoked', revokedAt: new Date(), updatedAt: new Date() })
      .where(eq(entitlements.id, id))
    const failure = (work: Promise<unknown>) =>
      work.then(
        () => null,
        (error: unknown) => error,
      )
    expect(await failure(app.reserve(actor, { ...command, itemId: randomUUID() }))).toBeInstanceOf(
      AccessDeniedError,
    )
    const pending = await app.numberedIntent(actor, {
      tool: 'molda',
      catalogAudience: 'kids',
      itemId: command.itemId,
      operationId: command.numberedIntent.operationId,
    })
    expect(pending.result).toMatchObject({
      state: 'pending',
      ticket: {
        identity: {
          kind: 'learner_profile',
          profileId,
          creatorAccountSnapshotId: home.principalId,
        },
      },
    })
    const accepted = await app.confirm(actor, {
      ...command,
      revision: ticket.result.revision,
      numberedProof: numberedProofFixture(ticket.result),
    })
    expect(accepted.result.item).toMatchObject({ name: 'Modelo real', revision: 1 })
    expect(accepted.readReceipt.request.selection.operation).toBe('confirm_accepted')
    expect(
      (
        await app.numberedIntent(actor, {
          tool: 'molda',
          catalogAudience: 'kids',
          itemId: command.itemId,
          operationId: command.numberedIntent.operationId,
        })
      ).result.state,
    ).toBe('committed')
    expect(
      (
        await app.confirm(actor, {
          ...command,
          revision: ticket.result.revision,
          numberedProof: numberedProofFixture(ticket.result),
        })
      ).result.item.revision,
    ).toBe(1)
    expect((await app.download(actor, command)).result.storageKey).toBe(ticket.result.storageKey)
    expect((await app.list(actor, command)).result.items).toHaveLength(1)
    await s.db
      .update(refreshTokenFamilies)
      .set({ revokedAt: new Date(), updatedAt: new Date() })
      .where(eq(refreshTokenFamilies.id, study.sessionId))
    expect(
      await failure(
        app.confirm(actor, {
          ...command,
          revision: ticket.result.revision,
          numberedProof: numberedProofFixture(ticket.result),
        }),
      ),
    ).toBeInstanceOf(AccessDeniedError)
  }, 60_000)
})
