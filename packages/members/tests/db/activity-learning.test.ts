import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  type ActivityPlayerView,
  ActivityPlayerViewSchema,
  LearnerLibraryPageSchema,
} from '@sistemazero/core/activity-attempts'
import {
  ActivityAssessmentCandidatesSchema,
  ActivityGuardianLearningReportStoredSchema,
  ActivityLearningReportSchema,
} from '@sistemazero/core/activity-learning'
import { ActivityPublicationContentSchema } from '@sistemazero/core/activity-library'
import { interactiveFixture } from '../../../core/tests/support/activity-interactive-fixture'
import {
  type ActivityPlayerHarness,
  type Child,
  openActivityPlayerHarness,
} from '../support/activity-player-harness'
import { accessRightsDatabaseUrl } from './access-rights-database'

const correct = { kind: 'ordering', order: ['planejar', 'criar', 'testar'] }
const incorrect = { kind: 'ordering', order: ['testar', 'planejar', 'criar'] }

describe.skipIf(!accessRightsDatabaseUrl)(
  'acompanhamento: evidências reais, isolamento e devolutiva adiada',
  () => {
    let h: ActivityPlayerHarness
    beforeAll(async () => {
      h = await openActivityPlayerHarness()
    }, 120_000)
    afterAll(async () => {
      await h?.close()
    }, 30_000)

    async function fixture(
      mode: 'practice' | 'assessment',
      problemFamilyKey = 'sequencia-do-projeto',
      kid = h.child(),
    ) {
      const base = interactiveFixture()
      const sourceItemId = randomUUID()
      const publication = ActivityPublicationContentSchema.parse({
        ...base,
        learning: {
          sourceNamespace: 'tests.learning',
          sourceKey: mode === 'assessment' ? 'bank:diagnostic:probe' : 'mission:probe',
          sourceKind: mode === 'assessment' ? 'assessment-bank' : 'mission',
          skillKeys: ['sequencia'],
          prerequisiteKeys: [],
          trackKeys: [],
        },
        variants: base.variants.map((v) => ({
          ...v,
          interactionPolicy: { mode },
          steps: v.steps.map((s) => ({
            ...s,
            learning: {
              skillKey: 'sequencia',
              sourceItemId,
              problemFamilyKey,
              purpose: mode === 'assessment' ? 'assessment' : 'independent-practice',
              domain: 'common',
            },
          })),
        })),
      })
      const library = await h.authoring.library(null)
      const prepared = await h.authoring.approvedPreview(library, publication)
      const revision = await h.libraryRepo.publish(h.author, {
        requestId: randomUUID(),
        draftId: prepared.draft.id,
        expectedVersion: prepared.draft.version,
        expectedCurrentRevisionId: null,
        previewId: prepared.preview.id,
        contentSha256: prepared.preview.contentSha256,
        reviewId: prepared.review.id,
      })
      await h.libraryRepo.changeLibraryState(h.author, {
        requestId: randomUUID(),
        libraryId: library.id,
        expectedVersion: library.version,
        action: 'publish',
      })
      await h.grantLibrary(library.id, kid.profileId)
      const listed = await h.call(h.studentHeaders(kid), 'GET', '/members/activity-libraries')
      const license = LearnerLibraryPageSchema.parse(listed.body).items.find(
        (item) => item.libraryId === library.id,
      )!
      const start = async () => {
        const result = await h.call(h.studentHeaders(kid), 'POST', '/members/activity-attempts', {
          operationId: randomUUID(),
          revisionId: revision.id,
          variantId: publication.variants[0]!.id,
          origin: { kind: 'family_library', libraryLicenseId: license.libraryLicenseId },
        })
        expect(result.status).toBe(200)
        return ActivityPlayerViewSchema.parse(result.body)
      }
      return { kid, library, revision, start }
    }
    async function respond(
      kid: Child,
      view: ActivityPlayerView,
      change: Record<string, unknown> = {},
    ) {
      const result = await h.call(
        h.studentHeaders(kid),
        'POST',
        `/members/activity-attempts/${view.attempt.id}/interactions`,
        {
          operationId: randomUUID(),
          expectedVersion: view.attempt.version,
          stepId: view.content.steps[0]!.id,
          action: 'submit',
          state: correct,
          withSupport: false,
          ...change,
        },
      )
      expect(result.status).toBe(200)
      return ActivityPlayerViewSchema.parse(result.body)
    }
    async function complete(kid: Child, view: ActivityPlayerView) {
      const result = await h.call(
        h.studentHeaders(kid),
        'POST',
        `/members/activity-attempts/${view.attempt.id}/complete`,
        {
          operationId: randomUUID(),
          expectedVersion: view.attempt.version,
        },
      )
      expect(result.status).toBe(200)
      return ActivityPlayerViewSchema.parse(result.body)
    }
    async function report(kid: Child) {
      const result = await h.call(h.studentHeaders(kid), 'GET', '/members/activity-learning')
      expect(result.status).toBe(200)
      return ActivityLearningReportSchema.parse(result.body)
    }
    async function guardianReport(kid: Child) {
      const result = await h.call(
        h.parentHeaders(h.parentOf(kid)),
        'GET',
        `/members/parents/children/${kid.profileId}/activity-learning`,
      )
      expect(result.status).toBe(200)
      return ActivityGuardianLearningReportStoredSchema.parse(result.body)
    }
    async function candidates(kid: Child, libraryId: string) {
      const result = await h.call(
        h.studentHeaders(kid),
        'GET',
        `/members/activity-assessments?libraryId=${libraryId}`,
      )
      expect(result.status).toBe(200)
      return ActivityAssessmentCandidatesSchema.parse(result.body)
    }

    test('o mapa avulso informa se há simulado sem expor as variantes da avaliação', async () => {
      for (const mode of ['assessment', 'practice'] as const) {
        const f = await fixture(mode)
        const url = `/members/activity-libraries/${f.library.id}/activities?withProgress=true`
        const get = (path: string) => h.call(h.studentHeaders(f.kid), 'GET', path)
        const original = await get(url)
        expect(original.status).toBe(200)
        const hinted = await get(url + '&withAssessmentHint=true')
        expect(hinted.status).toBe(200)
        expect(hinted.body).toEqual({
          ...(original.body as object),
          hasAssessments: mode === 'assessment',
        })
        expect((await candidates(f.kid, f.library.id)).items.length > 0).toBe(mode === 'assessment')
        expect(
          (await get(url.replace('withProgress=true', 'withAssessmentHint=true'))).status,
        ).toBe(400)
      }
    })

    test('abrir expõe a família; pontuação e evidência de avaliação só aparecem ao concluir', async () => {
      const f = await fixture('assessment')
      expect((await candidates(f.kid, f.library.id)).items[0]?.novelty).toBe('fresh')
      let view = await f.start()
      expect((await candidates(f.kid, f.library.id)).items[0]?.novelty).toBe('practice')
      view = await respond(f.kid, view, {
        state: incorrect,
        support: {
          access: true,
          solutionHint: false,
          openedHints: 0,
          readAloud: 2,
          activeSeconds: 47,
        },
      })
      const pending = await report(f.kid)
      expect(pending.skills[0]).toMatchObject({
        startedAttempts: 1,
        completedAttempts: 0,
        answeredItems: 0,
        assessmentItems: 0,
        correctAssessmentItems: 0,
      })
      expect(pending.assessments.items[0]).toMatchObject({
        revisionId: f.revision.id,
        revisionNumber: 1,
        submittedItems: 1,
        correctItems: null,
        recordedExplanations: null,
        withSupport: false,
        withAccessSupport: true,
        novelty: 'fresh',
      })
      // Em andamento, nem o responsável recebe o relatório por questão.
      expect((await guardianReport(f.kid)).assessments.items[0]?.report).toBeNull()
      await complete(f.kid, view)
      const finished = await report(f.kid)
      expect(finished.assessments.items[0]).toMatchObject({
        correctItems: 0,
        recordedExplanations: 0,
      })
      // A rota da criança continua no contrato estrito, sem o relatório do adulto.
      expect(JSON.stringify(finished)).not.toContain('"report"')
      const detail = (await guardianReport(f.kid)).assessments.items[0]?.report
      expect(detail).toMatchObject({
        format: 'assessment',
        total: 1,
        correct: 0,
        wrong: 1,
        blank: 0,
        canguru: null,
      })
      expect(detail?.questions[0]).toMatchObject({
        number: 1,
        outcome: 'wrong',
        correctLetter: null,
        answer: { letter: null, text: 'Testar → Planejar → Criar' },
      })
      expect(detail?.questions[0]?.errorHint).not.toBeNull()
      // O tempo e as leituras vêm do apoio da última resposta da etapa.
      expect(detail?.questions[0]).toMatchObject({ activeSeconds: 47, readAloud: 2 })
      expect(detail).toMatchObject({
        sections: [{ number: 1, from: 1, to: 1, activeSeconds: 47 }],
        readQuestions: 1,
        readAloudTotal: 2,
      })
      expect(finished.skills[0]).toMatchObject({
        completedAttempts: 1,
        assessmentItems: 1,
        correctAssessmentItems: 0,
        independentItems: 0,
        accessSupportedResponses: 1,
        mastery: 'not_inferred',
      })
    })

    test('o jogo que treina, escrito na família da questão, não faz da prova uma prova nova', async () => {
      const familia = 'simulado-construtor:mirim-2-fase-1'
      const antes = await fixture('assessment', familia)
      await antes.start()
      const comTreino = await fixture('assessment', `${familia}:treino-intermediario-07`, antes.kid)
      const [lista] = (await candidates(antes.kid, comTreino.library.id)).items
      expect(lista?.novelty).toBe('practice')
      await comTreino.start()
      expect((await report(antes.kid)).assessments.items[0]?.novelty).toBe('practice')
      const financas = 'simulado-construtor:educacao-financeira:avaliacao:peso-4'
      const semMissao = await fixture('assessment', financas, antes.kid)
      await semMissao.start()
      const comMissao = await fixture('assessment', `${financas}:missao-07`, antes.kid)
      const [missao] = (await candidates(antes.kid, comMissao.library.id)).items
      expect(missao?.novelty).toBe('practice')
      const outra = await fixture(
        'assessment',
        'simulado-construtor:mirim-2-fase-2:treino-intermediario-07',
        antes.kid,
      )
      const [nova] = (await candidates(antes.kid, outra.library.id)).items
      expect(nova?.novelty).toBe('fresh')
    })

    test('erro seguido de acerto e nova tentativa não vira primeiro acerto independente', async () => {
      const f = await fixture('practice')
      let view = await f.start()
      view = await respond(f.kid, view, { action: 'save', state: incorrect })
      view = await respond(f.kid, view, { action: 'save', state: incorrect })
      view = await respond(f.kid, view, { state: incorrect })
      await complete(f.kid, view)
      h.setNow(new Date(h.now().getTime() + 1_000))
      const second = await f.start()
      expect(second.attempt.id).not.toBe(view.attempt.id)
      await respond(f.kid, second)
      expect((await report(f.kid)).skills[0]).toMatchObject({
        startedAttempts: 2,
        completedAttempts: 1,
        submittedResponses: 2,
        answeredItems: 1,
        independentItems: 0,
        observation: 'participation',
      })
    })

    test('apoio de acesso não reduz independência; pistas abertas não multiplicam por reenvio', async () => {
      const f = await fixture('practice')
      let view = await f.start()
      view = await respond(f.kid, view, {
        support: { access: true, solutionHint: false, openedHints: 0 },
      })
      expect((await report(f.kid)).skills[0]).toMatchObject({
        independentItems: 1,
        accessSupportedResponses: 1,
        supportedResponses: 0,
      })
      view = await respond(f.kid, view, {
        withSupport: true,
        support: { access: true, solutionHint: true, openedHints: 1 },
      })
      await respond(f.kid, view, {
        withSupport: true,
        support: { access: true, solutionHint: true, openedHints: 1 },
      })
      expect((await report(f.kid)).skills[0]).toMatchObject({
        submittedResponses: 3,
        openedHints: 1,
        accessSupportedResponses: 3,
        supportedResponses: 2,
      })
    })

    test('responsável relê guarda; outra criança, conta ou sessão escolar não herda o histórico', async () => {
      const f = await fixture('practice')
      await respond(f.kid, await f.start())
      const sibling = h.child()
      expect((await report(sibling)).skills).toEqual([])
      expect(
        (
          await h.call(
            h.studentHeaders(sibling),
            'GET',
            `/members/activity-assessments?libraryId=${f.library.id}`,
          )
        ).status,
      ).toBe(403)
      const parent = h.parentOf(f.kid)
      const path = `/members/parents/children/${f.kid.profileId}/activity-learning`
      const first = await h.call(h.parentHeaders(parent), 'GET', path)
      expect(first.status).toBe(200)
      expect(ActivityLearningReportSchema.parse(first.body).skills[0]?.independentItems).toBe(1)
      h.state.guardians.get(parent.userId)?.delete(f.kid.profileId)
      expect((await h.call(h.parentHeaders(parent), 'GET', path)).status).toBe(404)
      expect((await h.call(h.studentHeaders(f.kid), 'GET', path)).status).toBe(403)
      const school = { ...h.studentHeaders(f.kid), 'x-auth-kids-context': 'school' }
      expect((await h.call(school, 'GET', '/members/activity-learning')).status).toBe(401)
      expect(
        (
          await h.call(
            h.studentHeaders(f.kid),
            'GET',
            `/members/activity-learning?profileId=${sibling.profileId}`,
          )
        ).status,
      ).toBe(400)
    })
  },
)
