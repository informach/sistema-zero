/** Auth, Members e cliente privado Hub reais; somente dados sintéticos no banco descartável. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { LearningDeliveryActorSchema } from '@sistemazero/core/learning-identity'
import { and, eq, sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/postgres-js'
import {
  HubActorIdentityDeniedError,
  HubActorIdentityUnavailableError,
} from '../../../hub/src/domain/identity/hub-actor-identity'
import { createHubAccessHttpGateway } from '../../../hub/src/infrastructure/gateways/hub-access-http.gateway'
import { EntitlementAggregate } from '../../../members/src/domain/entitlement/entitlement.aggregate'
import { DrizzleEntitlementRepository } from '../../../members/src/infrastructure/persistence/drizzle/entitlement.repository'
import * as membersSchema from '../../../members/src/infrastructure/persistence/drizzle/schema'
import {
  familyAccounts,
  profileGuardians,
  profiles,
  users,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { type P102Stack, p102DatabaseUrl, startP102Stack } from './support/p102-stack'

const configured = p102DatabaseUrl()
describe.skipIf(!configured)('P1-02: consulta de acesso Hub com Auth e Members reais', () => {
  let stack: P102Stack | undefined
  beforeAll(async () => {
    if (!configured) throw new Error('Banco ausente')
    stack = await startP102Stack(configured)
  }, 240_000)
  afterAll(async () => {
    await stack?.stop()
  }, 60_000)
  const context = () => {
    if (!stack) throw new Error('Stack ausente')
    return stack
  }
  const client = () =>
    createHubAccessHttpGateway({
      baseUrl: context().members.url,
      internalToken: 'p102-members-internal-token-0123456789ab',
      clock: () => new Date(),
    })
  const expiry = () => new Date(Date.now() + 60_000).toISOString()
  async function grant(accountId: string, ref: string, expiresAt: Date | null = null) {
    const at = new Date(),
      offerId = randomUUID(),
      productId = randomUUID()
    return new DrizzleEntitlementRepository(
      drizzle(context().membersSql, { schema: membersSchema }),
    ).save(
      EntitlementAggregate.grant({
        id: randomUUID(),
        userId: accountId,
        productId,
        productKind: 'course',
        accessType: 'course',
        courseRef: ref,
        offerId,
        snapshot: {
          productId,
          offerId,
          offerSlug: ref,
          sku: ref,
          name: 'Compra histórica sintética',
          kind: 'course',
          accessType: 'course',
          courseRef: ref,
          fulfillment: null,
          resolvedAt: at.toISOString(),
          accessPolicy: { mode: 'lifetime', durationValue: null, durationUnit: null },
        },
        sourceKind: 'payment',
        sourceId: randomUUID(),
        grantedAt: at,
        expiresAt,
        idempotencyKey: randomUUID(),
      }),
    )
  }
  test('P/A/B/C diferentes: lê licença C e controle P, preserva criança após excluir A; Cnull não usa B', async () => {
    const s = context(),
      home = await s.household(),
      source = await s.familySource(home.familyId, [{ kind: 'journey', audience: 'kids' }], 1),
      p = await s.prepareChild(home, source)
    expect((await s.settleAdmission(p)).profile).toBe('ready')
    const b = await s.inviteGuardian(home, p, ['read_progress', 'organize_activities']),
      study = await s.studySession(b.guestId, p),
      c = await s.user(),
      wanted = 'curso-do-pagador',
      wrong = 'curso-do-responsavel'
    await grant(c, wanted)
    await grant(b.guestId, wrong)
    await s.db
      .update(familyAccounts)
      .set({ legacyOwnerUserId: c, state: 'recovery_pending', principalUserId: null })
      .where(eq(familyAccounts.id, home.familyId))
    await s.db.delete(users).where(eq(users.id, home.principalId))
    await s.membersSql`insert into members.parent_controls (user_id,account_id,clube,updated_by,updated_at) values (${p},${home.principalId},false,${b.guestId},now())`
    const actor = LearningDeliveryActorSchema.parse({
        kind: 'learner_profile',
        actor: study,
        sessionExpiresAt: expiry(),
      }),
      gateway = client()
    const first = await gateway.checkAccessForActor(actor, [wanted, wrong], [])
    expect(new Set([p, home.principalId, b.guestId, c]).size).toBe(4)
    expect(first.scope.identity).toEqual({
      kind: 'learner_profile',
      profileId: p,
      creatorAccountSnapshotId: home.principalId,
    })
    expect(first.scope.authorizerAccountId).toBe(b.guestId)
    expect(first.scope.financialOrigin.accountId).toBe(c)
    expect(first.scope.access.granted).toEqual([wanted])
    expect(first.scope.access.clube).toBe(false)
    expect(first.scope.access.liveMural).toBe('unavailable')
    await s.db
      .update(familyAccounts)
      .set({ legacyOwnerUserId: null })
      .where(eq(familyAccounts.id, home.familyId))
    const absent = await gateway.checkAccessForActor(actor, [wanted, wrong], [])
    expect(absent.scope.financialOrigin.accountId).toBeNull()
    expect(absent.scope.access.granted).toEqual([])
    expect(absent.scope.access.clube).toBe(false)
    expect(absent.scope.access.fullPlan).toBe(false)
    await s.db
      .update(profileGuardians)
      .set({
        state: 'revoked',
        endsAt: new Date(),
        authorizationVersion: sql`${profileGuardians.authorizationVersion}+1`,
      })
      .where(and(eq(profileGuardians.profileId, p), eq(profileGuardians.userId, b.guestId)))
    expect(
      await gateway.checkAccessForActor(actor, [wanted], []).then(
        () => null,
        (e: unknown) => e,
      ),
    ).toBeInstanceOf(HubActorIdentityDeniedError)
  }, 60_000)
  test('perfil privado usa origem V2 factual A; papel atual não é herdado do primeiro login', async () => {
    const s = context(),
      a = await s.user(),
      p = randomUUID(),
      at = new Date()
    await s.db.insert(profiles).values({
      id: p,
      accountUserId: a,
      name: 'Perfil privado sintético',
      birthDate: '2017-01-01',
      status: 'active',
      admissionState: 'ready',
      createdAt: at,
      updatedAt: at,
    })
    const study = await s.studySession(a, p),
      actor = LearningDeliveryActorSchema.parse({
        kind: 'learner_profile',
        actor: study,
        sessionExpiresAt: expiry(),
      })
    await grant(a, 'curso-privado')
    const result = await client().checkAccessForActor(actor, ['curso-privado'], [])
    expect(result.scope.financialOrigin).toEqual({ state: 'known', accountId: a, familyId: null })
    expect(result.scope.access.granted).toEqual(['curso-privado'])
    const staff = await s.superadmin('staff'),
      adult = LearningDeliveryActorSchema.parse({
        kind: 'adult_account',
        accountId: staff.userId,
        sessionId: staff.sessionId,
        sessionExpiresAt: expiry(),
      })
    expect(
      (await client().checkAccessForActor(adult, ['curso-sem-compra'], [])).scope.access.hasMaster,
    ).toBe(true)
    await s.db
      .update(users)
      .set({ role: 'customer', version: sql`${users.version}+1` })
      .where(eq(users.id, staff.userId))
    const current = await client().checkAccessForActor(adult, ['curso-sem-compra'], [])
    expect(current.scope.currentRole).toBe('customer')
    expect(current.scope.access.hasMaster).toBe(false)
    expect(current.scope.access.granted).toEqual([])
  }, 60_000)
  test('prazo real da licença reduz recibo e Auth indisponível não produz permissão', async () => {
    const s = context()
    // Uma sessão regular real, não a sessão restrita de responsável.
    const regular = await s.superadmin('staff'),
      until = new Date(Date.now() + 1500)
    await s.db
      .update(users)
      .set({ role: 'customer', version: sql`${users.version}+1` })
      .where(eq(users.id, regular.userId))
    await grant(regular.userId, 'temporario', until)
    const actor = LearningDeliveryActorSchema.parse({
      kind: 'adult_account',
      accountId: regular.userId,
      sessionId: regular.sessionId,
      sessionExpiresAt: expiry(),
    })
    const receipt = await client().checkAccessForActor(actor, ['temporario'], [])
    expect(receipt.scope.access.granted).toEqual(['temporario'])
    expect(Date.parse(receipt.scope.validUntil)).toBeLessThanOrEqual(until.getTime())
    let entered!: () => void, release!: () => void
    const locked = new Promise<void>((resolve) => {
        entered = resolve
      }),
      released = new Promise<void>((resolve) => {
        release = resolve
      })
    const blocker = s.membersSql.begin(async (tx) => {
      await tx`lock table members.entitlements in access exclusive mode`
      entered()
      await released
    })
    try {
      await locked
      const began = performance.now()
      const blocked = await s.membersRequest('/members/internal/hub-access-check', {
        method: 'POST',
        body: {
          purpose: 'hub_access_check_v1',
          actor,
          courseRefs: ['temporario'],
          communityRefs: [],
        },
      })
      const text = await blocked.text()
      expect(blocked.status).toBe(503)
      expect(performance.now() - began).toBeLessThan(4000)
      expect(text).not.toMatch(
        /select|entitlements|temporario|statement_timeout|postgres|parameters/i,
      )
    } finally {
      release()
      await blocker
    }
    s.stopAuthority()
    expect(
      await client()
        .checkAccessForActor(actor, ['temporario'], [])
        .then(
          () => null,
          (e: unknown) => e,
        ),
    ).toBeInstanceOf(HubActorIdentityUnavailableError)
  }, 60_000)
})
