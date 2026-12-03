import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { createHash, randomUUID } from 'node:crypto'
import { deriveCompletionPolicy } from '@sistemazero/core/activity-attempts'
import { eq } from 'drizzle-orm'
import { DrizzleActivityAttemptRepository } from '../../src/infrastructure/persistence/drizzle/activity-attempts.repository'
import { xpEvents } from '../../src/infrastructure/persistence/drizzle/schema'
import { accessRightsDatabaseUrl } from '../db/access-rights-database'
import {
  type ActivityPlayerHarness,
  openActivityPlayerHarness,
  PASSING_PROJECT,
} from '../support/activity-player-harness'

/** Contrato de aceite da P1-11 (plano da fase 1, §P1-11). */
export type ProbeP111 = {
  closeAfterMediatorRevocation(): Promise<{
    state: string
    completedAt: string | null
    awardedXp: number
  }>
}

export async function assertP111(sut: ProbeP111) {
  const r = await sut.closeAfterMediatorRevocation()
  expect(r.state).toBe('closed_pending_validation')
  expect(r.completedAt).toBeNull()
  expect(r.awardedXp).toBe(0)
}

const sha = (text: string) => createHash('sha256').update(text).digest('hex')

/**
 * Conector real: rotas HTTP do player sobre PostgreSQL com as migrations oficiais, autoria real
 * da P1-10 (publicação com observação editorial) e decisão real da P1-03. Na F1 não existe
 * profissional (oficina e escola chegam com P1-15 e F2): o mediador "revogado" é a ausência de
 * quem possa confirmar, e a tentativa da variante profissional é montada pelo repositório porque
 * a família não abre essa variante. Salvar, conferir, jogar e fechar passam pelas rotas reais.
 * Dublês rotulados: Auth (identidade e guarda) e a regra do `ruleRef` (pedido F3).
 */
describe.skipIf(!accessRightsDatabaseUrl)('P1-11: player de atividades (prova)', () => {
  let h: ActivityPlayerHarness

  beforeAll(async () => {
    h = await openActivityPlayerHarness()
  }, 120_000)
  afterAll(async () => {
    await h?.close()
  }, 30_000)

  const sut: ProbeP111 = {
    async closeAfterMediatorRevocation() {
      const lib = await h.authoring.library()
      const base = await h.authoring.content('Prova P1-11')
      const observation = randomUUID()
      const body = {
        ...base,
        objectives: [
          ...base.objectives,
          {
            id: randomUUID(),
            observableResult: 'A partida mostra a regra nova.',
            criterionIds: [observation],
          },
        ],
        criteria: [
          ...base.criteria,
          {
            id: observation,
            statement: 'A partida mostra a regra nova.',
            verification: 'editorial_observation' as const,
            scope: 'creator_action' as const,
            requiresAuthorialChange: false as const,
            ruleRef: 'observacao-partida',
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
      const [build, playing] = professional?.steps ?? []
      const policy = professional
        ? deriveCompletionPolicy(approved.publication, professional.id)
        : null
      if (!professional || !build || !playing || !policy) throw new Error('fixture incompleta')
      const kid = h.child()
      await h.grantLibrary(lib.id, kid.profileId)
      const attemptId = randomUUID()
      const familyId = randomUUID()
      await h.db.transaction((tx) =>
        new DrizzleActivityAttemptRepository(h.db).insertAttempt(tx, {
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
      const headers = h.studentHeaders(kid)
      const path = `/members/activity-attempts/${attemptId}`
      const text = JSON.stringify(PASSING_PROJECT)
      await h.call(headers, 'POST', `${path}/projects/${build.id}`, {
        operationId: randomUUID(),
        expectedRevision: 0,
        sha256: sha(text),
        bytes: Buffer.byteLength(text),
      })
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
      const current = await h.call(headers, 'GET', path)
      const version = (current.body.attempt as { version: number }).version
      const closed = await h.call(headers, 'POST', `${path}/complete`, {
        operationId: randomUUID(),
        expectedVersion: version,
      })
      const attempt = closed.body.attempt as { state: string; completedAt: string | null }
      const xp = await h.db.select().from(xpEvents).where(eq(xpEvents.userId, kid.profileId))
      return {
        state: attempt.state,
        completedAt: attempt.completedAt,
        awardedXp: xp.reduce((total, row) => total + row.amount, 0),
      }
    },
  }

  test('assertP111: sem quem confirme, a atividade fecha aguardando validação, sem conclusão nem XP', async () => {
    await assertP111(sut)
  })
})
