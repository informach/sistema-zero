import { expect, test } from 'bun:test'
import {
  judgePythonProjectExecution,
  type PythonProjectExecutionObjective,
  preparePythonProjectExecution,
} from '../src/learning/python-project-execution'
import { studioPythonExecutionRevision } from '../src/studio/python-execution-content'
import {
  bindPythonMissionRequest,
  PythonProjectExecutionRequestSchema,
  pythonMissionRecipe,
  pythonMissionRequest,
  verifyPythonMissionRequest,
  verifyPythonMissionValidationReport,
} from '../src/studio/python-mission-execution'
import {
  normalizePythonMissionSelection,
  verifyPythonMissionSelection,
} from '../src/studio/python-mission-selection'

// Controlled observer facts; the immutable-image smoke separately proves the actual interpreter/renderer.
const address = (name = 'escolha_crianca') => ({
  path: [name],
  modules: [{ name: '__main__', file: 'main.py', sha256: 'c'.repeat(64) }],
})
const valueFrame = (value: unknown, instances = [1]) => ({
  observation: {
    type: 'projectValue',
    address: address(),
    instances,
    observed: { found: true, value },
  },
})
const functionFrame = (value: unknown, instances = [1]) => ({
  observation: {
    type: 'projectFunctionReturns',
    id: 'goal',
    address: address(),
    instances,
    cases: [{ ok: true, value }],
  },
})
const pose = (x: number, frame: number) => ({
  x,
  y: 0,
  frame,
  generation: 1,
  paused: false,
  errors: 0,
})
const spriteFrame = (x: number, frame: number, objectId = 1) => ({
  observation: {
    type: 'projectSprite',
    address: address(),
    instances: [1],
    observed: { found: true, objectId },
  },
  pose: pose(x, frame),
})
const valueObjective: PythonProjectExecutionObjective = {
  id: 'goal',
  rule: {
    type: 'behavior',
    steps: [],
    expect: { target: { kind: 'value', path: 'nome_professor' }, compare: 'equals', value: 42 },
  },
}
const functionObjective: PythonProjectExecutionObjective = {
  id: 'goal',
  rule: {
    type: 'functionReturns',
    name: 'funcao_professor',
    module: 'modelo.py',
    cases: [
      { args: [2], expected: 4 },
      { args: [3], expected: 6 },
    ],
  },
}
const spriteObjective: PythonProjectExecutionObjective = {
  id: 'goal',
  rule: {
    type: 'behavior',
    steps: [{ action: 'press', key: 'ArrowRight', holdMs: 100 }],
    observation: { type: 'idleBeforeAction', idleMs: 100 },
    expect: {
      target: { kind: 'spritePosition', path: 'heroi_professor', axis: 'x' },
      compare: 'increased',
    },
  },
}
async function fixture(objective = valueObjective) {
  const content = {
    version: 1,
    configuration: {
      runtime: { profileId: 'python-browser', releaseId: 'test-1', manifestSha256: 'a'.repeat(64) },
      extensions: [],
      python: {
        entrypoint: 'main.py',
        dependencyLock: {
          lockVersion: 1,
          target: 'browser',
          pythonVersion: '3.14.2',
          runtimeManifestSha256: 'a'.repeat(64),
          requirementsSha256: 'b'.repeat(64),
          packages: [],
        },
      },
    },
    directories: [],
    files: [{ path: 'main.py', kind: 'source', sha256: 'c'.repeat(64), byteLength: 4 }],
  }
  const snapshot = {
    ...content,
    projectId: 'selection',
    revision: await studioPythonExecutionRevision(content),
  }
  const plan = await preparePythonProjectExecution(
    {
      projectId: snapshot.projectId,
      revision: snapshot.revision,
      runtimeManifestSha256: 'a'.repeat(64),
      runId: crypto.randomUUID(),
    },
    [objective],
  )
  const recipe =
    objective.rule.type === 'functionReturns'
      ? {
          type: 'projectFunctionReturns',
          id: objective.id,
          address: address(),
          args: objective.rule.cases.map((item) => item.args),
        }
      : {
          type:
            objective.rule.expect.target.kind === 'spritePosition'
              ? 'projectSprite'
              : 'projectValue',
          address: address(),
        }
  const bindings = [{ id: objective.id, probe: recipe }]
  const request = bindPythonMissionRequest(plan, bindings)
  return { snapshot, plan, bindings, request, probe: request.probes[0]! }
}
const healthy = { status: 'passed' as const, errors: [] }

test('host binding replaces private spellings without disclosing answers or changing the canonical plan', async () => {
  for (const objective of [valueObjective, functionObjective, spriteObjective]) {
    const { plan, request, bindings, snapshot } = await fixture(objective)
    expect(request.identity).toEqual(plan.identity)
    const serialized = JSON.stringify(request)
    for (const secret of [
      'nome_professor',
      'funcao_professor',
      'heroi_professor',
      'modelo.py',
      'expected',
      'compare',
    ])
      expect(serialized).not.toContain(secret)
    expect(serialized).toContain('escolha_crianca')
    expect(await verifyPythonMissionRequest(request, snapshot)).toEqual(request)
    bindings[0]!.probe.address.path[0] = 'depois'
    expect(JSON.stringify(request)).not.toContain('depois')
    expect(Object.isFrozen(plan.objectives)).toBe(true)
  }
})

test('a complete unambiguous host map is mandatory, with no teacher-name fallback', async () => {
  const { plan, bindings } = await fixture()
  for (const raw of [
    [],
    [...bindings, ...bindings],
    [{ ...bindings[0], id: 'unknown' }],
    [{ id: 'goal', probe: { type: 'projectSprite', address: address() } }],
    [{ id: 'goal', probe: { ...bindings[0]!.probe, expected: 42 } }],
  ])
    expect(() => bindPythonMissionRequest(plan, raw)).toThrow()
  const fn = await fixture(functionObjective)
  for (const changes of [{ id: 'other' }, { args: [[999], [3]] }])
    expect(() =>
      bindPythonMissionRequest(fn.plan, [
        { id: 'goal', probe: { ...fn.bindings[0]!.probe, ...changes } },
      ]),
    ).toThrow()
  const { objectivesSha256: _objectivesSha256, ...identity } = plan.identity
  const consolePlan = await preparePythonProjectExecution(identity, [
    {
      id: 'console',
      rule: {
        type: 'behavior',
        steps: [],
        expect: { target: { kind: 'console' }, compare: 'contains', value: 'private' },
      },
    },
  ])
  expect(bindPythonMissionRequest(consolePlan, []).probes[0]).toMatchObject({
    target: { kind: 'console' },
  })
  expect(() => bindPythonMissionRequest(consolePlan, [{ ...bindings[0], id: 'console' }])).toThrow()
})

test('module files, digests, entrypoint and revision are checked before execution', async () => {
  const { request, snapshot } = await fixture()
  for (const changes of [{ file: 'other.py' }, { sha256: 'd'.repeat(64) }, { file: 'image.png' }]) {
    const raw = structuredClone(request)
    if (raw.probes[0]?.type !== 'behavior' || raw.probes[0].target.kind !== 'projectValue')
      throw new Error('fixture')
    Object.assign(raw.probes[0].target.address.modules[0]!, changes)
    await expect(verifyPythonMissionRequest(raw, snapshot)).rejects.toThrow()
  }
  await expect(
    verifyPythonMissionRequest(
      { ...request, identity: { ...request.identity, revision: 'd'.repeat(64) } },
      snapshot,
    ),
  ).rejects.toThrow()
  const alternate = {
    ...snapshot,
    files: [...snapshot.files, { ...snapshot.files[0]!, path: 'other.py' }],
  }
  const { projectId: _projectId, revision: _revision, ...alternateContent } = alternate
  alternate.revision = await studioPythonExecutionRevision(alternateContent)
  const changed = structuredClone(request)
  changed.identity.revision = alternate.revision
  if (changed.probes[0]?.type !== 'behavior' || changed.probes[0].target.kind !== 'projectValue')
    throw new Error('fixture')
  changed.probes[0].target.address.modules[0]!.file = 'other.py'
  await expect(verifyPythonMissionRequest(changed, alternate)).rejects.toThrow()
})

test('renamed values are judged by actual results, including missing and unserializable values', async () => {
  const { plan, probe } = await fixture()
  for (const [final, passed] of [
    [valueFrame(42), true],
    [valueFrame(41), false],
    [{ observation: { ...valueFrame(0).observation, observed: { found: false } } }, false],
    [
      {
        observation: {
          ...valueFrame(0).observation,
          observed: { found: false, error: 'unsupported value' },
        },
      },
      false,
    ],
  ] as const) {
    const selection = { kind: 'behavior', initial: valueFrame(0), final }
    const observation = normalizePythonMissionSelection(probe, selection)
    verifyPythonMissionSelection(probe, selection, observation, healthy)
    expect(
      judgePythonProjectExecution(plan, {
        version: 1,
        identity: plan.identity,
        observations: [observation],
      })[0]!.passed,
    ).toBe(passed)
  }
})

test('foreign modules, switched instances, malformed samples and extra proof cannot become a learner failure', async () => {
  const { probe } = await fixture()
  const good = { kind: 'behavior', initial: valueFrame(0), final: valueFrame(42) }
  const foreign = valueFrame(42)
  foreign.observation.address.modules[0]!.sha256 = 'd'.repeat(64)
  for (const raw of [
    { ...good, final: foreign },
    { ...good, final: valueFrame(42, [2]) },
    { ...good, final: valueFrame(42, [1, 1]) },
    { ...good, final: { ...valueFrame(42), pose: null } },
    { ...good, passed: true },
    { ...good, baselineInitial: valueFrame(0) },
    { ...good, baselineInitial: valueFrame(0), baselineFinal: valueFrame(0) },
    { ...good, final: { observation: { ...valueFrame(42).observation, verifiedBy: 'server' } } },
  ])
    expect(() => normalizePythonMissionSelection(probe, raw)).toThrow()
  const observation = normalizePythonMissionSelection(probe, good)
  if (observation.type !== 'behavior') throw new Error('fixture')
  expect(() => verifyPythonMissionSelection(probe, undefined, observation, healthy)).toThrow()
  expect(() =>
    verifyPythonMissionSelection(
      probe,
      good,
      { ...observation, final: { found: true, value: 99 } },
      healthy,
    ),
  ).toThrow()
})

test('function cases preserve real returns, exceptions and absence, rejecting omitted or changed cases', async () => {
  const { plan, probe } = await fixture(functionObjective)
  for (const [frames, passed] of [
    [[functionFrame(4), functionFrame(6)], true],
    [[functionFrame(4), functionFrame(7)], false],
    [
      [
        {
          observation: {
            ...functionFrame(0).observation,
            cases: [{ ok: false, error: 'ValueError' }],
          },
        },
        functionFrame(6),
      ],
      false,
    ],
    [
      [
        {
          observation: {
            type: 'projectFunctionReturns',
            id: 'goal',
            address: address(),
            instances: [1],
            missing: true,
          },
        },
      ],
      false,
    ],
  ] as const) {
    const selection = { kind: 'function', frames }
    const observation = normalizePythonMissionSelection(probe, selection)
    expect(
      judgePythonProjectExecution(plan, {
        version: 1,
        identity: plan.identity,
        observations: [observation],
      })[0]!.passed,
    ).toBe(passed)
  }
  for (const frames of [
    [],
    [functionFrame(4)],
    [functionFrame(4), functionFrame(6), functionFrame(6)],
    [functionFrame(4), functionFrame(6, [2])],
    [{ observation: { ...functionFrame(4).observation, id: 'other' } }, functionFrame(6)],
    [{ observation: { ...functionFrame(4).observation, missing: true } }],
    [
      {
        observation: {
          type: 'projectFunctionReturns',
          id: 'goal',
          address: address(),
          instances: [1],
          missing: true,
        },
      },
      functionFrame(6),
    ],
  ])
    expect(() => normalizePythonMissionSelection(probe, { kind: 'function', frames })).toThrow()
})

test('sprite motion uses renderer-applied poses and the idle control, allowing coherent object replacement', async () => {
  const { plan, probe } = await fixture(spriteObjective)
  const selection = {
    kind: 'behavior',
    baselineInitial: spriteFrame(0, 1),
    baselineFinal: spriteFrame(0, 2),
    initial: spriteFrame(0, 2),
    final: spriteFrame(3, 3, 2),
  }
  const judge = (raw: unknown) =>
    judgePythonProjectExecution(plan, {
      version: 1,
      identity: plan.identity,
      observations: [normalizePythonMissionSelection(probe, raw)],
    })[0]!.passed
  expect(judge(selection)).toBe(true)
  expect(judge({ ...selection, baselineFinal: spriteFrame(3, 2) })).toBe(false)
  expect(judge({ ...selection, final: { ...spriteFrame(3, 3), pose: null } })).toBe(false)
  for (const raw of [
    { ...selection, baselineFinal: undefined },
    { ...selection, final: { observation: spriteFrame(3, 3).observation } },
    { ...selection, final: { ...spriteFrame(3, 3), pose: { ...pose(3, 3), x: Infinity } } },
  ])
    expect(() => normalizePythonMissionSelection(probe, raw)).toThrow()
})

test('only a genuine failed execution permits an empty selection, and literal contracts reject it', async () => {
  for (const objective of [valueObjective, functionObjective]) {
    const { plan, probe } = await fixture(objective)
    const observation = {
      id: 'goal',
      type:
        objective.rule.type === 'functionReturns'
          ? ('functionReturns' as const)
          : ('behavior' as const),
      errors: ['RuntimeError'],
    }
    expect(() =>
      verifyPythonMissionSelection(probe, undefined, observation, {
        status: 'failed',
        errors: ['RuntimeError'],
      }),
    ).not.toThrow()
    expect(() =>
      verifyPythonMissionSelection(probe, undefined, observation, { status: 'failed', errors: [] }),
    ).toThrow()
    expect(() =>
      verifyPythonMissionSelection(
        probe,
        undefined,
        { ...observation, error: 'invented' },
        { status: 'failed', errors: ['RuntimeError'] },
      ),
    ).toThrow()
    expect(() =>
      verifyPythonMissionSelection(
        pythonMissionRequest(plan).probes[0]!,
        { kind: 'function', frames: [] },
        observation,
        healthy,
      ),
    ).toThrow()
  }
})

test('the complete service report rechecks canonical proof, errors, recipe, revision and confirmed shutdown', async () => {
  const { snapshot, request, probe } = await fixture()
  const selection = { kind: 'behavior', initial: valueFrame(0), final: valueFrame(42) }
  const observation = normalizePythonMissionSelection(probe, selection)
  const playtest = {
    version: 1,
    projectId: snapshot.projectId,
    revision: snapshot.revision,
    runtimeManifestSha256: 'a'.repeat(64),
    pythonVersion: '3.14.2',
    instanceId: crypto.randomUUID(),
    runId: crypto.randomUUID(),
    recipe: pythonMissionRecipe(probe),
    status: 'passed',
    started: true,
    stopped: true,
    stateBeforeStop: 'completed',
    observedDurationMs: 250,
    stdout: '',
    stderr: '',
    omittedChars: 0,
    errors: [],
    input: { stdinRequests: 0, stdinSubmitted: 0, keysDispatched: 0, clicksDispatched: 0 },
  }
  const raw = {
    version: 1,
    projectId: snapshot.projectId,
    status: 'passed',
    inspection: {
      version: 1,
      revision: snapshot.revision,
      runtimeManifestSha256: 'a'.repeat(64),
      pythonVersion: '3.14.2',
      status: 'passed',
      files: snapshot.files.map(({ path, sha256 }) => ({
        path,
        sha256,
        status: 'passed',
        diagnostics: [],
      })),
    },
    mission: { version: 1, identity: request.identity, observations: [observation] },
    executions: [{ id: 'goal', report: playtest, selection }],
  }
  expect((await verifyPythonMissionValidationReport(raw, snapshot, request, false)).status).toBe(
    'passed',
  )
  for (const changed of [
    { ...raw, executions: [{ id: 'goal', report: playtest }] },
    { ...raw, executions: [{ ...raw.executions[0], report: { ...playtest, stopped: false } }] },
    { ...raw, mission: { ...raw.mission, observations: [{ ...observation, errors: ['fake'] }] } },
    {
      ...raw,
      executions: [
        {
          ...raw.executions[0],
          report: { ...playtest, recipe: { ...playtest.recipe, observeMs: 999 } },
        },
      ],
    },
    {
      ...raw,
      mission: {
        ...raw.mission,
        observations: [{ ...observation, final: { found: true, value: 99 } }],
      },
    },
  ])
    await expect(
      verifyPythonMissionValidationReport(changed, snapshot, request, false),
    ).rejects.toThrow()
  expect(PythonProjectExecutionRequestSchema.safeParse({ ...request, expected: 42 }).success).toBe(
    false,
  )
  const pending = verifyPythonMissionValidationReport(raw, snapshot, request, false)
  request.identity.revision = 'd'.repeat(64)
  snapshot.files[0]!.sha256 = 'd'.repeat(64)
  raw.executions[0]!.selection.final = valueFrame(99)
  expect((await pending).executions?.[0]?.selection).toMatchObject({
    final: { observation: { observed: { value: 42 } } },
  })
})
