/** Produtores Auth HTTP reais e leitor SQL Members real; nenhum grant/Study é simulado. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { LearningDeliveryActor } from '@sistemazero/core/learning-identity'
import { eq, inArray, sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/postgres-js'
import { FreeToolAccessService } from '../../../members/src/application/creations/free-tool-access.service'
import { AccessDeniedError } from '../../../members/src/domain/entitlement/entitlement.errors'
import { LearningIdentityUnavailableError } from '../../../members/src/domain/learning/learning-identity.errors'
import { createCurrentLearningActorHttpGateway } from '../../../members/src/infrastructure/gateways/current-learning-actor-http.gateway'
import { DrizzleFreeToolAccessReader } from '../../../members/src/infrastructure/persistence/drizzle/free-tool-access.reader'
import {
  entitlements,
  schema as membersSchema,
} from '../../../members/src/infrastructure/persistence/drizzle/schema'
import {
  familyAccounts,
  profileCreationIntents,
  refreshTokenFamilies,
  users,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { type P102Stack, p102DatabaseUrl, startP102Stack } from './support/p102-stack'

const configured = p102DatabaseUrl()
describe.skipIf(!configured)('P1-02 U2: ferramenta livre com autoridade atual real', () => {
  let stack: P102Stack | undefined
  beforeAll(async () => {
    if (!configured) throw new Error('Banco local ausente.')
    stack = await startP102Stack(configured)
  }, 240_000)
  afterAll(async () => {
    await stack?.stop()
  }, 60_000)

  function producer(s: P102Stack) {
    const reader = new DrizzleFreeToolAccessReader(
      drizzle(s.membersSql, { schema: membersSchema }),
      () => new Date(),
    )
    return new FreeToolAccessService({
      actors: createCurrentLearningActorHttpGateway({
        baseUrl: s.authUrl,
        internalToken: 'p102-auth-internal-token-0123456789abcdef',
        clock: () => new Date(),
      }),
      reader,
      subjects: reader,
      shadow: { observeTools: () => {} },
      clock: () => new Date(),
    })
  }
  const request = (
    actor: LearningDeliveryActor,
    operation: 'reserve' | 'export_own' = 'reserve',
  ) => ({
    purpose: 'free_tool_access_v1',
    actor,
    selection: {
      resource: { kind: 'free_tool', tool: 'pinta' },
      operation,
      catalogAudience: 'kids',
    },
  })
  const failure = (pending: Promise<unknown>) =>
    pending.then(
      () => null,
      (error: unknown) => error,
    )
  async function grant(s: P102Stack, owner: string) {
    const id = randomUUID(),
      productId = randomUUID(),
      at = new Date()
    await drizzle(s.membersSql, { schema: membersSchema })
      .insert(entitlements)
      .values({
        id,
        userId: owner,
        productId,
        productKind: 'content',
        accessType: 'community',
        courseRef: 'pinta',
        sourceKind: 'manual',
        sourceId: `fixture:${id}`,
        idempotencyKey: id,
        snapshot: {
          offerId: id,
          offerSlug: 'fixture',
          productId,
          sku: 'pinta',
          name: 'Ferramenta QA',
          kind: 'content',
          accessType: 'community',
          courseRef: 'pinta',
          fulfillment: null,
          resolvedAt: at.toISOString(),
        },
        grantedAt: at,
        createdAt: at,
        updatedAt: at,
      })
  }

  test('A/P/B/C distintos: C retido licencia P após A/C saírem; C null não vira A/B e SID revogado nega', async () => {
    if (!stack) throw new Error('Stack real ausente.')
    const s = stack,
      home = await s.household(),
      profileId = await s.prepareHistoricalChild(home),
      payer = await s.user()
    expect((await s.settleAdmission(profileId)).profile).toBe('ready')
    expect(
      await s.db
        .select()
        .from(profileCreationIntents)
        .where(eq(profileCreationIntents.profileId, profileId)),
    ).toHaveLength(0)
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
      access = producer(s)
    expect(new Set([home.principalId, profileId, guest.guestId, payer]).size).toBe(4)
    await s.db
      .update(familyAccounts)
      .set({ legacyOwnerUserId: payer })
      .where(eq(familyAccounts.id, home.familyId))
    await grant(s, home.principalId)
    await grant(s, guest.guestId)
    expect(await failure(access.authorize(request(actor)))).toBeInstanceOf(AccessDeniedError)
    await grant(s, payer)
    const qualified = await access.authorize(request(actor))
    expect(qualified.identity).toEqual({
      kind: 'learner_profile',
      profileId,
      creatorAccountSnapshotId: home.principalId,
    })
    expect(qualified.view.canReserve).toBe(true)
    await s.db
      .update(familyAccounts)
      .set({
        state: 'recovery_pending',
        principalUserId: null,
        version: sql`${familyAccounts.version}+1`,
        updatedAt: new Date(),
      })
      .where(eq(familyAccounts.id, home.familyId))
    // Exclusão física só na fixture descartável: não representa a execução operacional V2.
    await s.db.delete(users).where(inArray(users.id, [home.principalId, payer]))
    expect((await access.authorize(request(actor))).view.canReserve).toBe(true)
    await s.db
      .update(familyAccounts)
      .set({ legacyOwnerUserId: null })
      .where(eq(familyAccounts.id, home.familyId))
    expect(await failure(access.authorize(request(actor)))).toBeInstanceOf(AccessDeniedError)
    expect((await access.authorize(request(actor, 'export_own'))).view).toMatchObject({
      mode: 'own_library',
      canReserve: null,
    })
    await s.db
      .update(refreshTokenFamilies)
      .set({ revokedAt: new Date(), updatedAt: new Date() })
      .where(eq(refreshTokenFamilies.id, study.sessionId))
    expect(await failure(access.authorize(request(actor, 'export_own')))).toBeInstanceOf(
      AccessDeniedError,
    )
  }, 60_000)

  test('equipe atual conserva namespace adulto na Kids; papel atual e indisponibilidade Auth são conferidos', async () => {
    if (!stack) throw new Error('Stack real ausente.')
    const s = stack,
      staff = await s.superadmin('admin'),
      access = producer(s),
      actor: LearningDeliveryActor = {
        kind: 'adult_account',
        accountId: staff.userId,
        sessionId: staff.sessionId,
        sessionExpiresAt: new Date(Date.now() + 3600000).toISOString(),
      }
    const qualified = await access.authorize(request(actor))
    expect(qualified.identity).toEqual({ kind: 'adult_account', accountId: staff.userId })
    expect(qualified.view.canReserve).toBe(true)
    await s.db
      .update(users)
      .set({ role: 'customer', updatedAt: new Date() })
      .where(eq(users.id, staff.userId))
    expect(await failure(access.authorize(request(actor)))).toBeInstanceOf(AccessDeniedError)
    await s.stopAuthority()
    expect(await failure(access.authorize(request(actor, 'export_own')))).toBeInstanceOf(
      LearningIdentityUnavailableError,
    )
  }, 30_000)
})
