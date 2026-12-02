import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  AccessIdentityRequestSchema,
  AccessIdentityScopeSchema,
} from '@sistemazero/core/access-rights'
import {
  type ActivityDraftContent,
  ActivityDraftContentSchema,
  type ActivityLibraryView,
  type ActivityMaterialAudience,
  type ActivityPublicationContent,
  ActivityPublicationContentSchema,
  type EditorialCriterionObservation,
} from '@sistemazero/core/activity-library'
import type { ComponentFulfillmentCommand } from '@sistemazero/core/commerce/family-order'
import { PurchasedOfferComponentSchema } from '@sistemazero/core/family-commerce'
import { LearnerProfileActorSchema } from '@sistemazero/core/family-identity'
import { LearnerStorageScopeSchema } from '@sistemazero/core/learning-identity'
import { createLogger } from '@sistemazero/core/logging'
import { sha256Hex } from '@sistemazero/core/security'
import { and, eq, sql } from 'drizzle-orm'
import { Elysia } from 'elysia'
import { createAccessRights } from '../../src/access-rights.composition'
import { ActivityLearnerService } from '../../src/application/activity-library/activity-learner.service'
import { FulfillPurchasedComponentsService } from '../../src/application/commerce/fulfill-purchased-components.service'
import { ParentControlsService } from '../../src/application/parent-controls/parent-controls.service'
import { UsageTimeService } from '../../src/application/usage-time/usage-time.service'
import type { AccessSourceCommand } from '../../src/domain/access-rights/source-command'
import { purchaseSourceId } from '../../src/domain/commerce/purchase-delivery'
import { DrizzleActivityLibraryRepository } from '../../src/infrastructure/persistence/drizzle/activity-library.repository'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleParentControlsRepository } from '../../src/infrastructure/persistence/drizzle/parent-controls.repository'
import { DrizzlePurchaseFulfillmentRepository } from '../../src/infrastructure/persistence/drizzle/purchase-fulfillment.repository'
import {
  accessGrants,
  activities,
  activityRevisions,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleUsageTimeRepository } from '../../src/infrastructure/persistence/drizzle/usage-time.repository'
import { accessRightsInternalRoutes } from '../../src/interfaces/http/routes/access-rights-internal.routes'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from '../db/access-rights-database'

/**
 * Contrato de aceite da P1-10 (plano da fase 1, §P1-10). Cobertura: ponto de partida que já
 * cumpre tudo, publicação concorrente, documento da etapa, leitura infantil sem guias/solução e
 * leitura fixada por revisão. Extras: licença, autoaprovação, prévia vencida, replay, biblioteca
 * sem atividade, diretório da venda e retirada por segurança.
 */
export type ProbeP110 = {
  baselineSatisfiesEverything(): Promise<{ code: string; issues: readonly string[] }>
  concurrentPublish(): Promise<{ revisions: number; conflicts: readonly string[] }>
  stepWithoutDocument(): Promise<{ ready: boolean; codes: readonly string[] }>
  learnerReadHidesPrivate(): Promise<{
    professionalGuideLeaked: boolean
    professionalVariantLeaked: boolean
    solutionLeaked: boolean
    learnerMaterialsShown: boolean
  }>
  newRevisionKeepsPinnedRead(): Promise<{ pinnedUnchanged: boolean; listShowsNew: boolean }>
}

export async function assertP110(sut: ProbeP110) {
  const baseline = await sut.baselineSatisfiesEverything()
  expect(baseline.code).toBe('BASELINE_ALREADY_SATISFIES')
  expect(baseline.issues).toContain('BASELINE_ALREADY_SATISFIES')
  const race = await sut.concurrentPublish()
  expect(race).toEqual({ revisions: 1, conflicts: ['VERSION_CONFLICT'] })
  const step = await sut.stepWithoutDocument()
  expect(step.ready).toBe(false)
  expect(step.codes).toContain('LEARNER_DOCUMENT_REQUIRED')
  expect(await sut.learnerReadHidesPrivate()).toEqual({
    professionalGuideLeaked: false,
    professionalVariantLeaked: false,
    solutionLeaked: false,
    learnerMaterialsShown: true,
  })
  expect(await sut.newRevisionKeepsPinnedRead()).toEqual({
    pinnedUnchanged: true,
    listShowsNew: true,
  })
}

const AUTH_TOKEN = 'p110-auth-token-0123456789'
const RIGHTS_TOKEN = 'p110-access-rights-token-0123456789abcdef'
const DAY = 86_400_000

/** Rejeição do SQL sem `expect(promise).rejects` (deixa a transação parada no Bun). */
const rejectionOf = (promise: Promise<unknown>) =>
  promise.then(
    () => null,
    (error: unknown) => error as Error & { code?: string; issues?: { code: string }[] },
  )

/**
 * Conector real: repositório e serviços do Members sobre PostgreSQL com as migrations oficiais,
 * decisão de acesso composta (`createAccessRights`) e as fontes gravadas pela rota interna.
 * O Auth é um dublê HTTP só da identidade (`LearnerStorageScope`/`AccessIdentityScope`).
 */
describe.skipIf(!accessRightsDatabaseUrl)('P1-10: bibliotecas de atividades', () => {
  let database: { connection: DbConnection; close(): Promise<void> }
  let auth: ReturnType<typeof Bun.serve>
  let repo: DrizzleActivityLibraryRepository
  let learner: ActivityLearnerService
  let rights: { handle(request: Request): Promise<Response> }
  const clock = () => new Date()
  const author = randomUUID()
  const reviewer = randomUUID()

  beforeAll(async () => {
    database = await openAccessRightsDatabase()
    const db = database.connection.db
    auth = Bun.serve({
      port: 0,
      async fetch(request) {
        if (request.headers.get('x-internal-token') !== AUTH_TOKEN)
          return new Response(null, { status: 401 })
        const url = new URL(request.url)
        const now = Date.now()
        if (url.pathname === '/auth/internal/learner-storage') {
          const actor = LearnerProfileActorSchema.parse(await request.json())
          return Response.json(
            LearnerStorageScopeSchema.parse({
              state: 'resolved',
              actor,
              verifiedActor: {
                actorId: actor.userId,
                sessionId: actor.sessionId,
                familyId: null,
                kind: 'learner',
                effectiveProfileId: actor.profileId,
                supportCaseId: null,
                authorizationVersion: 1,
              },
              identity: {
                kind: 'learner_profile',
                profileId: actor.profileId,
                creatorAccountSnapshotId: actor.userId,
              },
              authorizationVersion: 1,
              checkedAt: new Date(now).toISOString(),
              validUntil: new Date(now + 2_000).toISOString(),
            }),
          )
        }
        if (url.pathname === '/auth/internal/access-identity') {
          const body = AccessIdentityRequestSchema.parse(await request.json())
          return Response.json(
            AccessIdentityScopeSchema.parse({
              profileId: body.profileId,
              admission: 'ready',
              actorAllowed: true,
              authorizationVersion: 1,
              validUntil: new Date(now + 2_000).toISOString(),
            }),
          )
        }
        return new Response(null, { status: 404 })
      },
    })
    const logger = createLogger({ level: 'error' })
    const parentControls = new ParentControlsService(
      new DrizzleParentControlsRepository(db, clock),
      clock,
    )
    const accessRights = createAccessRights({
      db,
      env: {
        AUTH_BASE_URL: `http://127.0.0.1:${auth.port}`,
        AUTH_INTERNAL_TOKEN: AUTH_TOKEN,
        MEMBERS_ACCESS_RIGHTS_TOKEN: RIGHTS_TOKEN,
        ACCESS_SHADOW_SAMPLE_RATE: 0,
      },
      clock,
      logger,
      parentControls,
      usage: new UsageTimeService(new DrizzleUsageTimeRepository(db), parentControls, clock),
    })
    rights = new Elysia().use(accessRightsInternalRoutes(accessRights.internalRoutes))
    repo = new DrizzleActivityLibraryRepository(db, clock)
    learner = new ActivityLearnerService({ access: accessRights.learner, repository: repo })
  }, 120_000)

  afterAll(async () => {
    auth?.stop(true)
    if (database) await database.close()
  }, 30_000)

  // ── Montagem ─────────────────────────────────────────────────────────────────────────────

  async function material(audience: ActivityMaterialAudience) {
    const sha256 = sha256Hex(randomUUID())
    const reserved = await repo.reserveMaterial(author, {
      requestId: randomUUID(),
      sha256,
      mime: 'application/pdf',
      bytes: 1024,
      audience,
      title: `Material ${audience}`,
      licenseRef: 'CC-BY-4.0',
      licenseNote: 'Produzido pela equipe para a prova.',
    })
    await repo.confirmMaterial({
      materialId: reserved.id,
      sha256,
      mime: 'application/pdf',
      bytes: 1024,
    })
    return { materialId: reserved.id, sha256 }
  }

  async function variant(audience: 'home' | 'professional', criterionId: string) {
    const baseline = {
      kind: 'project',
      tool: 'studio',
      ...(await material('learner')),
      formatVersion: 'p110',
    }
    const solution = { ...baseline, ...(await material('reviewer')) }
    const projectStepId = randomUUID()
    return {
      id: randomUUID(),
      title: audience === 'home' ? 'Construção em casa' : 'Turma com mediação',
      audience,
      devices: ['desktop'],
      format: 'complete',
      authorialContribution: 'A criança adiciona uma regra ao projeto base.',
      requiredChanges: ['Criar a regra que altera a ação.'],
      baseline,
      solution,
      estimatedMinutes: 25,
      prerequisites: [],
      supports: ['Dividir a regra em duas partes.'],
      alternatives: ['Retomar o mesmo projeto depois.'],
      steps: [
        {
          id: projectStepId,
          title: 'Construir a regra',
          learnerDocument: { kind: 'learner_document', ...(await material('learner')) },
          workspace: {
            kind: 'project',
            tool: 'studio',
            start: { kind: 'material', project: baseline },
            importFromSteps: [],
          },
          criterionIds: [criterionId],
          assets: [],
        },
        {
          id: randomUUID(),
          title: 'Experimentar o que criou',
          learnerDocument: { kind: 'learner_document', ...(await material('learner')) },
          workspace: { kind: 'playtest', projectStepId },
          criterionIds: [criterionId],
          assets: [],
        },
      ],
    }
  }

  async function content(title = 'Regra que muda o jogo'): Promise<ActivityPublicationContent> {
    const criterionId = randomUUID()
    return ActivityPublicationContentSchema.parse({
      title,
      description: 'Atividade sintética da prova P1-10, sem conteúdo curricular real.',
      objectives: [
        {
          id: randomUUID(),
          observableResult: 'O projeto responde à regra que a criança construiu.',
          criterionIds: [criterionId],
        },
      ],
      criteria: [
        {
          id: criterionId,
          statement: 'A regra autoral muda uma ação observável do projeto.',
          verification: 'native_check',
          scope: 'artifact',
          requiresAuthorialChange: true,
          ruleRef: 'p110-rule',
        },
      ],
      skillsPracticed: ['p110-skill'],
      curricularReferences: [
        { framework: 'BNCC', code: 'p110-code', sourceDocument: 'p110-curriculum-document' },
      ],
      startingInstructions: 'Abra o projeto base para construir sua regra.',
      playtestProcedure: ['Execute o projeto e observe a regra criada.'],
      homeGuide: { kind: 'home_guide', ...(await material('guardian')) },
      professionalGuide: { kind: 'professional_guide', ...(await material('professional')) },
      variants: [await variant('home', criterionId), await variant('professional', criterionId)],
    })
  }

  async function library(curriculumFramework: string | null = 'BNCC') {
    const slug = `p110-${randomUUID().slice(0, 8)}`
    return repo.createLibrary(author, {
      requestId: randomUUID(),
      slug,
      title: `Biblioteca ${slug}`,
      description: 'Biblioteca livre criada pela prova.',
      curriculumFramework,
    })
  }

  async function draftWith(lib: ActivityLibraryView, body: ActivityDraftContent) {
    const created = await repo.createDraft(author, {
      requestId: randomUUID(),
      libraryId: lib.id,
      title: body.title,
    })
    return repo.saveDraft(author, {
      requestId: randomUUID(),
      draftId: created.id,
      expectedVersion: created.version,
      content: body,
    })
  }

  function observations(
    body: ActivityPublicationContent,
    baseline: EditorialCriterionObservation['baseline'] = 'not_met',
  ): EditorialCriterionObservation[] {
    return body.variants.flatMap((v) =>
      body.criteria.map((c) => ({
        variantId: v.id,
        criterionId: c.id,
        baseline,
        solution: 'met' as const,
        note: '',
      })),
    )
  }

  async function approvedPreview(lib: ActivityLibraryView, body?: ActivityPublicationContent) {
    const publication = body ?? (await content())
    const draft = await draftWith(lib, ActivityDraftContentSchema.parse(publication))
    const preview = await repo.preview(author, {
      requestId: randomUUID(),
      draftId: draft.id,
      expectedVersion: draft.version,
    })
    expect(preview.issues).toEqual([])
    const review = await repo.recordReview(reviewer, {
      requestId: randomUUID(),
      previewId: preview.id,
      contentSha256: preview.contentSha256,
      decision: 'approved',
      summary: 'Lacuna autoral real e solução que cumpre o critério.',
      criteria: observations(publication),
    })
    return { publication, draft, preview, review }
  }

  async function publishApproved(lib: ActivityLibraryView) {
    const approved = await approvedPreview(lib)
    const revision = await repo.publish(author, {
      requestId: randomUUID(),
      draftId: approved.draft.id,
      expectedVersion: approved.draft.version,
      expectedCurrentRevisionId: null,
      previewId: approved.preview.id,
      contentSha256: approved.preview.contentSha256,
      reviewId: approved.review.id,
    })
    return { ...approved, revision }
  }

  async function grantLibrary(libraryId: string) {
    const profileId = randomUUID()
    const ref = { kind: 'purchase' as const, id: randomUUID(), version: 1 }
    const beneficiary = { kind: 'profile' as const, profileId }
    const command: AccessSourceCommand = {
      operationId: randomUUID(),
      expectedVersion: 0,
      source: ref,
      beneficiary,
      profileCapacity: null,
      state: 'confirmed',
      grants: [
        {
          id: randomUUID(),
          beneficiary,
          source: ref,
          resource: { kind: 'activity_library', libraryId, catalogAudience: 'family' },
          actions: ['start', 'continue', 'read'],
          startsAt: new Date(Date.now() - 60_000).toISOString(),
          endsAt: new Date(Date.now() + 30 * DAY).toISOString(),
          policyVersion: 'p110-probe-v1',
          status: 'active',
        },
      ],
    }
    const response = await rights.handle(
      new Request('http://members.test/members/internal/access/sources', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-access-rights-token': RIGHTS_TOKEN },
        body: JSON.stringify(command),
      }),
    )
    expect(response.status).toBe(200)
    return { userId: randomUUID(), profileId, sessionId: randomUUID() }
  }

  // ── Probe ────────────────────────────────────────────────────────────────────────────────

  const sut: ProbeP110 = {
    async baselineSatisfiesEverything() {
      const lib = await library()
      const publication = await content()
      const draft = await draftWith(lib, ActivityDraftContentSchema.parse(publication))
      const preview = await repo.preview(author, {
        requestId: randomUUID(),
        draftId: draft.id,
        expectedVersion: draft.version,
      })
      const error = await rejectionOf(
        repo.recordReview(reviewer, {
          requestId: randomUUID(),
          previewId: preview.id,
          contentSha256: preview.contentSha256,
          decision: 'approved',
          summary: 'O ponto de partida já faz tudo.',
          criteria: observations(publication, 'met'),
        }),
      )
      return { code: error?.code ?? 'none', issues: (error?.issues ?? []).map((i) => i.code) }
    },

    async concurrentPublish() {
      const lib = await library()
      const { draft, preview, review } = await approvedPreview(lib)
      const command = () => ({
        requestId: randomUUID(),
        draftId: draft.id,
        expectedVersion: draft.version,
        expectedCurrentRevisionId: null,
        previewId: preview.id,
        contentSha256: preview.contentSha256,
        reviewId: review.id,
      })
      const results = await Promise.all([
        rejectionOf(repo.publish(author, command())),
        rejectionOf(repo.publish(author, command())),
      ])
      const [activity] = await database.connection.db
        .select({ id: activities.id })
        .from(activities)
        .where(eq(activities.id, draft.activityId))
      const rows = await database.connection.db
        .select({ id: activityRevisions.id })
        .from(activityRevisions)
        .where(eq(activityRevisions.activityId, activity?.id as string))
      return {
        revisions: rows.length,
        conflicts: results.filter((r) => r !== null).map((r) => r?.code ?? 'unknown'),
      }
    },

    async stepWithoutDocument() {
      const lib = await library()
      const publication = await content()
      const [home, professional] = publication.variants
      const broken = ActivityDraftContentSchema.parse({
        ...publication,
        variants: [
          {
            ...home,
            steps: home?.steps.map((step, index) =>
              index === 0 ? { ...step, learnerDocument: null } : step,
            ),
          },
          professional,
        ],
      })
      const draft = await draftWith(lib, broken)
      const preview = await repo.preview(author, {
        requestId: randomUUID(),
        draftId: draft.id,
        expectedVersion: draft.version,
      })
      // A revisão de uma prévia com pendência é recusada pelo mesmo código.
      const error = await rejectionOf(
        repo.recordReview(reviewer, {
          requestId: randomUUID(),
          previewId: preview.id,
          contentSha256: preview.contentSha256,
          decision: 'approved',
          summary: 'Tentativa de aprovar com pendência.',
          criteria: observations(publication),
        }),
      )
      expect(error?.code).toBe('LEARNER_DOCUMENT_REQUIRED')
      return { ready: preview.ready, codes: preview.issues.map((issue) => issue.code) }
    },

    async learnerReadHidesPrivate() {
      const lib = await library()
      const { publication, revision } = await publishApproved(lib)
      const actor = await grantLibrary(lib.id)
      const read = await learner.read(actor, revision.id, null)
      const serialized = JSON.stringify(read)
      const professionalVariant = publication.variants.find((v) => v.audience === 'professional')
      const homeVariant = publication.variants.find((v) => v.audience === 'home')
      // Pedir a variante profissional pelo id também não abre.
      const asked = await rejectionOf(
        learner.read(actor, revision.id, professionalVariant?.id ?? null),
      )
      expect(asked?.code).toBe('ACTIVITY_ACCESS_DENIED')
      // Sem licença da biblioteca, nada sai.
      const stranger = { userId: randomUUID(), profileId: randomUUID(), sessionId: randomUUID() }
      expect((await rejectionOf(learner.read(stranger, revision.id, null)))?.code).toBe(
        'ACTIVITY_ACCESS_DENIED',
      )
      return {
        professionalGuideLeaked:
          serialized.includes(publication.professionalGuide?.materialId ?? '-') ||
          serialized.includes(publication.homeGuide?.materialId ?? '-'),
        professionalVariantLeaked:
          serialized.includes(professionalVariant?.id ?? '-') ||
          read.variants.some((v) => v.id === professionalVariant?.id),
        solutionLeaked: publication.variants.some((v) =>
          serialized.includes(v.solution?.materialId ?? '-'),
        ),
        learnerMaterialsShown:
          read.content.variantId === homeVariant?.id &&
          read.content.steps.every((step) => step.learnerDocument !== null),
      }
    },

    async newRevisionKeepsPinnedRead() {
      const lib = await library()
      const first = await publishApproved(lib)
      const actor = await grantLibrary(lib.id)
      const before = await learner.read(actor, first.revision.id, null)
      const changed = ActivityDraftContentSchema.parse({
        ...first.publication,
        title: 'Regra que muda o jogo, versão 2',
      })
      const saved = await repo.saveDraft(author, {
        requestId: randomUUID(),
        draftId: first.draft.id,
        expectedVersion: first.draft.version,
        content: changed,
      })
      const preview = await repo.preview(author, {
        requestId: randomUUID(),
        draftId: saved.id,
        expectedVersion: saved.version,
      })
      const review = await repo.recordReview(reviewer, {
        requestId: randomUUID(),
        previewId: preview.id,
        contentSha256: preview.contentSha256,
        decision: 'approved',
        summary: 'Título revisado.',
        criteria: observations(first.publication),
      })
      const second = await repo.publish(author, {
        requestId: randomUUID(),
        draftId: saved.id,
        expectedVersion: saved.version,
        expectedCurrentRevisionId: first.revision.id,
        previewId: preview.id,
        contentSha256: preview.contentSha256,
        reviewId: review.id,
      })
      expect(second.number).toBe(2)
      const after = await learner.read(actor, first.revision.id, null)
      const list = await learner.list(actor, lib.id)
      return {
        pinnedUnchanged:
          JSON.stringify(after.content) === JSON.stringify(before.content) && !after.current,
        listShowsNew: list.length === 1 && list[0]?.revisionId === second.id,
      }
    },
  }

  test('aceite P1-10: os cinco cenários do plano', async () => {
    await assertP110(sut)
  }, 120_000)

  // ── Riscos extras ────────────────────────────────────────────────────────────────────────

  test('material sem licença é recusado e nada é gravado', async () => {
    const sha256 = sha256Hex(randomUUID())
    const error = await rejectionOf(
      repo.reserveMaterial(author, {
        requestId: randomUUID(),
        sha256,
        mime: 'image/png',
        bytes: 10,
        audience: 'learner',
        title: 'Sem licença',
        licenseRef: null,
        licenseNote: 'Achei na internet.',
      }),
    )
    expect(error?.code).toBe('ASSET_LICENSE_REQUIRED')
    expect((await repo.listMaterials()).some((m) => m.sha256 === sha256)).toBe(false)
  }, 30_000)

  test('material citado sem confirmação deixa a prévia com MATERIAL_UNVERIFIED', async () => {
    const lib = await library()
    const publication = await content()
    const sha256 = sha256Hex(randomUUID())
    const pending = await repo.reserveMaterial(author, {
      requestId: randomUUID(),
      sha256,
      mime: 'application/pdf',
      bytes: 10,
      audience: 'guardian',
      title: 'Guia sem conferência',
      licenseRef: 'CC-BY-4.0',
      licenseNote: 'Equipe.',
    })
    const draft = await draftWith(
      lib,
      ActivityDraftContentSchema.parse({
        ...publication,
        homeGuide: { kind: 'home_guide', materialId: pending.id, sha256 },
      }),
    )
    const preview = await repo.preview(author, {
      requestId: randomUUID(),
      draftId: draft.id,
      expectedVersion: draft.version,
    })
    expect(preview.ready).toBe(false)
    expect(preview.issues.map((i) => i.code)).toEqual(['MATERIAL_UNVERIFIED'])
  }, 60_000)

  test('quem escreveu não aprova (SELF_REVIEW), e a prévia vence quando o rascunho muda', async () => {
    const lib = await library()
    const publication = await content()
    const draft = await draftWith(lib, ActivityDraftContentSchema.parse(publication))
    const preview = await repo.preview(author, {
      requestId: randomUUID(),
      draftId: draft.id,
      expectedVersion: draft.version,
    })
    const review = {
      previewId: preview.id,
      contentSha256: preview.contentSha256,
      decision: 'approved' as const,
      summary: 'Aprovação.',
      criteria: observations(publication),
    }
    expect(
      (await rejectionOf(repo.recordReview(author, { requestId: randomUUID(), ...review })))?.code,
    ).toBe('SELF_REVIEW')
    await repo.saveDraft(author, {
      requestId: randomUUID(),
      draftId: draft.id,
      expectedVersion: draft.version,
      content: ActivityDraftContentSchema.parse({
        ...publication,
        title: 'Outro título da atividade',
      }),
    })
    expect(
      (await rejectionOf(repo.recordReview(reviewer, { requestId: randomUUID(), ...review })))
        ?.code,
    ).toBe('PREVIEW_STALE')
  }, 60_000)

  test('publicar sem aprovação editorial ou com a prévia vencida é recusado', async () => {
    const lib = await library()
    const { draft, preview, review } = await approvedPreview(lib)
    const base = {
      draftId: draft.id,
      expectedVersion: draft.version,
      expectedCurrentRevisionId: null,
      previewId: preview.id,
      contentSha256: preview.contentSha256,
    }
    expect(
      (
        await rejectionOf(
          repo.publish(author, { requestId: randomUUID(), ...base, reviewId: randomUUID() }),
        )
      )?.code,
    ).toBe('EDITORIAL_APPROVAL_MISSING')
    // Editar a biblioteca vence a prévia (a política curricular pode ter mudado).
    await repo.updateLibrary(author, {
      requestId: randomUUID(),
      libraryId: lib.id,
      expectedVersion: lib.version,
      title: lib.title,
      description: 'Descrição nova.',
      curriculumFramework: lib.curriculumFramework,
    })
    expect(
      (
        await rejectionOf(
          repo.publish(author, { requestId: randomUUID(), ...base, reviewId: review.id }),
        )
      )?.code,
    ).toBe('PREVIEW_STALE')
  }, 60_000)

  test('replay do requestId: mesmo comando devolve o mesmo resultado; outro comando conflita', async () => {
    const command = {
      requestId: randomUUID(),
      slug: `p110-replay-${randomUUID().slice(0, 6)}`,
      title: 'Biblioteca de replay',
      description: 'Replay.',
      curriculumFramework: null,
    }
    const first = await repo.createLibrary(author, command)
    expect(await repo.createLibrary(author, command)).toEqual(first)
    expect(
      (await rejectionOf(repo.createLibrary(author, { ...command, title: 'Outro título' })))?.code,
    ).toBe('ACTIVITY_LIBRARY_CONFLICT')
    expect((await rejectionOf(repo.createLibrary(reviewer, command)))?.code).toBe(
      'ACTIVITY_LIBRARY_CONFLICT',
    )
  }, 30_000)

  test('biblioteca livre só publica com atividade vigente; só então a venda recebe o id', async () => {
    // Biblioteca de qualquer assunto, sem referência curricular obrigatória.
    const lib = await library(null)
    const publish = (version: number) =>
      repo.changeLibraryState(author, {
        requestId: randomUUID(),
        libraryId: lib.id,
        expectedVersion: version,
        action: 'publish',
      })
    expect((await rejectionOf(publish(lib.version)))?.code).toBe('LIBRARY_NOT_PUBLISHABLE')
    expect(await repo.publishedLibraryId(lib.slug)).toBeNull()
    const { revision } = await publishApproved(lib)
    // Publicada a atividade, a biblioteca ainda em rascunho não vai para a venda.
    expect(await repo.publishedLibraryId(lib.slug)).toBeNull()
    const published = await publish(lib.version)
    expect(published.state).toBe('published')
    expect(published.publishedActivityCount).toBe(1)
    expect(await repo.publishedLibraryId(lib.slug)).toBe(lib.id)
    // Retirada por segurança: a leitura fixada para (410) e a venda deixa de receber o id.
    const actor = await grantLibrary(lib.id)
    await repo.withdraw(author, {
      requestId: randomUUID(),
      revisionId: revision.id,
      expectedCurrentRevisionId: revision.id,
      reason: 'safety',
      impact: 'Material com instrução insegura para a criança.',
      replacementRevisionId: null,
    })
    expect((await rejectionOf(learner.read(actor, revision.id, null)))?.code).toBe(
      'ACTIVITY_REVISION_WITHDRAWN',
    )
    expect(await repo.publishedLibraryId(lib.slug)).toBeNull()
    expect(await learner.list(actor, lib.id)).toEqual([])
  }, 90_000)

  test('entrega comercial só aceita biblioteca publicada e vigente; replay preserva o recibo', async () => {
    const purchases = new FulfillPurchasedComponentsService({
      purchases: new DrizzlePurchaseFulfillmentRepository(database.connection.db),
      clock: () => new Date('2026-12-01T12:06:00.000Z'),
    })
    const fundedAt = '2026-12-01T12:05:00.000Z'
    const sale = (libraryId: string): ComponentFulfillmentCommand => {
      const component = PurchasedOfferComponentSchema.parse({
        id: randomUUID(),
        description: 'Biblioteca de atividades',
        grossCents: 2900,
        discountCents: 0,
        netCents: 2900,
        sourceOffer: {
          productId: randomUUID(),
          offerId: randomUUID(),
          offerRevision: 1,
          termsVersion: 'termos-biblioteca-v1',
          termsSha256: 'c'.repeat(64),
          acceptanceRecordRef: randomUUID(),
          acceptedAt: '2026-12-01T12:01:00.000Z',
        },
        delivery: {
          kind: 'resource_access',
          resources: [{ kind: 'activity_library', libraryId, catalogAudience: 'family' }],
          actions: ['start', 'continue', 'edit', 'execute', 'read', 'export'],
          profileCapacity: 2,
        },
        acquisition: { kind: 'new_license', startsOn: 'financing_confirmed' },
        duration: { kind: 'calendar_months', months: 12 },
        occurrencePriceAllocations: [],
        billingAgreementRef: null,
        autoRenew: false,
        guaranteeDays: 7,
        refundPolicyVersion: 'refund-v1',
        profileAllocationPolicyVersion: 'allocation-v1',
        fulfillmentPolicyVersion: 'fulfillment-v1',
      })
      return {
        operationId: randomUUID(),
        orderId: randomUUID(),
        componentId: component.id,
        generation: 1,
        snapshotSha256: 'd'.repeat(64),
        component,
        parentComponent: null,
        beneficiary: { kind: 'family', familyId: randomUUID() },
        fundedAt,
        period: { startsAt: fundedAt, endsAt: '2027-12-01T12:05:00.000Z' },
      }
    }
    const grantsOf = (command: ComponentFulfillmentCommand) =>
      database.connection.db
        .select()
        .from(accessGrants)
        .where(
          and(
            eq(accessGrants.sourceKind, 'purchase'),
            eq(accessGrants.sourceId, purchaseSourceId(command.orderId, command.componentId)),
          ),
        )
    // Um UUID qualquer (sem biblioteca) e uma biblioteca ainda em rascunho não viram acesso.
    const lib = await library(null)
    for (const libraryId of [randomUUID(), lib.id]) {
      const command = sale(libraryId)
      expect((await rejectionOf(purchases.fulfill(command)))?.code).toBe('ENTITLEMENT_CONFLICT')
      expect(await grantsOf(command)).toEqual([])
    }
    await publishApproved(lib)
    const published = await repo.changeLibraryState(author, {
      requestId: randomUUID(),
      libraryId: lib.id,
      expectedVersion: lib.version,
      action: 'publish',
    })
    const command = sale(lib.id.toUpperCase())
    const receipt = await purchases.fulfill(command)
    expect(receipt.status).toBe('completed')
    const delivered = await grantsOf(command)
    // O pedido chega em maiúsculas; o ledger guarda o UUID canônico.
    expect(delivered.map((row) => row.resource)).toEqual([
      { kind: 'activity_library', libraryId: lib.id.toLowerCase(), catalogAudience: 'family' },
    ])
    // Arquivada depois: o replay devolve o mesmo recibo; uma venda nova é recusada.
    await repo.changeLibraryState(author, {
      requestId: randomUUID(),
      libraryId: lib.id,
      expectedVersion: published.version,
      action: 'archive',
    })
    expect(await purchases.fulfill(command)).toEqual(receipt)
    const late = sale(lib.id)
    expect((await rejectionOf(purchases.fulfill(late)))?.code).toBe('ENTITLEMENT_CONFLICT')
    expect(await grantsOf(late)).toEqual([])
  }, 90_000)

  test('retirada sem segurança mantém a leitura fixada e tira a revisão da lista', async () => {
    const lib = await library()
    const { revision } = await publishApproved(lib)
    const actor = await grantLibrary(lib.id)
    const withdrawn = await repo.withdraw(author, {
      requestId: randomUUID(),
      revisionId: revision.id,
      expectedCurrentRevisionId: revision.id,
      reason: 'retired',
      impact: 'Atividade substituída por outra da mesma biblioteca.',
      replacementRevisionId: null,
    })
    expect(withdrawn.withdrawal?.blocksExecution).toBe(false)
    const read = await learner.read(actor, revision.id, null)
    expect(read.withdrawn).toBe(true)
    expect(await learner.list(actor, lib.id)).toEqual([])
    // O banco recusa marcar bloqueio em retirada que não é de segurança.
    const sqlError = await rejectionOf(
      database.connection.db.execute(
        sql`update members.activity_revision_withdrawals set blocks_execution = true where revision_id = ${revision.id}`,
      ),
    )
    expect(sqlError).not.toBeNull()
  }, 60_000)
})
