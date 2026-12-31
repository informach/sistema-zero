import { afterAll, beforeAll, describe, expect, spyOn, test } from 'bun:test'
import { createHash, randomUUID } from 'node:crypto'
import { learnerRemovalPeerReceiptHash } from '@sistemazero/core/account-removal/learner'
import {
  ActivityAttemptCardSchema,
  attemptProjectKey,
  deriveCompletionPolicy,
  LearnerLibraryPageSchema,
} from '@sistemazero/core/activity-attempts'
import { ActivityDraftContentSchema } from '@sistemazero/core/activity-library'
import { eq } from 'drizzle-orm'
import { attemptIdFor } from '../../src/domain/activity-attempts/attempt'
import { activityAttemptObjects } from '../../src/infrastructure/persistence/drizzle/activity-attempt-objects.schema'
import { DrizzleActivityAttemptRepository } from '../../src/infrastructure/persistence/drizzle/activity-attempts.repository'
import { DrizzleActivityLibraryRepository } from '../../src/infrastructure/persistence/drizzle/activity-library.repository'
import { canonicalLearnerProfiles } from '../../src/infrastructure/persistence/drizzle/canonical-learner-profile.schema'
import { DrizzleLearnerRemovalPeerRepository } from '../../src/infrastructure/persistence/drizzle/learner-removal-peer.repository'
import { learnerRemovalPeerProgress } from '../../src/infrastructure/persistence/drizzle/learner-removal-peer.schema'
import {
  accessDecisionAudit,
  accessWorkStarts,
  activityAttempts,
  attemptProjectRevisions,
  coinEvents,
  entitlements,
  participationEvidence,
  xpEvents,
} from '../../src/infrastructure/persistence/drizzle/schema'
import {
  type ActivityPlayerHarness,
  type Child,
  FAILING_PROJECT,
  openActivityPlayerHarness,
  PASSING_PROJECT,
} from '../support/activity-player-harness'
import { accessRightsDatabaseUrl } from './access-rights-database'

const sha = (text: string) => createHash('sha256').update(text).digest('hex')

/**
 * P1-11 no PostgreSQL real (migrations oficiais): autoria da P1-10 e decisão da P1-03 reais, o
 * avaliador real de estrutura do Estúdio e as rotas HTTP do player. Dublês rotulados: Auth
 * (identidade e guarda), a regra do `ruleRef` (pedido F3) e a queda do executor.
 */
describe.skipIf(!accessRightsDatabaseUrl)('P1-11: player de atividades no PostgreSQL real', () => {
  let h: ActivityPlayerHarness
  let published: Awaited<ReturnType<ActivityPlayerHarness['authoring']['publishedLibrary']>>
  let homeVariant: string
  let professionalVariant: string
  let projectStep: string
  let playStep: string

  beforeAll(async () => {
    h = await openActivityPlayerHarness()
    published = await h.authoring.publishedLibrary()
    const variants = published.activity.publication.variants
    const home = variants.find((variant) => variant.audience === 'home')
    const professional = variants.find((variant) => variant.audience === 'professional')
    if (!home || !professional) throw new Error('fixture sem variantes')
    homeVariant = home.id
    professionalVariant = professional.id
    const [build, play] = home.steps
    if (!build || !play) throw new Error('fixture sem etapas')
    projectStep = build.id
    playStep = play.id
  }, 120_000)

  afterAll(async () => {
    await h?.close()
  }, 30_000)

  const revisionId = () => published.activity.revision.id
  const libraryId = () => published.library.id

  async function licensed(kid: Child, library = libraryId()) {
    await h.grantLibrary(library, kid.profileId)
    const listed = await h.call(h.studentHeaders(kid), 'GET', '/members/activity-libraries')
    expect(listed.status).toBe(200)
    const card = LearnerLibraryPageSchema.parse(listed.body).items.find(
      (item) => item.libraryId === library,
    )
    if (!card) throw new Error('biblioteca não listada')
    return card.libraryLicenseId
  }

  async function start(
    kid: Child,
    license: string,
    variantId = homeVariant,
    revision = revisionId(),
  ) {
    return h.call(h.studentHeaders(kid), 'POST', '/members/activity-attempts', {
      operationId: randomUUID(),
      revisionId: revision,
      variantId,
      origin: { kind: 'family_library', libraryLicenseId: license },
    })
  }

  const attemptOf = (body: Record<string, unknown>) =>
    body.attempt as {
      id: string
      activityId: string
      version: number
      state: string
      completedAt: string | null
    }

  test('mapa: início resolve só a licença da biblioteca da revisão e do perfil atual', async () => {
    const kid = h.child()
    const key = await licensed(kid)
    const operationId = randomUUID()
    const open = (child: Child, library = libraryId()) =>
      h.call(h.studentHeaders(child), 'POST', '/members/activity-attempts', {
        operationId,
        revisionId: revisionId(),
        variantId: homeVariant,
        origin: { kind: 'current_library', libraryId: library },
      })
    expect((await open(h.child())).status).toBe(403)
    expect((await open(kid, randomUUID())).status).toBe(403)
    expect((await start(kid, randomUUID())).status).toBe(403)
    const audit = async () =>
      (
        await h.db
          .select({ action: accessDecisionAudit.action })
          .from(accessDecisionAudit)
          .where(eq(accessDecisionAudit.profileId, kid.profileId))
          .orderBy(accessDecisionAudit.decidedAt)
      ).map((r) => r.action)
    const before = (await audit()).length
    const map = await h.call(
      h.studentHeaders(kid),
      'GET',
      `/members/activity-libraries/${libraryId()}/activities?withProgress=true&limit=100`,
    )
    expect(map.status).toBe(200)
    expect((await audit()).slice(before)).toEqual(['read'])
    const result = await open(kid)
    expect((await audit()).slice(before)).toContain('start')
    expect(result.status).toBe(200)
    expect(attemptOf(result.body)).toMatchObject({
      origin: { kind: 'family_library', libraryLicenseId: key },
    })
    expect(attemptOf((await open(kid)).body).id).toBe(attemptOf(result.body).id)
  })

  for (const sourceKind of ['manual', 'subscription', 'payment'] as const) {
    test(`oferta Kids completa (${sourceKind}): mapa, ficha, início, retomada e fim da vigência`, async () => {
      const kid = h.child()
      const now = h.now()
      const id = randomUUID(),
        productId = randomUUID(),
        offerId = randomUUID()
      const headers = h.studentHeaders(kid)
      const path = `/members/activity-libraries/${libraryId()}`
      const get = (url: string) => h.call(headers, 'GET', url)
      const sheet =
        '/members/activities/' +
        published.activity.revision.activityId +
        '/revisions/' +
        revisionId()
      const subscription = sourceKind === 'subscription'
      const end = new Date(now.getTime() + 30_000)
      const snapshot = {
        productId,
        offerId,
        offerSlug: subscription
          ? 'comunidade-dos-criadores-mensal'
          : 'comunidade-dos-criadores-anual',
        accessType: 'all_kids_courses' as const,
        sku: 'todos-os-cursos-kids',
        name: 'Cursos Kids',
        kind: 'course',
        courseRef: null,
        fulfillment: null,
        resolvedAt: now.toISOString(),
      }
      await h.db.insert(entitlements).values({
        id,
        productId,
        offerId,
        userId: kid.userId,
        productKind: 'course',
        accessType: snapshot.accessType,
        courseRef: null,
        status: 'active',
        sourceKind,
        sourceId: randomUUID(),
        subscriptionId: subscription ? randomUUID() : null,
        snapshot,
        grantedAt: now,
        expiresAt: sourceKind === 'manual' ? null : end,
        idempotencyKey: id,
        createdAt: now,
        updatedAt: now,
      })
      try {
        if (sourceKind === 'manual') {
          for (const patch of [
            { offerSlug: 'outra-oferta' },
            { offerSlug: 'comunidade-dos-criadores-adulto-anual' },
            { accessStartsAt: end.toISOString() },
            { offerId: randomUUID() },
          ]) {
            await h.db
              .update(entitlements)
              .set({ snapshot: { ...snapshot, ...patch } })
              .where(eq(entitlements.id, id))
            expect((await get(`${path}/access`)).status).toBe(403)
          }
          await h.db.update(entitlements).set({ snapshot }).where(eq(entitlements.id, id))
        }
        expect((await get(`${path}/activities`)).status).toBe(200)
        expect((await get(sheet)).status).toBe(200)
        const card = await get(`${path}/access`)
        expect(card.status).toBe(200)
        const key = String(card.body.libraryLicenseId)
        const listed = LearnerLibraryPageSchema.parse(
          (await get('/members/activity-libraries')).body,
        )
        expect(listed.items.find((x) => x.libraryId === libraryId())?.libraryLicenseId).toBe(key)
        expect((await start(h.child(), key)).status).toBe(403)
        const started = await start(kid, key)
        expect(started.status).toBe(200)
        expect(attemptOf(started.body)).toMatchObject({
          origin: { kind: 'family_library', libraryLicenseId: key },
        })
        const route = `/members/activity-attempts/${attemptOf(started.body).id}`
        expect((await get(route)).status).toBe(200)
        if (subscription) h.setNow(end)
        else
          await h.db
            .update(entitlements)
            .set({ status: 'revoked', revokedAt: now })
            .where(eq(entitlements.id, id))
        expect((await get(`${path}/access`)).status).toBe(403)
        expect(
          (
            await h.call(headers, 'POST', '/members/activity-attempts', {
              operationId: randomUUID(),
              revisionId: revisionId(),
              variantId: homeVariant,
              origin: { kind: 'current_library', libraryId: libraryId() },
            })
          ).status,
        ).toBe(403)
        expect((await get(sheet)).status).toBe(403)
        expect((await get(route)).status).toBe(403)
      } finally {
        h.setNow(now)
      }
    })
  }

  for (const family of [true, false])
    test(`estudo da equipe ${family ? 'com' : 'sem'} família abre a ficha e conserva o progresso individual sem criar concessão comercial`, async () => {
      const kid = h.child()
      if (!family) h.state.families.delete(kid.profileId)
      const headers = { ...h.studentHeaders(kid), 'x-auth-user-role': 'staff' }
      const path = `/members/activity-libraries/${libraryId()}`
      const access = () => h.call(headers, 'GET', `${path}/access`)
      expect((await access()).status).toBe(403)
      h.state.teamAccounts.add(kid.userId)
      expect((await h.call(h.studentHeaders(kid), 'GET', `${path}/access`)).status).toBe(403)
      const card = await access()
      expect(card.status).toBe(200)
      const license = card.body.libraryLicenseId
      const sheet = await h.call(
        headers,
        'GET',
        '/members/activities/' +
          published.activity.revision.activityId +
          '/revisions/' +
          revisionId(),
      )
      expect(sheet.status).toBe(200)
      const body = {
        operationId: randomUUID(),
        revisionId: revisionId(),
        variantId: homeVariant,
        origin: { kind: 'family_library', libraryLicenseId: license },
      }
      const attempts = '/members/activity-attempts'
      const sibling = h.child()
      h.state.teamAccounts.add(sibling.userId)
      const other = { ...h.studentHeaders(sibling), 'x-auth-user-role': 'admin' }
      expect((await h.call(other, 'POST', attempts, body)).status).toBe(403)
      const started = await h.call(headers, 'POST', attempts, body)
      expect(started.status).toBe(200)
      expect(attemptOf(started.body)).toMatchObject({
        origin: { kind: 'team_study', profileId: kid.profileId },
      })
      const id = attemptOf(started.body).id
      const route = `${attempts}/${id}`
      expect(
        (
          await h.call(headers, 'POST', `${route}/pause`, {
            operationId: randomUUID(),
            expectedVersion: 1,
          })
        ).status,
      ).toBe(200)
      expect(attemptOf((await h.call(headers, 'GET', route)).body).state).toBe('paused')
      expect((await h.call(other, 'GET', route)).status).toBe(404)
      expect(JSON.stringify((await h.call(headers, 'GET', `${path}/progress`)).body)).toContain(id)
      expect(
        (
          await h.call(headers, 'POST', `${route}/resume`, {
            operationId: randomUUID(),
            expectedVersion: 2,
          })
        ).status,
      ).toBe(200)
      expect(
        await h.db
          .select()
          .from(accessWorkStarts)
          .where(eq(accessWorkStarts.profileId, kid.profileId)),
      ).toHaveLength(0)
      h.state.teamAccounts.delete(kid.userId)
      expect((await access()).status).toBe(403)
      expect((await h.call(headers, 'GET', route)).status).toBe(403)
    })

  async function save(kid: Child, attemptId: string, project: unknown, expectedRevision: number) {
    const text = JSON.stringify(project)
    return h.call(
      h.studentHeaders(kid),
      'POST',
      `/members/activity-attempts/${attemptId}/projects/${projectStep}`,
      {
        operationId: randomUUID(),
        expectedRevision,
        sha256: sha(text),
        bytes: Buffer.byteLength(text),
      },
    )
  }

  const verify = (kid: Child, attemptId: string, revision: number, project: unknown) =>
    h.call(h.studentHeaders(kid), 'POST', `/members/activity-attempts/${attemptId}/verifications`, {
      operationId: randomUUID(),
      stepId: projectStep,
      revision,
      project,
    })

  const play = (kid: Child, attemptId: string, revision: number, withSupport = false) =>
    h.call(
      h.studentHeaders(kid),
      'POST',
      `/members/activity-attempts/${attemptId}/participation-records`,
      {
        operationId: randomUUID(),
        stepId: playStep,
        criterionId: null,
        projectRevision: revision,
        statement: 'Joguei e a regra funcionou.',
        withSupport,
      },
    )

  const complete = (
    kid: Child,
    attemptId: string,
    expectedVersion: number,
    operationId: string = randomUUID(),
  ) =>
    h.call(h.studentHeaders(kid), 'POST', `/members/activity-attempts/${attemptId}/complete`, {
      operationId,
      expectedVersion,
    })

  const get = (kid: Child, attemptId: string) =>
    h.call(h.studentHeaders(kid), 'GET', `/members/activity-attempts/${attemptId}`)

  const xpOf = async (profileId: string) =>
    (await h.db.select().from(xpEvents).where(eq(xpEvents.userId, profileId))).length

  test('progresso individual da biblioteca conserva conclusões fora das 50 recentes', async () => {
    const kid = h.child()
    const initial = attemptOf((await start(kid, await licensed(kid))).body)
    const [row] = await h.db
      .select()
      .from(activityAttempts)
      .where(eq(activityAttempts.id, initial.id))
    if (!row) throw new Error('tentativa ausente')
    const completedId = randomUUID()
    await h.db.insert(activityAttempts).values({
      ...row,
      id: completedId,
      state: 'completed',
      completedAt: row.updatedAt,
      completionMode: 'independent',
    })
    await h.db.insert(activityAttempts).values(
      Array.from({ length: 50 }, (_, i) => ({
        ...row,
        id: randomUUID(),
        state: 'abandoned',
        closedReason: 'learner_restart',
        updatedAt: new Date(row.updatedAt.getTime() + i + 1),
      })),
    )
    const headers = h.studentHeaders(kid)
    const pinned = await h.libraryRepo.pinnedRevision(row.revisionId)
    const full = spyOn(DrizzleActivityLibraryRepository.prototype, 'pinnedRevision')
    try {
      const recent = await h.call(headers, 'GET', '/members/activity-attempts')
      const cards = ActivityAttemptCardSchema.array().parse(recent.body)
      expect(cards).toHaveLength(50)
      expect(cards[0]?.updatedAt).toBe(new Date(row.updatedAt.getTime() + 50).toISOString())
      expect(cards.every((card) => card.activityTitle === pinned?.content.title)).toBe(true)
      expect(cards).not.toContainEqual(expect.objectContaining({ attemptId: completedId }))
      expect(full).not.toHaveBeenCalled()
    } finally {
      full.mockRestore()
    }
    const path = `/members/activity-libraries/${libraryId()}/progress`
    const result = await h.call(headers, 'GET', path)
    expect(result.status).toBe(200)
    expect(result.body).toHaveLength(2)
    expect(result.body).toContainEqual(
      expect.objectContaining({
        attemptId: completedId,
        state: 'completed',
        activityTitle: expect.any(String),
      }),
    )
    expect(result.body).toContainEqual(expect.objectContaining({ attemptId: initial.id }))
    const other = h.child()
    await licensed(other)
    const empty = await h.call(h.studentHeaders(other), 'GET', path)
    expect(empty.status).toBe(200)
    expect(empty.body).toHaveLength(0)
    expect((await h.call(h.studentHeaders(h.child()), 'GET', path)).status).not.toBe(200)
  })

  test('histórico da atividade: a aberta e a última entrega de cada forma, sem a dupla nem a de outra criança', async () => {
    const kid = h.child()
    const initial = attemptOf((await start(kid, await licensed(kid))).body)
    const [row] = await h.db
      .select()
      .from(activityAttempts)
      .where(eq(activityAttempts.id, initial.id))
    if (!row) throw new Error('tentativa ausente')
    const segunda = randomUUID()
    const entrega = async (variantId: string, minutos: number, mexida = minutos) => {
      const id = randomUUID()
      await h.db.insert(activityAttempts).values({
        ...row,
        id,
        variantId,
        state: 'completed',
        completedAt: new Date(row.updatedAt.getTime() + minutos * 60_000),
        completionMode: 'independent',
        updatedAt: new Date(row.updatedAt.getTime() + mexida * 60_000),
      })
      return id
    }
    await entrega(homeVariant, 1)
    // A ordem é a da entrega: mexer depois na linha não a deixa mais nova.
    const outra = await entrega(segunda, 2, 9)
    const ultima = await entrega(homeVariant, 3)
    const headers = h.studentHeaders(kid)
    const path = `/members/activity-attempts?activityId=${row.activityId}`
    const lida = async () => {
      const { status, body } = await h.call(headers, 'GET', `${path}&history=true`)
      expect(status).toBe(200)
      return ActivityAttemptCardSchema.array()
        .parse(body)
        .map(({ attemptId, state, variantId }) => [attemptId, state, variantId])
    }
    expect(await lida()).toEqual([
      [initial.id, 'created', homeVariant],
      [ultima, 'completed', homeVariant],
      [outra, 'completed', segunda],
    ])
    // Sem pedir o histórico, a resposta continua a de antes: só a aberta, sem o campo novo.
    const aberta = await h.call(headers, 'GET', path)
    expect(aberta.body).toHaveLength(1)
    expect(JSON.stringify(aberta.body)).not.toContain('variantId')
    await h.db
      .update(activityAttempts)
      .set({ state: 'abandoned', closedReason: 'learner_restart' })
      .where(eq(activityAttempts.id, initial.id))
    expect((await lida()).map(([id]) => id)).toEqual([ultima, outra])
    const other = h.child()
    await licensed(other)
    const vazia = await h.call(h.studentHeaders(other), 'GET', `${path}&history=true`)
    expect(vazia.body).toEqual([] as never)
  })

  test('com uma forma entregue, começar a outra não toca na entrega nem no resultado dela', async () => {
    const base = await h.authoring.content('Prova com duas formas')
    const outraForma = await h.authoring.content('Prova com duas formas')
    const [primeira, segunda] = [base, outraForma].map(({ variants }) =>
      variants.find((v) => v.audience === 'home'),
    )
    if (!primeira || !segunda) throw new Error('sem forma para casa')
    const [criterio] = base.criteria
    if (!criterio) throw new Error('sem critério')
    // A família só encontra a biblioteca depois que ela mesma é publicada.
    const { library: lib, activity } = await h.authoring.publishedLibrary({
      ...base,
      variants: [
        ...base.variants,
        {
          ...segunda,
          steps: segunda.steps.map((step) => ({
            ...step,
            criterionIds: step.criterionIds.length ? [criterio.id] : [],
          })),
        },
      ],
    })
    const { revision } = activity
    const kid = h.child()
    const license = await licensed(kid, lib.id)
    const feita = attemptOf((await start(kid, license, primeira.id, revision.id)).body)
    // Com a primeira aberta, a outra forma não começa por cima.
    expect((await start(kid, license, segunda.id, revision.id)).status).toBe(409)
    await h.db
      .update(activityAttempts)
      .set({ state: 'completed', completedAt: h.now(), completionMode: 'independent' })
      .where(eq(activityAttempts.id, feita.id))
    const antes = await h.db
      .select()
      .from(activityAttempts)
      .where(eq(activityAttempts.id, feita.id))
    const nova = await start(kid, license, segunda.id, revision.id)
    expect(nova.status).toBe(200)
    expect(attemptOf(nova.body).id).not.toBe(feita.id)
    expect(
      await h.db.select().from(activityAttempts).where(eq(activityAttempts.id, feita.id)),
    ).toEqual(antes)
    expect(attemptOf((await get(kid, feita.id)).body).state).toBe('completed')
    // A trilha e o mapa contam a atividade: a entrega da primeira continua valendo.
    const progresso = await h.call(
      h.studentHeaders(kid),
      'GET',
      `/members/activity-libraries/${lib.id}/progress`,
    )
    expect(progresso.body).toContainEqual(
      expect.objectContaining({ attemptId: feita.id, state: 'completed' }),
    )
  })

  test('jogar obrigatório pendente impede concluir; concluída rende como uma aula, uma vez', async () => {
    const kid = h.child()
    const started = await start(kid, await licensed(kid))
    expect(started.status).toBe(200)
    const attempt = attemptOf(started.body)
    expect(attempt.state).toBe('created')
    expect((await save(kid, attempt.id, PASSING_PROJECT, 0)).body).toMatchObject({ revision: 1 })
    const checked = await verify(kid, attempt.id, 1, PASSING_PROJECT)
    expect(checked.status).toBe(200)
    expect((checked.body.checks as { result: string }[]).every((c) => c.result === 'passed')).toBe(
      true,
    )
    const current = attemptOf((await get(kid, attempt.id)).body)
    const early = await complete(kid, attempt.id, current.version)
    expect(early.status).toBe(422)
    expect(early.body.error?.code).toBe('ATTEMPT_INCOMPLETE')
    expect(attemptOf((await get(kid, attempt.id)).body).state).toBe('in_progress')
    // A tentativa recusada não premia nada.
    expect(await xpOf(kid.profileId)).toBe(0)
    expect((await play(kid, attempt.id, 1, true)).status).toBe(200)
    const completeOperation = randomUUID()
    const done = await complete(kid, attempt.id, current.version, completeOperation)
    expect(done.status).toBe(200)
    expect(attemptOf(done.body)).toMatchObject({ state: 'completed' })
    expect(attemptOf(done.body).completedAt).not.toBeNull()
    expect((done.body.attempt as { completionMode: string }).completionMode).toBe('with_support')
    // Trilhas por faixa (G2): a atividade concluída rende 10 XP e 5 moedas, na mesma transação.
    const xp = await h.db.select().from(xpEvents).where(eq(xpEvents.userId, kid.profileId))
    expect(xp.map((e) => [e.sourceType, e.sourceId, e.amount])).toEqual([
      ['activity_complete', attempt.activityId, 10],
    ])
    const coins = await h.db.select().from(coinEvents).where(eq(coinEvents.userId, kid.profileId))
    expect(coins.map((e) => [e.sourceType, e.amount])).toEqual([['activity_complete', 5]])
    // O mesmo pedido de novo (a mesma operação) não premia de novo.
    expect((await complete(kid, attempt.id, current.version, completeOperation)).status).toBe(200)
    expect(await xpOf(kid.profileId)).toBe(1)
    const completed = attemptOf(done.body)
    const restart = () =>
      h.call(h.studentHeaders(kid), 'POST', `/members/activity-attempts/${attempt.id}/restarts`, {
        operationId: randomUUID(),
        expectedVersion: (done.body.attempt as { version: number }).version,
        reason: 'start_over_after_close',
      })
    expect(completed.state).toBe('completed')
    expect((await restart()).status).toBe(200)
    const twice = await restart()
    expect(twice.status).toBe(409)
    // Recibo da continuidade 30/90 (P1-03) do trabalho iniciado.
    const receipts = await h.db
      .select()
      .from(accessWorkStarts)
      .where(eq(accessWorkStarts.profileId, kid.profileId))
    expect(receipts.length).toBeGreaterThan(0)
  })

  test('editar depois de jogar: a partida antiga não vale, mesmo com a conferência nova aprovada', async () => {
    const kid = h.child()
    const attempt = attemptOf((await start(kid, await licensed(kid))).body)
    await save(kid, attempt.id, PASSING_PROJECT, 0)
    await verify(kid, attempt.id, 1, PASSING_PROJECT)
    await play(kid, attempt.id, 1)
    const changed = {
      blocksState: { blocks: { blocks: [{ type: 'sz_frame_start' }, { type: 'sz_frame_start' }] } },
    }
    expect((await save(kid, attempt.id, changed, 1)).status).toBe(200)
    await verify(kid, attempt.id, 2, changed)
    const current = attemptOf((await get(kid, attempt.id)).body)
    const stale = await complete(kid, attempt.id, current.version)
    expect(stale.status).toBe(422)
    const view = await get(kid, attempt.id)
    expect((view.body.missing as { kind: string }[]).map((item) => item.kind)).toEqual(['playtest'])
    await play(kid, attempt.id, 2)
    expect((await complete(kid, attempt.id, current.version)).status).toBe(200)
  })

  test('conferência só da revisão salva; o navegador não aprova; executor fora não aprova', async () => {
    const kid = h.child()
    const attempt = attemptOf((await start(kid, await licensed(kid))).body)
    await save(kid, attempt.id, FAILING_PROJECT, 0)
    // Texto diferente do salvo (projeto forjado): recusado sem gravar.
    const forged = await verify(kid, attempt.id, 1, PASSING_PROJECT)
    expect(forged.status).toBe(422)
    expect(forged.body.error?.code).toBe('ATTEMPT_PROJECT_MISMATCH')
    const notYet = await verify(kid, attempt.id, 1, FAILING_PROJECT)
    expect((notYet.body.checks as { result: string }[])[0]?.result).toBe('not_yet')
    h.state.evaluatorDown = true
    try {
      const down = await verify(kid, attempt.id, 1, FAILING_PROJECT)
      expect(down.status).toBe(200)
      expect((down.body.checks as { result: string }[])[0]?.result).toBe('technical_unavailable')
    } finally {
      h.state.evaluatorDown = false
    }
    const smuggled = await h.call(
      h.studentHeaders(kid),
      'POST',
      `/members/activity-attempts/${attempt.id}/verifications`,
      {
        operationId: randomUUID(),
        stepId: projectStep,
        revision: 1,
        project: FAILING_PROJECT,
        result: 'passed',
      },
    )
    expect(smuggled.status).toBe(400)
    const rows = await h.db
      .select()
      .from(participationEvidence)
      .where(eq(participationEvidence.attemptId, attempt.id))
    expect(rows.some((row) => row.result === 'passed')).toBe(false)
  })

  test('recomeçar cria outra tentativa e preserva a anterior com projeto e evidências', async () => {
    const kid = h.child()
    const first = attemptOf((await start(kid, await licensed(kid))).body)
    await save(kid, first.id, PASSING_PROJECT, 0)
    await play(kid, first.id, 1)
    const current = attemptOf((await get(kid, first.id)).body)
    const restarted = await h.call(
      h.studentHeaders(kid),
      'POST',
      `/members/activity-attempts/${first.id}/restarts`,
      { operationId: randomUUID(), expectedVersion: current.version, reason: 'learner_restart' },
    )
    expect(restarted.status).toBe(200)
    const next = restarted.body.attempt as { id: string; predecessorAttemptId: string }
    expect(next.predecessorAttemptId).toBe(first.id)
    expect(attemptOf((await get(kid, first.id)).body).state).toBe('abandoned')
    const kept = await h.db
      .select()
      .from(attemptProjectRevisions)
      .where(eq(attemptProjectRevisions.attemptId, first.id))
    expect(kept).toHaveLength(1)
    const evidence = await h.db
      .select()
      .from(participationEvidence)
      .where(eq(participationEvidence.attemptId, first.id))
    expect(evidence).toHaveLength(1)
    // A nova começa do ponto de partida publicado, não do projeto anterior.
    const source = await h.call(
      h.studentHeaders(kid),
      'GET',
      `/members/activity-attempts/${next.id}/projects/${projectStep}`,
    )
    expect(source.body).toMatchObject({ kind: 'material', revision: 0 })
  })

  test('materiais: só os da criança citados pela variante; solução e guias nunca saem', async () => {
    const kid = h.child()
    const attempt = attemptOf((await start(kid, await licensed(kid))).body)
    const home = published.activity.publication.variants.find((v) => v.audience === 'home')
    const doc = home?.steps[0]?.learnerDocument?.materialId
    if (!home?.baseline || !home.solution || !doc)
      throw new Error('fixture sem documento de projeto')
    const material = (materialId: string) =>
      h.call(
        h.studentHeaders(kid),
        'GET',
        `/members/activity-attempts/${attempt.id}/materials/${encodeURIComponent(materialId)}`,
      )
    const shown = await material(doc)
    expect(shown.status).toBe(200)
    expect(shown.body).toMatchObject({ materialId: doc })
    for (const hidden of [
      home.solution.materialId,
      published.activity.publication.homeGuide?.materialId ?? 'sem-guia',
      published.activity.publication.professionalGuide?.materialId ?? 'sem-guia',
    ])
      expect((await material(hidden)).status).toBe(404)
    const source = await h.call(
      h.studentHeaders(kid),
      'GET',
      `/members/activity-attempts/${attempt.id}/projects/${projectStep}`,
    )
    expect(source.body).toMatchObject({ kind: 'material', materialId: home.baseline.materialId })
  })

  test('duas abas na mesma revisão: uma salva, a outra recebe conflito; outra criança não vê', async () => {
    const kid = h.child()
    const other = h.child()
    const attempt = attemptOf((await start(kid, await licensed(kid))).body)
    const [a, b] = await Promise.all([
      save(kid, attempt.id, PASSING_PROJECT, 0),
      save(kid, attempt.id, FAILING_PROJECT, 0),
    ])
    expect([a.status, b.status].sort()).toEqual([200, 409])
    expect([a.body.error?.code, b.body.error?.code]).toContain('ATTEMPT_PROJECT_CONFLICT')
    await licensed(other)
    expect((await get(other, attempt.id)).status).toBe(404)
    const foreignSave = await save(other, attempt.id, PASSING_PROJECT, 1)
    expect(foreignSave.status).toBe(404)
    const own = attemptOf((await start(other, await licensed(other))).body)
    const source = await h.call(
      h.studentHeaders(other),
      'GET',
      `/members/activity-attempts/${own.id}/projects/${projectStep}`,
    )
    expect(source.body).toMatchObject({ kind: 'material' })
  })

  test('F2: o commit sem a licença do pedido da chave é recusado; com ela, o endereço é o da licença', async () => {
    const kid = h.child()
    const attempt = attemptOf((await start(kid, await licensed(kid))).body)
    const text = JSON.stringify(PASSING_PROJECT)
    const path = `/members/activity-attempts/${attempt.id}/projects/${projectStep}`
    const command = {
      operationId: randomUUID(),
      expectedRevision: 0,
      sha256: sha(text),
      bytes: Buffer.byteLength(text),
    }
    // `permit` presente e indefinido: o harness não pede a chave, e o corpo vai sem licença.
    const bare = await h.call(h.studentHeaders(kid), 'POST', path, {
      ...command,
      permit: undefined,
    })
    expect(bare.status).toBe(400)
    const key = await h.call(h.studentHeaders(kid), 'GET', `${path}/key/${sha(text)}`)
    expect(key.status).toBe(200)
    expect(String(key.body.storageKey)).toStartWith(`activity-attempts/v2/${attempt.id}/`)
    const saved = await h.call(h.studentHeaders(kid), 'POST', path, {
      ...command,
      permit: key.body,
    })
    expect(saved.status).toBe(200)
  })

  test('exclusão da criança (lote 3): tentativas e projeto saem, arquivos vão para a fila, a cerca fecha; repetir devolve o mesmo recibo', async () => {
    const kid = h.child()
    const other = h.child()
    const attempt = attemptOf((await start(kid, await licensed(kid))).body)
    expect((await save(kid, attempt.id, PASSING_PROJECT, 0)).status).toBe(200)
    const kept = attemptOf((await start(other, await licensed(other))).body)
    expect((await save(other, kept.id, PASSING_PROJECT, 0)).status).toBe(200)
    const repository = new DrizzleLearnerRemovalPeerRepository(h.db, h.now)
    const request = {
      purpose: 'learner_removal_peer_v1' as const,
      namespace: 'members' as const,
      operationId: randomUUID(),
      target: { kind: 'learner_profile' as const, profileId: kid.profileId },
      expectedPurposeHash: 'a'.repeat(64),
    }
    const window = () => {
      const at = h.now().getTime()
      return { validUntil: at + 2000, assertCurrent: () => at + 1, requestedBy: kid.userId }
    }
    const receipt = await repository.purge(request, window())
    expect(receipt).toMatchObject({ namespace: 'members', state: 'peer_purged', retained: {} })
    expect(receipt.deleted.activity_attempts).toBe(1)
    expect(receipt.deleted.attempt_project_revisions).toBe(1)
    expect(receipt.queued.activity_attempt_objects).toBeGreaterThanOrEqual(1)
    expect(learnerRemovalPeerReceiptHash(receipt)).toBe(receipt.receiptHash)
    // A criança não tem mais tentativa; o colega segue com a dele.
    expect((await get(kid, attempt.id)).status).not.toBe(200)
    expect((await get(other, kept.id)).status).toBe(200)
    const [fence] = await h.db
      .select({ deletedAt: canonicalLearnerProfiles.deletedAt })
      .from(canonicalLearnerProfiles)
      .where(eq(canonicalLearnerProfiles.profileId, kid.profileId))
    expect(fence?.deletedAt).not.toBeNull()
    const queued = await h.db
      .select({ reason: activityAttemptObjects.retireReason })
      .from(activityAttemptObjects)
      .where(eq(activityAttemptObjects.ownerId, attempt.id))
    expect(queued.length).toBeGreaterThan(0)
    expect(queued.every((row) => row.reason === 'removal')).toBe(true)
    // Repetir o mesmo pedido devolve o mesmo recibo; outro alvo na mesma operação é conflito.
    expect(await repository.purge(request, window())).toEqual(receipt)
    const conflict = await repository
      .purge({ ...request, target: { ...request.target, profileId: other.profileId } }, window())
      .catch((error: unknown) => error)
    expect(conflict instanceof Error).toBe(true)
  })

  test('F2c: o arquivo v1 de uma revisão de antes da licença também vai para a fila na exclusão', async () => {
    const kid = h.child()
    const attempt = attemptOf((await start(kid, await licensed(kid))).body)
    expect((await save(kid, attempt.id, PASSING_PROJECT, 0)).status).toBe(200)
    // A revisão como era antes da F2: o endereço v1, sem licença na chave.
    const [revision] = await h.db
      .select()
      .from(attemptProjectRevisions)
      .where(eq(attemptProjectRevisions.attemptId, attempt.id))
    if (!revision) throw new Error('revisão ausente')
    const legacyKey = attemptProjectKey(attempt.id, revision.stepId, revision.sha256)
    await h.db
      .update(attemptProjectRevisions)
      .set({ storageKey: legacyKey })
      .where(eq(attemptProjectRevisions.id, revision.id))
    // O v1 fora da retirada não entra na tabela das licenças (só a fila o aceita, já confirmado).
    const refused = await h.db
      .insert(activityAttemptObjects)
      .values({
        id: randomUUID(),
        ownerKind: 'attempt',
        ownerId: attempt.id,
        writerProfileId: kid.profileId,
        stepId: revision.stepId,
        sha256: 'f'.repeat(64),
        storageKey: attemptProjectKey(attempt.id, revision.stepId, 'f'.repeat(64)),
        issuedAt: h.now(),
        notBefore: h.now(),
      })
      .catch((error: unknown) => error)
    expect(refused instanceof Error).toBe(true)
    const repository = new DrizzleLearnerRemovalPeerRepository(h.db, h.now)
    const at = h.now().getTime()
    const receipt = await repository.purge(
      {
        purpose: 'learner_removal_peer_v1',
        namespace: 'members',
        operationId: randomUUID(),
        target: { kind: 'learner_profile', profileId: kid.profileId },
        expectedPurposeHash: 'a'.repeat(64),
      },
      { validUntil: at + 2000, assertCurrent: () => at + 1, requestedBy: kid.userId },
    )
    expect(receipt.queued.activity_attempt_legacy_objects).toBe(1)
    const rows = await h.db
      .select()
      .from(activityAttemptObjects)
      .where(eq(activityAttemptObjects.storageKey, legacyKey))
    expect(rows).toHaveLength(1)
    expect(rows[0]?.retireReason).toBe('removal')
    expect(rows[0]?.committedAt).not.toBeNull()
    expect(rows[0]?.writerProfileId).toBe(revision.writerProfileId)
  })

  test('exclusão em etapas: a janela que acaba no meio não perde o que foi feito; a chamada seguinte continua', async () => {
    const repository = new DrizzleLearnerRemovalPeerRepository(h.db, h.now)
    const request = (profileId: string) => ({
      purpose: 'learner_removal_peer_v1' as const,
      namespace: 'members' as const,
      operationId: randomUUID(),
      target: { kind: 'learner_profile' as const, profileId },
      expectedPurposeHash: 'a'.repeat(64),
    })
    // Uma janela que conta as conferências e fecha depois de `limit` delas.
    const window = (requestedBy: string, limit = Number.POSITIVE_INFINITY) => {
      const at = h.now().getTime()
      let calls = 0
      return {
        validUntil: at + 2000,
        assertCurrent: () => {
          calls += 1
          if (calls > limit) throw new Error('janela encerrada')
          return at + 1
        },
        requestedBy,
        calls: () => calls,
      }
    }
    // A régua: quantas conferências a exclusão inteira de uma criança igual faz.
    const reference = h.child()
    const first = attemptOf((await start(reference, await licensed(reference))).body)
    expect((await save(reference, first.id, PASSING_PROJECT, 0)).status).toBe(200)
    const whole = window(reference.userId)
    const expected = await repository.purge(request(reference.profileId), whole)
    const kid = h.child()
    const attempt = attemptOf((await start(kid, await licensed(kid))).body)
    expect((await save(kid, attempt.id, PASSING_PROJECT, 0)).status).toBe(200)
    const command = request(kid.profileId)
    const limit = Math.ceil(whole.calls() / 2)
    const failed = await repository
      .purge(command, window(kid.userId, limit))
      .catch((error: unknown) => error)
    expect(failed instanceof Error).toBe(true)
    // Ficou o andamento: a cerca já fechou, e o recibo ainda não existe.
    const [progress] = await h.db
      .select()
      .from(learnerRemovalPeerProgress)
      .where(eq(learnerRemovalPeerProgress.operationId, command.operationId))
    expect(progress?.stage).toBeGreaterThanOrEqual(1)
    const [fence] = await h.db
      .select({ deletedAt: canonicalLearnerProfiles.deletedAt })
      .from(canonicalLearnerProfiles)
      .where(eq(canonicalLearnerProfiles.profileId, kid.profileId))
    expect(fence?.deletedAt).not.toBeNull()
    // Outro alvo na mesma operação em andamento é conflito.
    const conflict = await repository
      .purge(
        { ...command, target: { ...command.target, profileId: reference.profileId } },
        window(kid.userId),
      )
      .catch((error: unknown) => error)
    expect(conflict instanceof Error).toBe(true)
    let receipt: Awaited<ReturnType<typeof repository.purge>> | undefined
    for (let call = 0; call < 10 && !receipt; call++)
      receipt = await repository.purge(command, window(kid.userId, limit)).catch(() => undefined)
    if (!receipt) throw new Error('a exclusão não terminou em etapas')
    // As contagens somadas batem com as da exclusão de uma vez só.
    expect(receipt.deleted).toEqual(expected.deleted)
    expect(receipt.queued).toEqual(expected.queued)
    expect(receipt.retained).toEqual(expected.retained)
    expect(learnerRemovalPeerReceiptHash(receipt)).toBe(receipt.receiptHash)
    const left = await h.db
      .select()
      .from(learnerRemovalPeerProgress)
      .where(eq(learnerRemovalPeerProgress.operationId, command.operationId))
    expect(left).toHaveLength(0)
    expect(await repository.purge(command, window(kid.userId))).toEqual(receipt)
  })

  test('exclusão da criança: perfil-padrão com o UUID de quem pediu não apaga nada e vai à revisão', async () => {
    const kid = h.child()
    const attempt = attemptOf((await start(kid, await licensed(kid))).body)
    const at = h.now().getTime()
    const receipt = await new DrizzleLearnerRemovalPeerRepository(h.db, h.now).purge(
      {
        purpose: 'learner_removal_peer_v1',
        namespace: 'members',
        operationId: randomUUID(),
        target: { kind: 'learner_profile', profileId: kid.profileId },
        expectedPurposeHash: 'a'.repeat(64),
      },
      { validUntil: at + 2000, assertCurrent: () => at + 1, requestedBy: kid.profileId },
    )
    expect(receipt.deleted).toEqual({})
    expect(receipt.retained).toEqual({ ambiguous_legacy_profile: 1 })
    expect((await get(kid, attempt.id)).status).toBe(200)
  })

  test('repetir a operação devolve a mesma tentativa; outro pedido com a mesma chave é conflito', async () => {
    const kid = h.child()
    const license = await licensed(kid)
    const body = {
      operationId: randomUUID(),
      revisionId: revisionId(),
      variantId: homeVariant,
      origin: { kind: 'family_library', libraryLicenseId: license },
    }
    const [first, second] = await Promise.all([
      h.call(h.studentHeaders(kid), 'POST', '/members/activity-attempts', body),
      h.call(h.studentHeaders(kid), 'POST', '/members/activity-attempts', body),
    ])
    expect(attemptOf(first.body).id).toBe(attemptIdFor(kid.profileId, body.operationId))
    expect(attemptOf(second.body).id).toBe(attemptOf(first.body).id)
    const rows = await h.db
      .select()
      .from(activityAttempts)
      .where(eq(activityAttempts.profileId, kid.profileId))
    expect(rows).toHaveLength(1)
    // A mesma chave num outro comando (pausar) é outro pedido: conflito, nada muda.
    const conflict = await h.call(
      h.studentHeaders(kid),
      'POST',
      `/members/activity-attempts/${attemptOf(first.body).id}/pause`,
      { operationId: body.operationId, expectedVersion: 1 },
    )
    expect(conflict.status).toBe(409)
    expect(conflict.body.error?.code).toBe('ATTEMPT_OPERATION_CONFLICT')
    // Mesmo comando e mesma chave com outro corpo também é conflito.
    const attemptId = attemptOf(first.body).id
    const pauseOp = randomUUID()
    const paused = await h.call(
      h.studentHeaders(kid),
      'POST',
      `/members/activity-attempts/${attemptId}/pause`,
      { operationId: pauseOp, expectedVersion: 1 },
    )
    expect(paused.status).toBe(200)
    const changed = await h.call(
      h.studentHeaders(kid),
      'POST',
      `/members/activity-attempts/${attemptId}/pause`,
      { operationId: pauseOp, expectedVersion: 7 },
    )
    expect(changed.body.error?.code).toBe('ATTEMPT_OPERATION_CONFLICT')
    // Versão desatualizada (outra tela já pausou): conflito de versão, nada muda.
    const stale = await h.call(
      h.studentHeaders(kid),
      'POST',
      `/members/activity-attempts/${attemptId}/resume`,
      { operationId: randomUUID(), expectedVersion: 1 },
    )
    expect(stale.status).toBe(409)
    expect(stale.body.error?.code).toBe('ATTEMPT_VERSION_CONFLICT')
    expect(attemptOf((await get(kid, attemptId)).body).state).toBe('paused')
  })

  test('licença de outra biblioteca, versão substituída e sessão de adulto não começam', async () => {
    const kid = h.child()
    const license = await licensed(kid)
    const other = await h.authoring.publishedLibrary()
    const otherLicense = await licensed(kid, other.library.id)
    // A licença indicada precisa cobrir a biblioteca da atividade.
    const crossed = await start(kid, otherLicense)
    expect(crossed.status).toBe(403)
    // Nova publicação da mesma atividade: a versão antiga não começa mais.
    const lib = await h.authoring.library()
    const first = await h.authoring.publishApproved(lib)
    await h.grantLibrary(lib.id, kid.profileId)
    const lib2Home = first.publication.variants.find((v) => v.audience === 'home')
    if (!lib2Home) throw new Error('sem variante')
    const saved = await h.libraryRepo.saveDraft(h.author, {
      requestId: randomUUID(),
      draftId: first.draft.id,
      expectedVersion: first.draft.version,
      content: ActivityDraftContentSchema.parse({ ...first.publication, title: 'Versão 2' }),
    })
    const preview = await h.libraryRepo.preview(h.author, {
      requestId: randomUUID(),
      draftId: saved.id,
      expectedVersion: saved.version,
    })
    const review = await h.libraryRepo.recordReview(h.reviewer, {
      requestId: randomUUID(),
      previewId: preview.id,
      contentSha256: preview.contentSha256,
      decision: 'approved',
      summary: 'Título revisado.',
      criteria: h.authoring.observations(first.publication),
    })
    await h.libraryRepo.publish(h.author, {
      requestId: randomUUID(),
      draftId: saved.id,
      expectedVersion: saved.version,
      expectedCurrentRevisionId: first.revision.id,
      previewId: preview.id,
      contentSha256: preview.contentSha256,
      reviewId: review.id,
    })
    const refused = await h.call(h.studentHeaders(kid), 'POST', '/members/activity-attempts', {
      operationId: randomUUID(),
      revisionId: first.revision.id,
      variantId: lib2Home.id,
      origin: { kind: 'family_library', libraryLicenseId: license },
    })
    expect(refused.status).toBe(409)
    expect(refused.body.error?.code).toBe('ACTIVITY_REVISION_NOT_CURRENT')
    // Sessão de adulto (responsável) não trabalha numa atividade da criança.
    const parent = h.parentOf(kid)
    const adult = await h.call(h.parentHeaders(parent), 'POST', '/members/activity-attempts', {
      operationId: randomUUID(),
      revisionId: revisionId(),
      variantId: homeVariant,
      origin: { kind: 'family_library', libraryLicenseId: license },
    })
    expect(adult.status).toBe(403)
  })

  test('sem licença, Auth fora, variante profissional e retirada por segurança têm respostas próprias', async () => {
    const kid = h.child()
    const nobody = h.child()
    const refused = await start(nobody, randomUUID())
    expect(refused.status).toBe(403)
    expect(refused.body.error?.code).toBe('ACTIVITY_ACCESS_DENIED')
    const license = await licensed(kid)
    const professional = await start(kid, license, professionalVariant)
    expect(professional.status).toBe(403)
    h.state.authDown = true
    try {
      const down = await start(kid, license)
      expect(down.status).toBe(503)
    } finally {
      h.state.authDown = false
    }
    expect(
      await h.db
        .select()
        .from(activityAttempts)
        .where(eq(activityAttempts.profileId, kid.profileId)),
    ).toHaveLength(0)
    // Biblioteca própria para a retirada não afetar as outras provas.
    const other = await h.authoring.publishedLibrary()
    const otherHome = other.activity.publication.variants.find((v) => v.audience === 'home')
    if (!otherHome) throw new Error('sem variante')
    const otherLicense = await licensed(kid, other.library.id)
    const attempt = attemptOf(
      (await start(kid, otherLicense, otherHome.id, other.activity.revision.id)).body,
    )
    const execution = () => h.libraryRepo.revisionExecution(other.activity.revision.id)
    expect(await execution()).toEqual({ blocksExecution: null })
    expect(await h.libraryRepo.revisionExecution(randomUUID())).toBeNull()
    await h.libraryRepo.withdraw(h.author, {
      requestId: randomUUID(),
      revisionId: other.activity.revision.id,
      expectedCurrentRevisionId: other.activity.revision.id,
      reason: 'safety',
      impact: 'Retirada sintética de segurança para a prova da P1-11.',
      replacementRevisionId: null,
    })
    expect(await execution()).toEqual({ blocksExecution: true })
    const blocked = await get(kid, attempt.id)
    expect(blocked.status).toBe(410)
    const [row] = await h.db
      .select()
      .from(activityAttempts)
      .where(eq(activityAttempts.id, attempt.id))
    expect(row?.state).toBe('blocked_by_policy')
    const again = await start(kid, otherLicense, otherHome.id, other.activity.revision.id)
    expect(again.status).toBe(410)
    const withdrawnProject = await h.call(
      h.studentHeaders(kid),
      'GET',
      `/members/activity-attempts/${attempt.id}/projects/${otherHome.steps[0]?.id}`,
    )
    expect(withdrawnProject.status).toBe(410)
  })

  test('regra com profissional sem quem confirme encerra aguardando validação, sem concluir', async () => {
    // Publicação real (P1-10) com uma observação editorial na partida: na variante profissional
    // ela exige quem tem o papel. A F1 não abre variante profissional para a família, então a
    // tentativa é montada pelo repositório (a origem de oficina e escola chega com P1-15 e F2);
    // salvar, conferir, jogar e fechar passam pelas rotas e pelo serviço reais.
    const lib = await h.authoring.library()
    const base = await h.authoring.content('Atividade com observação')
    const observation = randomUUID()
    const body = {
      ...base,
      objectives: [
        ...base.objectives,
        {
          id: randomUUID(),
          observableResult: 'Conta o que mudou ao jogar.',
          criterionIds: [observation],
        },
      ],
      criteria: [
        ...base.criteria,
        {
          id: observation,
          statement: 'Jogou e percebeu a mudança da regra.',
          verification: 'editorial_observation' as const,
          scope: 'creator_action' as const,
          requiresAuthorialChange: false as const,
          ruleRef: 'observacao-jogar',
        },
      ],
      variants: base.variants.map((variant) => ({
        ...variant,
        steps: variant.steps.map((step) =>
          step.workspace.kind === 'playtest'
            ? { ...step, criterionIds: [...step.criterionIds, observation] }
            : step,
        ),
      })),
    }
    const approved = await h.authoring.approvedPreview(lib, body)
    const revision = await h.libraryRepo.publish(h.author, {
      requestId: randomUUID(),
      draftId: approved.draft.id,
      expectedVersion: approved.draft.version,
      expectedCurrentRevisionId: null,
      previewId: approved.preview.id,
      contentSha256: approved.preview.contentSha256,
      reviewId: approved.review.id,
    })
    const professional = approved.publication.variants.find((v) => v.audience === 'professional')
    if (!professional) throw new Error('sem variante profissional')
    const [build, playing] = professional.steps
    if (!build || !playing) throw new Error('sem etapas')
    const kid = h.child()
    await h.grantLibrary(lib.id, kid.profileId)
    const policy = deriveCompletionPolicy(approved.publication, professional.id)
    if (!policy) throw new Error('sem política')
    expect(policy.requirements.some((item) => item.kind === 'authorized_confirmation')).toBe(true)
    const repository = new DrizzleActivityAttemptRepository(h.db)
    const attemptId = randomUUID()
    const familyId = randomUUID()
    await h.db.transaction((tx) =>
      repository.insertAttempt(tx, {
        id: attemptId,
        profileId: kid.profileId,
        creatorAccountId: kid.userId,
        familyId,
        libraryId: lib.id,
        activityId: revision.activityId,
        revisionId: revision.id,
        variantId: professional.id,
        origin: { kind: 'family_library', familyId, libraryLicenseId: randomUUID() },
        libraryLicenseId: randomUUID(),
        policy,
        state: 'created',
        completedAt: null,
        completionMode: null,
        closedReason: null,
        predecessorAttemptId: null,
        sharedSessionId: null,
        startedAt: h.now(),
      }),
    )
    const text = JSON.stringify(PASSING_PROJECT)
    const headers = h.studentHeaders(kid)
    const path = `/members/activity-attempts/${attemptId}`
    expect(
      (
        await h.call(headers, 'POST', `${path}/projects/${build.id}`, {
          operationId: randomUUID(),
          expectedRevision: 0,
          sha256: sha(text),
          bytes: Buffer.byteLength(text),
        })
      ).status,
    ).toBe(200)
    await h.call(headers, 'POST', `${path}/verifications`, {
      operationId: randomUUID(),
      stepId: build.id,
      revision: 1,
      project: PASSING_PROJECT,
    })
    await h.call(headers, 'POST', `${path}/participation-records`, {
      operationId: randomUUID(),
      stepId: playing.id,
      criterionId: null,
      projectRevision: 1,
      statement: 'Joguei',
      withSupport: false,
    })
    // A criança não declara a observação da variante profissional: só quem tem o papel confirma.
    const declared = await h.call(headers, 'POST', `${path}/participation-records`, {
      operationId: randomUUID(),
      stepId: playing.id,
      criterionId: observation,
      projectRevision: 1,
      statement: 'Consegui',
      withSupport: false,
    })
    expect(declared.status).toBe(422)
    const [before] = await h.db
      .select()
      .from(activityAttempts)
      .where(eq(activityAttempts.id, attemptId))
    const closed = await complete(kid, attemptId, before?.version ?? 0)
    expect(closed.status).toBe(200)
    expect(attemptOf(closed.body)).toMatchObject({
      state: 'closed_pending_validation',
      completedAt: null,
    })
    const [row] = await h.db
      .select()
      .from(activityAttempts)
      .where(eq(activityAttempts.id, attemptId))
    expect(row?.state).toBe('closed_pending_validation')
    expect(row?.completedAt).toBeNull()
    expect(await xpOf(kid.profileId)).toBe(0)
  })

  test('dupla: cada criança com a própria licença e tentativa; autoria por quem estava na vez', async () => {
    const family = randomUUID()
    const ana = h.child(family)
    const bia = h.child(family)
    const stranger = h.parentOf()
    const parent = h.parentOf(ana, bia)
    const anaLicense = await licensed(ana)
    const biaLicense = await licensed(bia)
    const pair = `${ana.profileId},${bia.profileId}`
    const refused = await h.call(
      h.parentHeaders(stranger),
      'GET',
      `/members/parents/shared-learning-options?profileIds=${pair}`,
    )
    expect(refused.status).toBe(404)
    const options = await h.call(
      h.parentHeaders(parent),
      'GET',
      `/members/parents/shared-learning-options?profileIds=${pair}`,
    )
    expect(options.status).toBe(200)
    expect(JSON.stringify(options.body)).toContain(libraryId())
    const activityOptions = await h.call(
      h.parentHeaders(parent),
      'GET',
      `/members/parents/shared-learning-options?profileIds=${pair}&libraryId=${libraryId()}`,
    )
    expect(activityOptions.status).toBe(200)
    expect(JSON.stringify(activityOptions.body)).toContain(revisionId())
    // Irmã sem a biblioteca: a atividade não aparece para a dupla com ela.
    const caio = h.child(family)
    const parentOfThree = h.parentOf(ana, caio)
    const uncovered = await h.call(
      h.parentHeaders(parentOfThree),
      'GET',
      `/members/parents/shared-learning-options?profileIds=${ana.profileId},${caio.profileId}`,
    )
    expect(uncovered.status).toBe(200)
    expect(JSON.stringify(uncovered.body)).not.toContain(revisionId())
    const created = await h.call(
      h.parentHeaders(parent),
      'POST',
      '/members/parents/shared-learning-sessions',
      {
        operationId: randomUUID(),
        revisionId: revisionId(),
        variantId: homeVariant,
        profileIds: [ana.profileId, bia.profileId],
      },
    )
    expect(created.status).toBe(200)
    const sessionId = String(created.body.id)
    // Criança de outra família não entra.
    const outsider = h.child()
    await licensed(outsider)
    expect(
      (
        await h.call(
          h.studentHeaders(outsider),
          'POST',
          `/members/shared-learning-sessions/${sessionId}/join`,
          {
            operationId: randomUUID(),
            libraryLicenseId: randomUUID(),
          },
        )
      ).status,
    ).toBe(404)
    const joinA = await h.call(
      h.studentHeaders(ana),
      'POST',
      `/members/shared-learning-sessions/${sessionId}/join`,
      {
        operationId: randomUUID(),
        libraryLicenseId: anaLicense,
      },
    )
    const joinB = await h.call(
      h.studentHeaders(bia),
      'POST',
      `/members/shared-learning-sessions/${sessionId}/join`,
      {
        operationId: randomUUID(),
        libraryLicenseId: biaLicense,
      },
    )
    const a = attemptOf(joinA.body)
    const b = attemptOf(joinB.body)
    expect(a.id).not.toBe(b.id)
    // Ana salva (vez dela); a conferência do artefato vale para as duas.
    expect((await save(ana, a.id, PASSING_PROJECT, 0)).status).toBe(200)
    const echo = await save(bia, b.id, PASSING_PROJECT, 1)
    expect(echo.status).toBe(200)
    expect(echo.body).toMatchObject({ revision: 1 })
    await verify(bia, b.id, 1, PASSING_PROJECT)
    await play(bia, b.id, 1)
    const biaNow = attemptOf((await get(bia, b.id)).body)
    const biaEarly = await complete(bia, b.id, biaNow.version)
    expect(biaEarly.status).toBe(422)
    // Bia muda o projeto na vez dela: a partida da Ana na revisão 1 deixa de valer.
    await play(ana, a.id, 1)
    const changed = {
      blocksState: { blocks: { blocks: [{ type: 'sz_frame_start' }, { type: 'sz_frame_start' }] } },
    }
    expect((await save(bia, b.id, changed, 1)).status).toBe(200)
    const anaNow = attemptOf((await get(ana, a.id)).body)
    expect((await complete(ana, a.id, anaNow.version)).status).toBe(422)
    await verify(ana, a.id, 2, changed)
    await play(ana, a.id, 2)
    await play(bia, b.id, 2)
    expect((await complete(ana, a.id, anaNow.version)).status).toBe(200)
    expect((await complete(bia, b.id, biaNow.version)).status).toBe(200)
    const writers = await h.db
      .select({
        writer: attemptProjectRevisions.writerProfileId,
        revision: attemptProjectRevisions.revision,
      })
      .from(attemptProjectRevisions)
      .where(eq(attemptProjectRevisions.sharedSessionId, sessionId))
    expect(writers.map((row) => row.writer).sort()).toEqual([ana.profileId, bia.profileId].sort())
    const listed = await h.call(
      h.parentHeaders(parent),
      'GET',
      `/members/parents/children/${ana.profileId}/shared-learning-sessions`,
    )
    expect(listed.status).toBe(200)
  })

  test('Jornada: a execução própria é uma por perfil e curso e fixa o manifesto', async () => {
    const kid = h.child()
    const other = h.child()
    const courseId = randomUUID()
    h.journeyCourses.set(courseId, [randomUUID(), randomUUID()])
    const resolve = (who: Child, selection: unknown = { kind: 'self_directed' }) =>
      h.call(h.studentHeaders(who), 'POST', '/members/journey-executions', { courseId, selection })
    const first = await resolve(kid)
    const second = await resolve(kid)
    expect(first.status).toBe(200)
    const execution = first.body.execution as { id: string; coursePublicationRevisionId: string }
    expect((second.body.execution as { id: string }).id).toBe(execution.id)
    expect((first.body.manifest as unknown[]).length).toBe(2)
    const theirs = await resolve(other)
    expect((theirs.body.execution as { id: string }).id).not.toBe(execution.id)
    expect(
      (await h.call(h.studentHeaders(other), 'GET', `/members/journey-executions/${execution.id}`))
        .status,
    ).toBe(404)
    const assignment = await resolve(kid, { kind: 'assignment', recipientId: randomUUID() })
    expect(assignment.status).toBe(503)
    expect(assignment.body.error?.code).toBe('ACTIVITY_ORIGIN_UNAVAILABLE')
  })
})
