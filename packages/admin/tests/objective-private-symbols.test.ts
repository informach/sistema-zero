import { expect, test } from 'bun:test'
import type { SectionJavaScriptProjectCheck } from '@sistemazero/core/learning'
import { generateJS } from '../../studio/src/generators/js'
import { SZIRV2Schema } from '../../studio/src/ir/schema'
import { runExecutionTest, testSectionObjectives } from '../src/lib/objectives-test'
import {
  objectiveProject,
  objectiveSectionId,
  objectiveWorkspace,
} from './fixtures/section-objective-examples'

function memory(name: string, id = 'memory') {
  const ir = SZIRV2Schema.parse({
    version: 2,
    html: [],
    css: [],
    extensions: [],
    behavior: {
      molds: [],
      start: [{ type: 'var', __id: id, name, value: { type: 'bool', value: false } }],
      events: [],
      loops: [],
    },
  })
  return objectiveProject({
    ir,
    files: {
      'index.html': '',
      'style.css': '',
      'script.js': generateJS({ behavior: ir.behavior }),
    },
  })
}
const check: SectionJavaScriptProjectCheck = {
  id: 'memory',
  label: 'Guarde a lembrança',
  rule: { type: 'declaresVariable', name: 'temChave' },
}

test('authoring uses the exact section entry and solution aliases for structural concepts', () => {
  const entry = memory('temChave')
  const solution = memory('possoAbrir')
  const workspace = objectiveWorkspace(objectiveProject(), solution, entry)
  const before = JSON.stringify(workspace)
  const report = testSectionObjectives([check], workspace, {}, objectiveSectionId)
  expect(report.rows[0]).toMatchObject({ initial: false, checkpoint: true, solution: true })
  expect(report.problems).toEqual([])
  expect(JSON.stringify(workspace)).toBe(before)
})

test('an incoherent private binding is inconclusive without breaking the authoring report', () => {
  const stale = memory('temChave')
  stale.files['script.js'] = ''
  const report = testSectionObjectives(
    [check],
    objectiveWorkspace(objectiveProject(), stale),
    {},
    objectiveSectionId,
  )
  expect(report.rows[0]?.solution).toBe('inconclusive')
  expect(report.notes.join(' ')).toContain('inconclusiv')
  expect(report.problems.join(' ')).not.toContain('não cumpre')
})

test('execution authoring sends only the explicitly selected private references', async () => {
  const entry = memory('temChave')
  const solution = memory('possoAbrir')
  let sent: Record<string, unknown> | undefined
  const transport: typeof fetch = Object.assign(
    async (_input: string | URL | Request, init?: RequestInit) => {
      sent = JSON.parse(String(init?.body))
      return Response.json({ results: [{ id: 'memory', passed: true }] })
    },
    { preconnect: fetch.preconnect },
  )
  const outcome = await runExecutionTest(
    solution,
    [
      {
        ...check,
        rule: {
          type: 'behavior',
          steps: [],
          expect: { target: { kind: 'value', path: 'temChave' }, compare: 'equals', value: false },
        },
      },
    ],
    transport,
    objectiveProject(),
    undefined,
    [entry, solution],
  )
  expect(outcome.results[0]?.passed).toBe(true)
  expect(sent?.referenceProjects).toEqual([entry, solution])
})

test('a pending execution cannot hide the ordinary structural result of the initial project', () => {
  const execution: SectionJavaScriptProjectCheck = {
    ...check,
    id: 'run',
    rule: {
      type: 'behavior',
      steps: [],
      expect: { target: { kind: 'value', path: 'temChave' }, compare: 'equals', value: false },
    },
  }
  const report = testSectionObjectives(
    [check, execution],
    objectiveWorkspace(objectiveProject(), memory('temChave')),
    {},
    objectiveSectionId,
  )
  expect(report.rows[0]).toMatchObject({ initial: false, solution: true })
  expect(report.rows[1]).toMatchObject({ initial: 'pending', solution: 'pending' })
})
