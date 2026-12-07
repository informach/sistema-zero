import { expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import {
  judgePythonProjectExecution,
  preparePythonProjectExecution,
} from '@sistemazero/core/learning/python-project-execution'
import {
  StudioPythonMissionProbeSchema,
  verifyStudioPythonMissionObservation,
} from '@sistemazero/core/studio/python-mission-observation'
import { z } from 'zod'

const script = fileURLToPath(
  new URL('../../../scripts/tests/python_module_registry_test.py', import.meta.url),
)
test('actual module instances reach the canonical judge; wrong arithmetic never passes', async () => {
  expect(process.env.GITHUB_ACTIONS).toBe('true')
  const run = spawnSync('python3', ['-I', '-B', script, '--observations'], {
    encoding: 'utf8',
    timeout: 10_000,
    maxBuffer: 128_000,
  })
  expect(run.status).toBe(0)
  expect(run.stderr).toBe('')
  const fixtures = z
    .array(
      z.strictObject({
        probe: StudioPythonMissionProbeSchema,
        report: z.unknown(),
        expectedPassed: z.boolean(),
      }),
    )
    .length(2)
    .parse(JSON.parse(run.stdout))
  const plan = await preparePythonProjectExecution(
    {
      projectId: 'module-instance-qa',
      revision: 'a'.repeat(64),
      runtimeManifestSha256: 'b'.repeat(64),
      runId: crypto.randomUUID(),
    },
    [
      {
        id: 'calculo',
        rule: {
          type: 'functionReturns',
          name: 'somar',
          cases: [
            { args: [2, 3], expected: 5 },
            { args: [-1, 1], expected: 0 },
          ],
        },
      },
    ],
  )
  for (const fixture of fixtures) {
    const report = verifyStudioPythonMissionObservation(fixture.report, fixture.probe)
    if (report.type !== 'projectFunctionReturns') throw new Error('Wrong fixture report')
    // Explicit host conversion after provenance verification. This controlled test
    // does not connect legacy file selectors to the new semantic evaluator.
    const result = judgePythonProjectExecution(plan, {
      version: 1,
      identity: plan.identity,
      observations: [
        { id: report.id, type: 'functionReturns', cases: report.cases, missing: report.missing },
      ],
    })
    expect(result[0]?.passed).toBe(fixture.expectedPassed)
  }
}, 15_000)
