import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  ActivityPlayerViewSchema,
  LearnerLibraryPageSchema,
} from '@sistemazero/core/activity-attempts'
import { ActivityPublicationContentSchema } from '@sistemazero/core/activity-library'
import { sha256Hex } from '@sistemazero/core/security'
import { evaluateStudioSectionObjectives } from '@sistemazero/studio/server-project-checks'
import {
  type ActivityPlayerHarness,
  openActivityPlayerHarness,
} from '../support/activity-player-harness'
import { accessRightsDatabaseUrl } from './access-rights-database'

const project = (code: string, name = 'Projeto') => ({
  formatVersion: 2,
  name,
  files: { 'index.html': '', 'style.css': '', 'script.js': code },
})

/** Real PostgreSQL, editorial publication, authorization, HTTP and semantic evaluator.
 * Auth and material byte transport are controlled by the standard player harness. */
describe.skipIf(!accessRightsDatabaseUrl)(
  'library semantic objectives in the pinned revision',
  () => {
    let h: ActivityPlayerHarness,
      evaluations = 0
    beforeAll(async () => {
      h = await openActivityPlayerHarness({
        evaluator: {
          async evaluateObjectives(input) {
            evaluations++
            const result = evaluateStudioSectionObjectives(
              input.checks,
              input.project,
              input.initialProject,
              undefined,
              input.referenceProjects,
            )
            return {
              results: result.results.map((item) => ({ id: item.checkId, passed: item.passed })),
              passed: result.passed,
            }
          },
        },
      })
    }, 120_000)
    afterAll(async () => {
      await h?.close()
    }, 30_000)

    async function fixture(code: string) {
      const content = await h.authoring.content(),
        loopCriterionId = randomUUID()
      const first = content.criteria[0]
      if (!first) throw new Error('Missing criterion')
      const variants = []
      for (const variant of content.variants) {
        const initial = await h.authoring.material('learner', project(''))
        const solution = await h.authoring.material(
          'reviewer',
          project(
            'let temRegador = false;\nfor (let i = 0; i < 1; i++) {}',
            'PRIVATE_LIBRARY_SOLUTION',
          ),
        )
        if (!variant.baseline || !variant.solution) throw new Error('Missing project references')
        const baseline = { ...variant.baseline, ...initial },
          model = { ...variant.solution, ...solution }
        variants.push({
          ...variant,
          baseline,
          solution: model,
          studioObjectives: [
            {
              id: 'memory',
              label: 'Guarde uma memória',
              rule: { type: 'declaresVariable', name: 'temRegador' },
            },
            { id: 'loop', label: 'Use uma repetição', rule: { type: 'usesLoop' } },
          ],
          steps: variant.steps.map((step) => ({
            ...step,
            criterionIds: [first.id, loopCriterionId],
            workspace:
              step.workspace.kind === 'project'
                ? { ...step.workspace, start: { kind: 'material', project: baseline } }
                : step.workspace,
          })),
        })
      }
      const body = ActivityPublicationContentSchema.parse({
        ...content,
        objectives: content.objectives.map((objective) => ({
          ...objective,
          criterionIds: [first.id, loopCriterionId],
        })),
        criteria: [
          { ...first, ruleRef: 'studio-objective:memory' },
          {
            ...first,
            id: loopCriterionId,
            statement: 'O projeto acrescenta uma repetição.',
            ruleRef: 'studio-objective:loop',
          },
        ],
        variants,
      })
      const published = await h.authoring.publishedLibrary(body),
        kid = h.child()
      await h.grantLibrary(published.library.id, kid.profileId)
      const headers = h.studentHeaders(kid)
      const list = await h.call(headers, 'GET', '/members/activity-libraries')
      const license = LearnerLibraryPageSchema.parse(list.body).items.find(
        (item) => item.libraryId === published.library.id,
      )
      const variant = body.variants.find((item) => item.audience === 'home'),
        step = variant?.steps[0]
      if (!license || !variant || !step || !variant.solution) throw new Error('Missing publication')
      const start = await h.call(headers, 'POST', '/members/activity-attempts', {
        operationId: randomUUID(),
        revisionId: published.activity.revision.id,
        variantId: variant.id,
        origin: { kind: 'family_library', libraryLicenseId: license.libraryLicenseId },
      })
      expect(start.status).toBe(200)
      const attempt = ActivityPlayerViewSchema.parse(start.body).attempt
      const candidate = project(code),
        text = JSON.stringify(candidate)
      const saved = await h.call(
        headers,
        'POST',
        `/members/activity-attempts/${attempt.id}/projects/${step.id}`,
        {
          operationId: randomUUID(),
          expectedRevision: 0,
          sha256: sha256Hex(text),
          bytes: Buffer.byteLength(text),
        },
      )
      expect(saved.status).toBe(200)
      return {
        solutionSha: variant.solution.sha256,
        verify: () =>
          h.call(headers, 'POST', `/members/activity-attempts/${attempt.id}/verifications`, {
            operationId: randomUUID(),
            stepId: step.id,
            revision: 1,
            project: candidate,
          }),
      }
    }

    test('coherent renamed memory and an equivalent loop pass in one evaluation without leaking the model', async () => {
      const f = await fixture('let minhaAgua = false;\nwhile (false) {}'),
        before = evaluations
      const response = await f.verify()
      expect(response.status).toBe(200)
      expect(evaluations - before).toBe(1)
      const view = ActivityPlayerViewSchema.parse(response.body)
      expect(view.checks).toHaveLength(2)
      expect(view.checks.every((item) => item.result === 'passed')).toBe(true)
      expect(JSON.stringify(response.body)).not.toContain('PRIVATE_LIBRARY_SOLUTION')
    })

    test('a missing loop fails only its own criterion in the shared batch', async () => {
      const f = await fixture('let minhaAgua = false;'),
        before = evaluations
      const response = await f.verify(),
        view = ActivityPlayerViewSchema.parse(response.body)
      expect(response.status).toBe(200)
      expect(evaluations - before).toBe(1)
      expect(view.checks.map((item) => item.result).sort()).toEqual(['not_yet', 'passed'])
    })

    test('corrupt private material never becomes a learner mistake or nominal fallback', async () => {
      const f = await fixture('let minhaAgua = false;\nwhile (false) {}'),
        before = evaluations
      const bytes = h.authoring.materialObjects.get(f.solutionSha)
      if (!bytes) throw new Error('Missing controlled object')
      h.authoring.materialObjects.set(f.solutionSha, new TextEncoder().encode('{}'))
      try {
        const response = await f.verify(),
          view = ActivityPlayerViewSchema.parse(response.body)
        expect(response.status).toBe(200)
        expect(evaluations).toBe(before)
        expect(view.checks.every((item) => item.result === 'technical_unavailable')).toBe(true)
      } finally {
        h.authoring.materialObjects.set(f.solutionSha, bytes)
      }
    })
  },
)
