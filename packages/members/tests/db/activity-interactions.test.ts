import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  type ActivityPlayerView,
  ActivityPlayerViewSchema,
  LearnerLibraryPageSchema,
  type RecordActivityInteractionCommand,
  RecordActivityInteractionCommandSchema,
} from '@sistemazero/core/activity-attempts'
import { examDrawingKey, examVoiceKey } from '@sistemazero/core/activity-interactions'
import { evaluateActivityInteraction } from '@sistemazero/core/activity-interactions/evaluate'
import { createActivityLabState } from '@sistemazero/core/activity-labs'
import { createActivityLabInteraction } from '@sistemazero/core/activity-labs/editorial'
import {
  ActivityDraftContentSchema,
  ActivityPublicationContentSchema,
} from '@sistemazero/core/activity-library'
import { eq, sql } from 'drizzle-orm'
import { interactiveFixture } from '../../../core/tests/support/activity-interactive-fixture'
import {
  questionJustification,
  questionNumeric,
} from '../../../core/tests/support/activity-question-fixtures'
import {
  ACTIVITY_INTERACTION_EVALUATOR_RELEASE,
  ACTIVITY_INTERACTION_PAYLOAD_MAX_BYTES,
  ActivityInteractionPayloadSchema,
  activityInteractionPayloadJsonbBytes,
} from '../../src/domain/activity-attempts/interactive-response'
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

    const labWithLongReview = (character: string) => {
      const base = createActivityLabInteraction({
        family: 'L01',
        mode: 'agrupar-e-contar',
        grade: 2,
        variant: 0,
      })
      const definition = {
        ...base,
        solution: {
          ...base.solution,
          rubric: Array.from({ length: 6 }, () => character.repeat(1600)),
          transferRubric: Array.from({ length: 6 }, () => character.repeat(1600)),
        },
      }
      const original = interactiveFixture()
      const publication = ActivityPublicationContentSchema.parse({
        ...original,
        variants: original.variants.map((variant) => ({
          ...variant,
          steps: variant.steps.map((step) => ({
            ...step,
            workspace: { kind: 'interactive', interaction: definition },
          })),
        })),
      })
      const state = {
        ...createActivityLabState(definition.config),
        stage: 'transfer' as const,
        prediction: character.repeat(1000),
        observation: character.repeat(1000),
        explanation: character.repeat(2000),
        answer: '4',
        transferAnswer: '5',
      }
      return { definition, publication, state }
    }

    test('recusa o envelope ampliado pela rubrica antes do SQL e desfaz versão, evidência e operação', async () => {
      const fixture = labWithLongReview('\u0001')
      const f = await startNew(fixture.publication)
      const input = command(f.view, { state: fixture.state })
      expect(RecordActivityInteractionCommandSchema.safeParse(input).success).toBe(true)
      expect(new TextEncoder().encode(JSON.stringify(input)).byteLength).toBeLessThan(32 * 1024)
      const evaluation = evaluateActivityInteraction(fixture.definition, fixture.state)
      const payload = ActivityInteractionPayloadSchema.parse({
        version: 1,
        state: fixture.state,
        feedback: evaluation.feedback,
        summary: evaluation.summary,
        submitted: true,
        review: evaluation.review,
      })
      expect(activityInteractionPayloadJsonbBytes(payload)).toBeGreaterThan(
        ACTIVITY_INTERACTION_PAYLOAD_MAX_BYTES,
      )
      const rejected = await action(f.kid, f.view, input)
      expect(rejected.status).toBe(400)
      expect(rejected.body.error?.code).toBe('VALIDATION_ERROR')
      expect(rejected.body.error?.message).toContain('Sua resposta continua nesta tela')
      const restored = await get(f.kid, f.view)
      expect(restored.attempt.version).toBe(f.view.attempt.version)
      expect(restored.attempt.state).toBe(f.view.attempt.state)
      expect(await rows(restored)).toHaveLength(0)

      // O mesmo id pode ser usado para salvar o trabalho: a tentativa rejeitada não ganhou ledger.
      const saved = await action(f.kid, restored, { ...input, action: 'save' })
      expect(saved.status).toBe(200)
      const savedView = ActivityPlayerViewSchema.parse(saved.body)
      expect(savedView.attempt.version).toBe(f.view.attempt.version + 1)
      expect(savedView.interactions?.[0]?.state).toEqual(fixture.state)
      expect(savedView.interactions?.[0]?.result).toBe('saved')
      expect(await rows(savedView)).toHaveLength(1)
    })

    test('persiste resposta e duas rubricas UTF-8 grandes sem truncar e sem liberar a avaliação antes da conclusão', async () => {
      const fixture = labWithLongReview('漢')
      const publication = ActivityPublicationContentSchema.parse({
        ...fixture.publication,
        variants: fixture.publication.variants.map((variant) => ({
          ...variant,
          interactionPolicy: { mode: 'assessment' },
        })),
      })
      const f = await startNew(publication)
      for (const invalidText of ['\u0000', '\ud800', '\udc00']) {
        const rejected = await action(
          f.kid,
          f.view,
          command(f.view, { state: { ...fixture.state, explanation: invalidText } }),
        )
        expect(rejected.status).toBe(400)
        expect(rejected.body.error?.code).toBe('VALIDATION_ERROR')
        expect(rejected.body.error?.message).toContain('Sua resposta continua nesta tela')
      }
      expect((await get(f.kid, f.view)).attempt.version).toBe(f.view.attempt.version)
      expect(await rows(f.view)).toHaveLength(0)
      const submitted = await action(
        f.kid,
        f.view,
        command(f.view, {
          state: fixture.state,
          support: { access: true, solutionHint: false, openedHints: 0 },
        }),
      )
      expect(submitted.status).toBe(200)
      const view = ActivityPlayerViewSchema.parse(submitted.body)
      expect(view.interactions?.[0]?.result).toBe('pending')
      expect(view.interactions?.[0]).not.toHaveProperty('review')
      const evidence = (await rows(view))[0]
      expect(evidence?.evaluatorRelease).toBe(ACTIVITY_INTERACTION_EVALUATOR_RELEASE)
      const payload = ActivityInteractionPayloadSchema.parse(evidence?.interactionPayload)
      expect(payload.state).toEqual(fixture.state)
      expect(payload.review).toEqual({
        rubric: fixture.definition.solution.rubric,
        transferRubric: fixture.definition.solution.transferRubric,
      })
      const sizes = await h.db.execute<{ bytes: number }>(
        sql`select octet_length(${JSON.stringify(payload)}::jsonb::text) as bytes`,
      )
      const bytes = sizes[0]?.bytes
      if (bytes === undefined) throw new Error('Tamanho ausente')
      expect(bytes).toBeGreaterThan(64 * 1024)
      expect(bytes).toBeLessThanOrEqual(ACTIVITY_INTERACTION_PAYLOAD_MAX_BYTES)
      expect(activityInteractionPayloadJsonbBytes(payload)).toBeGreaterThanOrEqual(bytes)
      const done = await complete(f.kid, view)
      expect(done.status).toBe(200)
      const completed = ActivityPlayerViewSchema.parse(done.body)
      expect(completed.attempt.completionMode).toBe('independent')
      expect(completed.interactions?.[0]?.state).toEqual(fixture.state)
      expect(completed.interactions?.[0]?.review).toEqual(payload.review)
    })

    test('o cálculo do envelope cobre espaços JSONB, UTF-8, escapes e expansão dos números', async () => {
      const fixture = labWithLongReview('a')
      const payload = ActivityInteractionPayloadSchema.parse({
        version: 1,
        state: {
          ...fixture.state,
          toolState: {
            numbers: [5e-324, -5e-324, 1e-7, 1.25e-7, 1e21, -1.7976931348623157e308, 0, 1.25],
            empty: {},
            nested: [{ text: 'Ação 漢 🎲\n\t\u0001"\\' }, false, null],
          },
        },
        feedback: '',
        summary: '',
      })
      const sizes = await h.db.execute<{ bytes: number }>(
        sql`select octet_length(${JSON.stringify(payload)}::jsonb::text) as bytes`,
      )
      const bytes = sizes[0]?.bytes
      if (bytes === undefined) throw new Error('Tamanho ausente')
      expect(activityInteractionPayloadJsonbBytes(payload)).toBeGreaterThanOrEqual(bytes)
      expect(activityInteractionPayloadJsonbBytes(payload) - bytes).toBeLessThan(10)
      expect(new TextEncoder().encode(JSON.stringify(payload)).byteLength).toBeLessThan(bytes)
    })

    test('apoio de acesso é distinto de pista; salvar e reenviar preservam o apoio da mesma etapa', async () => {
      const f = await startNew(modeContent('practice'))
      const access = await action(
        f.kid,
        f.view,
        command(f.view, {
          action: 'save',
          support: { access: true, solutionHint: false, openedHints: 0 },
        }),
      )
      expect(access.status).toBe(200)
      const accessView = ActivityPlayerViewSchema.parse(access.body)
      expect(accessView.interactions?.[0]).toMatchObject({
        withSupport: false,
        support: { access: true, solutionHint: false, openedHints: 0 },
      })
      const hinted = await action(
        f.kid,
        accessView,
        command(accessView, {
          support: { access: false, solutionHint: false, openedHints: 1 },
        }),
      )
      expect(hinted.status).toBe(200)
      const hintView = ActivityPlayerViewSchema.parse(hinted.body)
      expect(hintView.interactions?.[0]).toMatchObject({
        withSupport: true,
        support: { access: true, solutionHint: false, openedHints: 1 },
      })
      const reSent = await action(
        f.kid,
        hintView,
        command(hintView, {
          support: { access: false, solutionHint: false, openedHints: 0 },
        }),
      )
      expect(reSent.status).toBe(200)
      const restored = await get(f.kid, ActivityPlayerViewSchema.parse(reSent.body))
      expect(restored.interactions?.[0]).toMatchObject({
        withSupport: true,
        support: { access: true, solutionHint: false, openedHints: 1 },
      })
      const evidence = await rows(restored)
      expect(evidence).toHaveLength(3)
      expect(evidence[0]?.withSupport).toBe(false)
      expect(evidence[1]?.withSupport).toBe(true)
      expect(evidence[2]?.withSupport).toBe(true)
      expect(
        (
          await action(
            f.kid,
            restored,
            command(restored, {
              support: { access: false, solutionHint: false, openedHints: 4 },
            }),
          )
        ).status,
      ).toBe(400)
    })

    test('só a entrega da avaliação pode registrar uma numérica em branco', async () => {
      const blank = { kind: 'numeric', answer: '', blank: true } as const
      for (const mode of ['practice', 'assessment'] as const) {
        const base = modeContent(mode)
        const publication = ActivityPublicationContentSchema.parse({
          ...base,
          variants: base.variants.map((variant) => ({
            ...variant,
            steps: variant.steps.map((step) => ({
              ...step,
              workspace: { kind: 'interactive', interaction: questionNumeric },
            })),
          })),
        })
        const { kid, view } = await startNew(publication)
        const send = (change: Partial<RecordActivityInteractionCommand>) =>
          action(kid, view, command(view, change))
        expect((await send({ state: { ...blank, answer: '0,5' } })).status).toBe(400)
        expect((await send({ state: blank, action: 'save' })).status).toBe(400)
        expect(await rows(view)).toHaveLength(0)
        const response = await send({ state: blank })
        if (mode === 'practice') {
          expect(response.status).toBe(400)
          expect((await complete(kid, view)).body.error?.code).toBe('ATTEMPT_INCOMPLETE')
        } else {
          expect(response.status).toBe(200)
          const submitted = ActivityPlayerViewSchema.parse(response.body)
          expect(submitted).not.toHaveProperty('assessmentReview')
          expect(submitted.interactions?.[0]?.result).toBe('pending')
          const done = ActivityPlayerViewSchema.parse((await complete(kid, submitted)).body)
          expect(done.assessmentReview?.[0]?.answerText).toBe('0,5 m')
          expect(done.interactions?.[0]?.result).toBe('not_yet')
        }
      }
    })

    test('a resposta explicada leva o desenho e a fala só da própria tentativa, e só na prova', async () => {
      for (const mode of ['practice', 'assessment'] as const) {
        const base = modeContent(mode)
        const publication = ActivityPublicationContentSchema.parse({
          ...base,
          variants: base.variants.map((variant) => ({
            ...variant,
            steps: variant.steps.map((step) => ({
              ...step,
              workspace: {
                kind: 'interactive',
                interaction: { ...questionJustification, hints: [] },
              },
            })),
          })),
        })
        const { kid, view } = await startNew(publication)
        const stepId = view.content.steps[0]?.id ?? ''
        const owner = { profileId: kid.profileId, attemptId: view.attempt.id, stepId }
        const drawing = { key: examDrawingKey(owner), width: 640, height: 400, bytes: 9_000 }
        const voice = { key: examVoiceKey(owner, 'webm'), seconds: 8, bytes: 40_000 }
        const alheio = {
          ...drawing,
          key: examDrawingKey({ ...owner, attemptId: randomUUID() }),
        }
        const send = (state: unknown) =>
          action(kid, view, command(view, { action: 'save', state } as never))
        expect((await send({ kind: 'justification', answer: '', drawing: alheio })).status).toBe(
          400,
        )
        const response = await send({ kind: 'justification', answer: '', drawing, voice })
        expect(response.status).toBe(mode === 'assessment' ? 200 : 400)
      }
    })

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
      const completed = ActivityPlayerViewSchema.parse(done.body)
      expect(completed.attempt.state).toBe('completed')
      expect(completed.interactions?.[0]?.result).toBe('not_yet')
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
      expect(view).not.toHaveProperty('assessmentReview')
      const resumed = await get(f.kid, view)
      expect(resumed.interactions?.[0]?.result).toBe('pending')
      expect(resumed).not.toHaveProperty('assessmentReview')
      const evidence = await rows(view)
      expect(evidence[0]?.result).toBe('not_yet')
      const done = await complete(f.kid, view)
      expect(done.status).toBe(200)
      const completed = ActivityPlayerViewSchema.parse(done.body)
      expect(completed.interactions?.[0]?.result).toBe('not_yet')
      expect(completed.interactions?.[0]?.feedback.length).toBeGreaterThan(0)
      expect(Array.isArray(completed.assessmentReview)).toBe(true)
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
      const completed = ActivityPlayerViewSchema.parse((await complete(f.kid, view)).body)
      expect(completed.attempt.state).toBe('completed')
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
