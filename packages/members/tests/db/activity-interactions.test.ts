import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  type ActivityPlayerView,
  ActivityPlayerViewSchema,
  LearnerLibraryPageSchema,
  type RecordActivityInteractionCommand,
} from '@sistemazero/core/activity-attempts'
import {
  ActivityDraftContentSchema,
  ActivityPublicationContentSchema,
} from '@sistemazero/core/activity-library'
import { eq } from 'drizzle-orm'
import { interactiveFixture } from '../../../core/tests/support/activity-interactive-fixture'
import {
  attemptProjectRevisions,
  participationEvidence,
  xpEvents,
} from '../../src/infrastructure/persistence/drizzle/schema'
import {
  type ActivityPlayerHarness,
  type Child,
  openActivityPlayerHarness,
} from '../support/activity-player-harness'
import { accessRightsDatabaseUrl } from './access-rights-database'

const correct = { kind: 'ordering' as const, order: ['planejar', 'criar', 'testar'] }
const incorrect = { kind: 'ordering' as const, order: ['testar', 'planejar', 'criar'] }

/** PostgreSQL real, migrations oficiais e HTTP do player; Auth controlado pelo harness. */
describe.skipIf(!accessRightsDatabaseUrl)(
  'Biblioteca interativa: respostas persistidas e conclusão',
  () => {
    let h: ActivityPlayerHarness
    beforeAll(async () => {
      h = await openActivityPlayerHarness()
    }, 120_000)
    afterAll(async () => {
      await h?.close()
    }, 30_000)

    async function startNew(publication = interactiveFixture()) {
      const library = await h.authoring.library(null)
      const approved = await h.authoring.approvedPreview(library, publication)
      const revision = await h.libraryRepo.publish(h.author, {
        requestId: randomUUID(),
        draftId: approved.draft.id,
        expectedVersion: approved.draft.version,
        expectedCurrentRevisionId: null,
        previewId: approved.preview.id,
        contentSha256: approved.preview.contentSha256,
        reviewId: approved.review.id,
      })
      await h.libraryRepo.changeLibraryState(h.author, {
        requestId: randomUUID(),
        libraryId: library.id,
        expectedVersion: library.version,
        action: 'publish',
      })
      const kid = h.child()
      await h.grantLibrary(library.id, kid.profileId)
      const listed = await h.call(h.studentHeaders(kid), 'GET', '/members/activity-libraries')
      const card = LearnerLibraryPageSchema.parse(listed.body).items.find(
        (item) => item.libraryId === library.id,
      )
      if (!card) throw new Error('A biblioteca da prova não apareceu.')
      const variant = publication.variants[0]
      if (!variant) throw new Error('Variante ausente.')
      const started = await h.call(h.studentHeaders(kid), 'POST', '/members/activity-attempts', {
        operationId: randomUUID(),
        revisionId: revision.id,
        variantId: variant.id,
        origin: { kind: 'family_library', libraryLicenseId: card.libraryLicenseId },
      })
      expect(started.status).toBe(200)
      return {
        kid,
        view: ActivityPlayerViewSchema.parse(started.body),
        library,
        publication,
        approved,
        revision,
      }
    }

    const action = (kid: Child, view: ActivityPlayerView, command: unknown) =>
      h.call(
        h.studentHeaders(kid),
        'POST',
        `/members/activity-attempts/${view.attempt.id}/interactions`,
        command,
      )
    function command(
      view: ActivityPlayerView,
      change: Partial<RecordActivityInteractionCommand> = {},
    ): RecordActivityInteractionCommand {
      const step = view.content.steps[0]
      if (!step) throw new Error('Etapa ausente.')
      return {
        operationId: randomUUID(),
        expectedVersion: view.attempt.version,
        stepId: step.id,
        action: 'submit',
        state: correct,
        withSupport: false,
        ...change,
      }
    }
    const get = async (kid: Child, view: ActivityPlayerView) => {
      const response = await h.call(
        h.studentHeaders(kid),
        'GET',
        `/members/activity-attempts/${view.attempt.id}`,
      )
      expect(response.status).toBe(200)
      return ActivityPlayerViewSchema.parse(response.body)
    }
    const complete = (kid: Child, view: ActivityPlayerView, operationId = randomUUID()) =>
      h.call(
        h.studentHeaders(kid),
        'POST',
        `/members/activity-attempts/${view.attempt.id}/complete`,
        { operationId, expectedVersion: view.attempt.version },
      )
    const rows = (view: ActivityPlayerView) =>
      h.db
        .select()
        .from(participationEvidence)
        .where(eq(participationEvidence.attemptId, view.attempt.id))
        .orderBy(participationEvidence.sequence)

    const modeContent = (mode: 'practice' | 'assessment') => {
      const base = interactiveFixture()
      return ActivityPublicationContentSchema.parse({
        ...base,
        variants: base.variants.map((variant) => ({ ...variant, interactionPolicy: { mode } })),
      })
    }

    test('prática aceita tentativa válida incorreta e não aceita envio vazio nem só salvamento', async () => {
      const f = await startNew(modeContent('practice'))
      const empty = await action(
        f.kid,
        f.view,
        command(f.view, { state: { kind: 'ordering', order: [] } }),
      )
      expect(empty.status).toBe(400)
      expect((await complete(f.kid, f.view)).body.error?.code).toBe('ATTEMPT_INCOMPLETE')
      const saved = await action(
        f.kid,
        f.view,
        command(f.view, { action: 'save', state: incorrect }),
      )
      const savedView = ActivityPlayerViewSchema.parse(saved.body)
      expect((await complete(f.kid, savedView)).body.error?.code).toBe('ATTEMPT_INCOMPLETE')
      const submitted = await action(f.kid, savedView, command(savedView, { state: incorrect }))
      const view = ActivityPlayerViewSchema.parse(submitted.body)
      expect(view.interactions?.[0]).toMatchObject({ result: 'not_yet', submitted: true })
      const done = await complete(f.kid, view)
      expect(done.status).toBe(200)
      expect(done.body.attempt.state).toBe('completed')
      expect(done.body.interactions[0].result).toBe('not_yet')
    })

    test('avaliação esconde dicas e resultado no servidor até encerrar; depois fica imutável', async () => {
      const f = await startNew(modeContent('assessment'))
      const initial = f.view.content.steps[0]?.workspace
      if (initial?.kind !== 'interactive') throw new Error('Etapa inválida')
      expect(initial.interaction.hints).toEqual([])
      const submitted = await action(f.kid, f.view, command(f.view, { state: incorrect }))
      const view = ActivityPlayerViewSchema.parse(submitted.body)
      expect(view.interactions?.[0]).toMatchObject({ result: 'pending', feedback: '', summary: '' })
      expect(view.interactions?.[0]).not.toHaveProperty('review')
      const resumed = await get(f.kid, view)
      expect(resumed.interactions?.[0]?.result).toBe('pending')
      const evidence = await rows(view)
      expect(evidence[0]?.result).toBe('not_yet')
      const done = await complete(f.kid, view)
      expect(done.status).toBe(200)
      const completed = ActivityPlayerViewSchema.parse(done.body)
      expect(completed.interactions?.[0]?.result).toBe('not_yet')
      expect(completed.interactions?.[0]?.feedback.length).toBeGreaterThan(0)
      expect((await action(f.kid, completed, command(completed))).body.error?.code).toBe(
        'ATTEMPT_CLOSED',
      )
    })

    test('justificativa grava referência e rubrica, sem atribuir acerto automático', async () => {
      const base = modeContent('practice')
      const publication = ActivityPublicationContentSchema.parse({
        ...base,
        variants: base.variants.map((variant) => ({
          ...variant,
          steps: variant.steps.map((step) => ({
            ...step,
            workspace: {
              kind: 'interactive',
              interaction: {
                kind: 'justification',
                version: 1,
                prompt: 'Conte a sua estratégia.',
                hints: [],
                config: { answerLabel: 'Minha estratégia', maxLength: 4000 },
                solution: {
                  rubric: ['Explica o caminho seguido.'],
                  sampleResponse: 'Uma estratégia possível.',
                  explanation: 'Compare os caminhos e explique o seu.',
                },
              },
            },
          })),
        })),
      })
      const f = await startNew(publication)
      const answer = 'Comecei separando o problema em partes e comparei os resultados.'
      const submitted = await action(
        f.kid,
        f.view,
        command(f.view, { state: { kind: 'justification', answer } }),
      )
      expect(submitted.status).toBe(200)
      const view = ActivityPlayerViewSchema.parse(submitted.body)
      expect(view.interactions?.[0]).toMatchObject({
        result: 'recorded',
        submitted: true,
        review: { rubric: ['Explica o caminho seguido.'] },
      })
      expect((await rows(view))[0]?.result).toBe('recorded')
      expect((await complete(f.kid, view)).body.attempt.state).toBe('completed')
    })

    test('salva e retoma, confere no servidor, conclui com apoio e premia apenas uma vez', async () => {
      const f = await startNew()
      let view = f.view
      const workspace = view.content.steps[0]?.workspace
      expect(workspace?.kind).toBe('interactive')
      expect(workspace).not.toHaveProperty('interaction.solution')
      expect((await complete(f.kid, view)).body.error?.code).toBe('ATTEMPT_INCOMPLETE')
      const saved = await action(
        f.kid,
        view,
        command(view, { action: 'save', state: { kind: 'ordering', order: [] } }),
      )
      expect(saved.status).toBe(200)
      view = await get(f.kid, view)
      expect(view.interactions?.[0]).toMatchObject({
        state: { kind: 'ordering', order: [] },
        result: 'saved',
      })
      expect(view.attempt.version).toBe(2)
      const wrong = await action(f.kid, view, command(view, { state: incorrect }))
      expect(wrong.status).toBe(200)
      view = ActivityPlayerViewSchema.parse(wrong.body)
      expect(view.interactions?.[0]?.result).toBe('not_yet')
      expect((await complete(f.kid, view)).body.error?.code).toBe('ATTEMPT_INCOMPLETE')
      const checked = await action(f.kid, view, command(view, { withSupport: true }))
      expect(checked.status).toBe(200)
      view = ActivityPlayerViewSchema.parse(checked.body)
      expect(view.interactions?.[0]?.result).toBe('passed')
      expect(view.attempt.state).toBe('in_progress')
      expect(
        await h.db.select().from(xpEvents).where(eq(xpEvents.userId, f.kid.profileId)),
      ).toHaveLength(0)
      expect(
        await h.db
          .select()
          .from(attemptProjectRevisions)
          .where(eq(attemptProjectRevisions.attemptId, view.attempt.id)),
      ).toHaveLength(0)
      const finishOperation = randomUUID()
      const finished = await complete(f.kid, view, finishOperation)
      expect(finished.status).toBe(200)
      expect(finished.body.attempt).toMatchObject({
        state: 'completed',
        completionMode: 'with_support',
      })
      expect((await complete(f.kid, view, finishOperation)).status).toBe(200)
      expect(
        await h.db.select().from(xpEvents).where(eq(xpEvents.userId, f.kid.profileId)),
      ).toHaveLength(1)
      expect((await rows(view)).map((row) => [row.kind, row.result, row.source])).toEqual([
        ['interactive_response', 'saved', 'learner'],
        ['interactive_response', 'not_yet', 'system'],
        ['interactive_response', 'passed', 'system'],
      ])
    })

    test('operação repetida não duplica; segunda aba e reuso com outra resposta encontram conflito', async () => {
      const f = await startNew()
      const original = command(f.view, { action: 'save', state: { kind: 'ordering', order: [] } })
      const first = await action(f.kid, f.view, original)
      expect(first.status).toBe(200)
      expect((await action(f.kid, f.view, original)).body.attempt).toMatchObject({ version: 2 })
      expect((await action(f.kid, f.view, { ...original, state: correct })).body.error?.code).toBe(
        'ATTEMPT_OPERATION_CONFLICT',
      )
      expect((await action(f.kid, f.view, command(f.view))).body.error?.code).toBe(
        'ATTEMPT_VERSION_CONFLICT',
      )
      expect(await rows(f.view)).toHaveLength(1)
      expect((await get(f.kid, f.view)).interactions?.[0]?.state).toEqual(original.state)
    })

    test('posse, sessão, estado e campos confiáveis não vêm do navegador', async () => {
      const f = await startNew()
      const other = h.child()
      await h.grantLibrary(f.library.id, other.profileId)
      expect((await action(other, f.view, command(f.view))).status).toBe(404)
      for (const forged of [
        { ...command(f.view), result: 'passed' },
        { ...command(f.view), profileId: other.profileId },
        { ...command(f.view), state: { kind: 'ordering', order: ['desconhecido'] } },
        { ...command(f.view), state: { ...correct, solution: correct.order } },
      ])
        expect((await action(f.kid, f.view, forged)).status).toBe(400)
      const expiredHeaders = {
        ...h.studentHeaders(f.kid),
        'x-auth-session-expires-at': new Date(h.now().getTime() - 1).toISOString(),
      }
      const expired = await h.call(
        expiredHeaders,
        'POST',
        `/members/activity-attempts/${f.view.attempt.id}/interactions`,
        command(f.view),
      )
      expect(expired.status).not.toBe(200)
      expect(await rows(f.view)).toHaveLength(0)
    })

    test('uma resposta nova invalida a conferência anterior, sem apagar seu histórico', async () => {
      const f = await startNew()
      const checked = await action(f.kid, f.view, command(f.view))
      expect(checked.status).toBe(200)
      const passed = ActivityPlayerViewSchema.parse(checked.body)
      const saved = await action(
        f.kid,
        passed,
        command(passed, { action: 'save', state: incorrect }),
      )
      expect(saved.status).toBe(200)
      const current = ActivityPlayerViewSchema.parse(saved.body)
      expect(current.interactions?.[0]?.result).toBe('saved')
      expect((await complete(f.kid, current)).body.error?.code).toBe('ATTEMPT_INCOMPLETE')
      expect((await rows(current)).map((row) => row.result)).toEqual(['passed', 'saved'])
    })

    test('publicação posterior não troca o gabarito de uma tentativa iniciada', async () => {
      const f = await startNew()
      const draftContent = structuredClone(f.publication)
      const first = draftContent.variants[0]?.steps[0]
      if (
        first?.workspace.kind !== 'interactive' ||
        first.workspace.interaction.kind !== 'ordering'
      )
        throw new Error('Fixture inesperada.')
      const originalWorkspace = first.workspace
      const replacement = ActivityDraftContentSchema.parse({
        ...draftContent,
        variants: draftContent.variants.map((variant) => ({
          ...variant,
          steps: variant.steps.map((step) =>
            step.id !== first.id
              ? step
              : {
                  ...step,
                  workspace: {
                    ...originalWorkspace,
                    interaction: {
                      ...originalWorkspace.interaction,
                      solution: {
                        mode: 'exact',
                        order: ['testar', 'criar', 'planejar'],
                        explanation: 'Outra regra editorial para a prova de versão.',
                      },
                    },
                  },
                },
          ),
        })),
      })
      const draft = await h.libraryRepo.saveDraft(h.author, {
        requestId: randomUUID(),
        draftId: f.approved.draft.id,
        expectedVersion: f.approved.draft.version,
        content: replacement,
      })
      const preview = await h.libraryRepo.preview(h.author, {
        requestId: randomUUID(),
        draftId: draft.id,
        expectedVersion: draft.version,
      })
      expect(preview.issues).toHaveLength(0)
      const review = await h.libraryRepo.recordReview(h.reviewer, {
        requestId: randomUUID(),
        previewId: preview.id,
        contentSha256: preview.contentSha256,
        decision: 'approved',
        summary: 'Outra regra intencional na versão nova.',
        criteria: h.authoring.observations(f.publication),
      })
      await h.libraryRepo.publish(h.author, {
        requestId: randomUUID(),
        draftId: draft.id,
        expectedVersion: draft.version,
        expectedCurrentRevisionId: f.revision.id,
        previewId: preview.id,
        contentSha256: preview.contentSha256,
        reviewId: review.id,
      })
      const checked = await action(f.kid, f.view, command(f.view))
      expect(checked.status).toBe(200)
      expect(ActivityPlayerViewSchema.parse(checked.body).interactions?.[0]?.result).toBe('passed')
      expect(ActivityPlayerViewSchema.parse(checked.body).attempt.revisionId).toBe(f.revision.id)
    })
  },
)
