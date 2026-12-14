/** Auth/Study atuais e Members HTTP/SQL reais; não qualifica coorte de ranking nem implantação. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  canonicalRankingCohortFacts,
  RANKING_COHORT_FACTS_PATH,
  RankingCohortFactsRequestSchema,
  RankingCohortFactsSchema,
} from '@sistemazero/core/ranking-cohort-facts'
import {
  REGULAR_SESSION_HEADER,
  SESSION_EXPIRATION_HEADER,
  sha256Hex,
} from '@sistemazero/core/security'
import {
  type SubjectFinancialFactsTarget,
  subjectFinancialFactsKey,
} from '@sistemazero/core/subject-financial-facts'
import { and, eq, inArray, sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/postgres-js'
import { z } from 'zod'
import { EntitlementAggregate } from '../../../members/src/domain/entitlement/entitlement.aggregate'
import { localDateSaoPaulo } from '../../../members/src/domain/gamification/gamification'
import { DrizzleEntitlementRepository } from '../../../members/src/infrastructure/persistence/drizzle/entitlement.repository'
import {
  courses,
  gamificationProfiles,
  lessonBlocks,
  lessons,
  schema as membersSchema,
  missionClaims,
  modules,
  xpEvents,
} from '../../../members/src/infrastructure/persistence/drizzle/schema'
import {
  familyAccounts,
  refreshTokenFamilies,
  users,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { type P102Stack, p102DatabaseUrl, startP102Stack } from './support/p102-stack'

const configured = p102DatabaseUrl(),
  // As missões diárias que contam o próprio tipo no ledger (`xp_events.source_type`).
  LedgerGoal = z.enum([
    'lesson_complete',
    'quiz_passed',
    'studio_submitted',
    'mural_comment',
    'clube_thread',
  ]),
  MissionShelf = z.object({
    daily: z.array(
      z.object({
        slug: z.string(),
        // Trilhas por faixa (G2): `track_item` conta os itens concluídos
        // (`course_complete`/`activity_complete`), não o próprio tipo.
        goalType: z.union([LedgerGoal, z.literal('track_item')]),
        target: z.number().int(),
      }),
    ),
  })
describe.skipIf(!configured)('G3 próprio com Auth e Members reais', () => {
  let stack: P102Stack | undefined
  beforeAll(async () => {
    if (!configured) throw new Error('Banco local ausente.')
    stack = await startP102Stack(configured)
  }, 240000)
  afterAll(async () => {
    await stack?.stop()
  }, 60000)
  test('abrir Criar pela primeira vez preserva o progresso e o avatar do adulto novo', async () => {
    if (!stack) throw new Error('Stack ausente.')
    const s = stack
    const id = await s.user()
    const session = await s.parentSession(id)
    const headers = {
      'x-auth-user-id': id,
      'x-auth-user-role': 'customer',
      'x-auth-user-status': 'active',
      [REGULAR_SESSION_HEADER]: session.sessionId,
      [SESSION_EXPIRATION_HEADER]: new Date(Date.now() + 3600000).toISOString(),
    }
    const get = async (path: string) => {
      const response = await s.membersRequest(`/members/${path}?audience=adult`, { headers })
      expect({ path, status: response.status }).toEqual({ path, status: 200 })
      return response.json()
    }
    await get('gamification/me')
    const [first, second] = await Promise.all([get('studio/unlocks'), get('studio/unlocks')])
    expect(first).toEqual(second)
    expect(z.object({ blocks: z.array(z.string()).nonempty() }).safeParse(first).success).toBe(true)
    await get('gamification/me')
    await get('avatar')
    await get('room')
    await get('house')
    const grants =
      await s.membersSql`select id from members.studio_block_grants where user_id=${id}::uuid and audience='adult'`
    expect(grants).toHaveLength(1)
  }, 30000)
  test('a primeira concessão não adota blocos antigos sem origem', async () => {
    if (!stack) throw new Error('Stack ausente.')
    const s = stack
    const id = await s.user()
    const session = await s.parentSession(id)
    await s.membersSql`insert into members.studio_block_grants
      (id,user_id,audience,source_band,source_version,blocks,granted_at)
      values (${randomUUID()},${id},'adult','realizador',1,'["anterior"]'::jsonb,now())`
    const conflict = await s.membersRequest('/members/studio/unlocks?audience=adult', {
      headers: {
        'x-auth-user-id': id,
        'x-auth-user-role': 'customer',
        'x-auth-user-status': 'active',
        [REGULAR_SESSION_HEADER]: session.sessionId,
        [SESSION_EXPIRATION_HEADER]: new Date(Date.now() + 3600000).toISOString(),
      },
    })
    expect(conflict.status).toBe(409)
    expect(await conflict.json()).toMatchObject({
      error: { code: 'CREATION_SUBJECT_GENERATION_CONFLICT' },
    })
  }, 30000)
  test('A removido/B Study atual/C financeiro distinto: cinco caminhos, prêmio único e revogação atual', async () => {
    if (!stack) throw new Error('Stack ausente.')
    const s = stack,
      home = await s.household(),
      source = await s.familySource(home.familyId, [{ kind: 'journey', audience: 'kids' }], 2),
      profileId = await s.prepareChild(home, source)
    expect((await s.settleAdmission(profileId)).profile).toBe('ready')
    const guest = await s.inviteGuardian(home, profileId, [
        'read_progress',
        'organize_activities',
        'manage_consents',
      ]),
      study = await s.studySession(guest.guestId, profileId),
      financial = await s.user(),
      db = drizzle(s.membersSql, { schema: membersSchema }),
      now = new Date(),
      courseId = randomUUID(),
      moduleId = randomUUID(),
      lessonId = randomUUID(),
      slug = 'desafio-primeiro-jogo',
      headers = {
        'x-auth-user-id': profileId,
        'x-auth-account-id': guest.guestId,
        'x-auth-user-role': 'customer',
        'x-auth-user-status': 'active',
        'x-auth-kids-context': 'student',
        'x-auth-kids-session-id': study.sessionId,
        [SESSION_EXPIRATION_HEADER]: new Date(now.getTime() + 3600000).toISOString(),
      },
      own = '/members/gamification',
      chest = `/members/courses/${slug}/units/${moduleId}/chest/claim`
    const before = await s.membersRequest(`${own}/me?audience=kids`, { headers })
    expect({ status: before.status, body: await before.json() }).toMatchObject({
      status: 200,
      body: { xp: 0, coins: { balance: 0 } },
    })
    const today = localDateSaoPaulo(now),
      vacation = await s.membersRequest(`${own}/vacation?audience=kids`, {
        method: 'PUT',
        headers,
        body: { from: today, to: today },
      })
    expect({ status: vacation.status, body: await vacation.json() }).toMatchObject({
      status: 200,
      body: { vacationFrom: today, vacationTo: today },
    })
    await s.db
      .update(familyAccounts)
      .set({ legacyOwnerUserId: financial })
      .where(eq(familyAccounts.id, home.familyId))
    await db.insert(courses).values({
      id: courseId,
      slug,
      title: 'Curso factual G3',
      audience: 'kids',
      status: 'published',
      createdAt: now,
      updatedAt: now,
    })
    await db
      .insert(modules)
      .values({ id: moduleId, courseId, title: 'Unidade', createdAt: now, updatedAt: now })
    await db.insert(lessons).values({
      id: lessonId,
      moduleId,
      courseId,
      slug: 'aula',
      title: 'Aula',
      isPublished: true,
      createdAt: now,
      updatedAt: now,
    })
    await db.insert(lessonBlocks).values({
      id: randomUUID(),
      lessonId,
      kind: 'rich_text',
      content: { kind: 'rich_text', markdown: 'Atividade QA' },
    })
    // A fonte positiva da admissão não substitui V1 durante a sombra.
    expect((await s.membersRequest(chest, { method: 'POST', headers, body: {} })).status).toBe(403)
    const snapshot = {
        offerId: randomUUID(),
        offerSlug: 'curso-g3',
        productId: randomUUID(),
        sku: 'curso-g3',
        name: 'Curso G3',
        kind: 'course' as const,
        accessType: 'course' as const,
        courseRef: slug,
        fulfillment: null,
        resolvedAt: now.toISOString(),
        accessPolicy: { mode: 'fixed' as const, durationValue: 1, durationUnit: 'days' as const },
      },
      entitlement = EntitlementAggregate.grant({
        id: randomUUID(),
        userId: financial,
        productId: snapshot.productId,
        productKind: 'course',
        accessType: 'course',
        courseRef: slug,
        snapshot,
        offerId: snapshot.offerId,
        sourceKind: 'payment',
        sourceId: randomUUID(),
        grantedAt: now,
        expiresAt: new Date(now.getTime() + 86400000),
        idempotencyKey: randomUUID(),
      })
    expect(await new DrizzleEntitlementRepository(db).save(entitlement)).toBe(true)
    await s.db
      .update(familyAccounts)
      .set({
        principalUserId: null,
        state: 'recovery_pending',
        version: sql`${familyAccounts.version}+1`,
        updatedAt: new Date(),
      })
      .where(eq(familyAccounts.id, home.familyId))
    // Exclusão somente da fixture comprova independência do login; não executa a remoção adulta operacional.
    await s.db.delete(users).where(inArray(users.id, [home.principalId, financial]))
    const [birth] = await s.sql<
      { created_at: string }[]
    >`select to_char(created_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as created_at from auth.profiles where id=${profileId}::uuid`
    if (!birth) throw new Error('Geração factual do perfil ausente')
    const checkedAt = new Date().toISOString(),
      factsRequest = RankingCohortFactsRequestSchema.parse({
        purpose: 'ranking_cohort_facts_v1',
        operationId: randomUUID(),
        targets: (
          [
            {
              identity: {
                kind: 'learner_profile',
                profileId,
                creatorAccountSnapshotId: home.principalId,
              },
              generationCreatedAt: birth.created_at,
            },
            {
              identity: { kind: 'adult_account', accountId: profileId },
              generationCreatedAt: birth.created_at,
            },
          ] satisfies SubjectFinancialFactsTarget[]
        ).sort((a, b) => subjectFinancialFactsKey(a).localeCompare(subjectFinancialFactsKey(b))),
        window: { checkedAt, validUntil: new Date(Date.parse(checkedAt) + 2000).toISOString() },
      }),
      factsResponse = await s.authPost(RANKING_COHORT_FACTS_PATH, factsRequest, {
        'x-consumer-id': 'members',
      })
    expect(factsResponse.status).toBe(200)
    expect(factsResponse.headers.get('cache-control')).toBe('private, no-store')
    const factualBatch = RankingCohortFactsSchema.parse(await factsResponse.json())
    expect(factualBatch.snapshotHash).toBe(sha256Hex(canonicalRankingCohortFacts(factualBatch)))
    expect(
      factualBatch.records.find((row) => row.target.identity.kind === 'learner_profile')?.result,
    ).toMatchObject({
      state: 'observed',
      financialOrigin: { state: 'known', kind: 'family_legacy', accountId: financial },
    })
    expect(
      factualBatch.records.find((row) => row.target.identity.kind === 'adult_account')?.result,
    ).toEqual({ state: 'not_current', reason: 'absent' })
    const complete = await s.membersRequest(`/members/lessons/${lessonId}/complete`, {
      method: 'POST',
      headers,
      body: {},
    })
    expect({ status: complete.status, body: await complete.json() }).toMatchObject({ status: 200 })
    const first = await s.membersRequest(chest, { method: 'POST', headers, body: {} }),
      firstBody: unknown = await first.json()
    expect({ status: first.status, body: firstBody }).toMatchObject({
      status: 200,
      body: { xpAwarded: 25 },
    })
    const replay = await s.membersRequest(chest, { method: 'POST', headers, body: {} })
    expect({ status: replay.status, body: await replay.json() }).toMatchObject({
      status: 200,
      body: { xpAwarded: 0 },
    })
    // Marcos factuais privados da fixture, um de cada tipo que as missões diárias contam no ledger
    // (a aula já foi concluída de verdade acima): não fabricam autoridade Auth nem licença, e o
    // claim lê o ledger real. Sem eles, a prateleira tira as missões que a criança não tem mais como
    // cumprir, e o sorteio diário (por perfil e dia, o perfil é novo a cada execução) podia não
    // trazer nenhuma missão que conte o próprio tipo.
    await db.transaction(async (tx) => {
      await tx.insert(xpEvents).values(
        (['quiz_passed', 'studio_submitted', 'mural_comment'] as const).map((sourceType) => ({
          id: randomUUID(),
          userId: profileId,
          audience: 'kids' as const,
          sourceType,
          sourceId: randomUUID(),
          amount: 0,
          createdAt: new Date(),
        })),
      )
    })
    const shelfResponse = await s.membersRequest(`${own}/missions/me?audience=kids`, { headers }),
      shelfBody: unknown = await shelfResponse.json()
    expect({ status: shelfResponse.status, body: shelfBody }).toMatchObject({ status: 200 })
    const mission = MissionShelf.parse(shelfBody).daily.find(
      // A missão que conta o próprio tipo no ledger (o Clube pede posse; a de trilha conta outros tipos).
      (item) => item.goalType !== 'clube_thread' && item.goalType !== 'track_item',
    )
    if (!mission) throw new Error('Missão universal ausente.')
    // As missões diárias pedem um marco só: o desta já está no ledger.
    expect(mission.target).toBe(1)
    const claimPath = `${own}/missions/${mission.slug}/claim?audience=kids`,
      claim = await s.membersRequest(claimPath, { method: 'POST', headers, body: {} })
    expect({ status: claim.status, body: await claim.json() }).toMatchObject({
      status: 200,
      body: { claimed: true },
    })
    const claimReplay = await s.membersRequest(claimPath, { method: 'POST', headers, body: {} })
    expect({ status: claimReplay.status, body: await claimReplay.json() }).toMatchObject({
      status: 200,
      body: { claimed: false, xpAwarded: 0, coinsAwarded: 0 },
    })
    const [profile] = await db
      .select()
      .from(gamificationProfiles)
      .where(
        and(eq(gamificationProfiles.userId, profileId), eq(gamificationProfiles.audience, 'kids')),
      )
    expect(profile?.accountId).toBe(home.principalId)
    expect(
      await db.select().from(missionClaims).where(eq(missionClaims.userId, profileId)),
    ).toHaveLength(1)
    const me = await s.membersRequest(`${own}/me?audience=kids`, { headers })
    expect(me.status).toBe(200)
    expect(me.headers.get('cache-control')).toBe('private, no-store')
    // O ranking aguarda a conferência da coorte (9a71512242): a Jornada qualificada continua, sem
    // posição inventada, marcada `rankingUnavailable` (antes era 503).
    const ranked = await s.membersRequest(`${own}/me?audience=kids&ranking=true`, { headers })
    expect(ranked.status).toBe(200)
    const rankedBody = (await ranked.json()) as { rankingUnavailable?: boolean; ranking?: unknown }
    expect(rankedBody.rankingUnavailable).toBe(true)
    expect(rankedBody.ranking).toBeUndefined()
    await s.db
      .update(refreshTokenFamilies)
      .set({ revokedAt: new Date() })
      .where(eq(refreshTokenFamilies.id, study.sessionId))
    for (const [method, path, body] of [
      ['GET', `${own}/me?audience=kids`, undefined],
      ['GET', `${own}/missions/me?audience=kids`, undefined],
      ['POST', claimPath, {}],
      ['POST', chest, {}],
      ['PUT', `${own}/vacation?audience=kids`, { from: null, to: null }],
    ] as const)
      expect(
        (await s.membersRequest(path, { method, headers, ...(body ? { body } : {}) })).status,
      ).toBe(403)
    const staff = await s.superadmin('staff'),
      staffHeaders = {
        'x-auth-user-id': staff.userId,
        'x-auth-user-role': 'staff',
        'x-auth-user-status': 'active',
        'x-auth-regular-session-id': staff.sessionId,
        [SESSION_EXPIRATION_HEADER]: new Date(Date.now() + 3600000).toISOString(),
      },
      staffMe = await s.membersRequest(`${own}/me?audience=kids`, { headers: staffHeaders }),
      staffBody: unknown = await staffMe.json()
    expect({ status: staffMe.status, body: staffBody }).toMatchObject({
      status: 200,
      body: { coins: { balance: 0 }, xp: 0, ageBand: { band: 'realizador' } },
    })
    expect(staffBody).not.toHaveProperty('coins.unlimited')
    expect(staffBody).not.toHaveProperty('kidsJourney')
    expect(staffBody).not.toHaveProperty('coins.unlimited')
    await s.db.update(users).set({ role: 'customer', version: 2 }).where(eq(users.id, staff.userId))
    const changedRole = await s.membersRequest(`${own}/me?audience=kids`, {
        headers: staffHeaders,
      }),
      changedBody: unknown = await changedRole.json()
    expect({ status: changedRole.status, body: changedBody }).toMatchObject({
      status: 200,
      body: { coins: { balance: 0 } },
    })
    expect(JSON.stringify(changedBody)).not.toContain('unlimited')
    s.stopAuthority()
    expect((await s.membersRequest(`${own}/me?audience=kids`, { headers })).status).toBe(503)
  }, 90000)
})
