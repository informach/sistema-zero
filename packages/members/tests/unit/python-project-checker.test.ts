import { expect, test } from 'bun:test'
import { createHash } from 'node:crypto'
import { canonicalJson } from '@sistemazero/core/creations'
import type { SectionPythonProjectCheck } from '@sistemazero/core/learning'
import { verifyStudioPythonExecutionMetadata } from '@sistemazero/core/studio/python-execution-content'
import { StudioPythonInspectionReportSchema } from '@sistemazero/core/studio/python-inspection'
import {
  PythonMissionValidationReportSchema,
  pythonMissionRecipe,
  verifyPythonMissionRequest,
} from '@sistemazero/core/studio/python-mission-execution'
import { StudioPythonPlaytestRecipeSchema } from '@sistemazero/core/studio/python-playtest'
import type {
  checkStudioPythonRevision,
  StudioPythonRuntimeClientOptions,
  validateStudioPythonRevision,
} from '@sistemazero/core/studio/python-runtime-client'
import { PYTHON_PROJECT_MISSION_FEATURE } from '@sistemazero/core/studio/python-runtime-features'
import { PythonProjectCheckerService } from '../../src/application/studio/python-project-checker.service'
import { AccessDeniedError } from '../../src/domain/entitlement/entitlement.errors'
import type { PythonCheckOwner } from '../../src/domain/studio/python-check-owner'
import { pythonCheckOwnerSha256 } from '../../src/domain/studio/python-check-owner'
import { controlledPythonValidation } from '../fakes/python-execution-evidence'
import { pythonObjectiveTransportFixture } from '../fakes/python-objective-transport'
import { authoringFixture } from '../fakes/studio-authoring-policy'

async function fixture(
  missions = true,
  owner: PythonCheckOwner = { userId: 'child', accountId: 'account' },
  loop = false,
) {
  const original = await authoringFixture(
    'python',
    'pro',
    undefined,
    missions ? [PYTHON_PROJECT_MISSION_FEATURE] : [],
  )
  const { project } = original
  if (project.programmingLanguage !== 'python' || project.kind !== 'pro')
    throw new Error('Fixture Python Pro inválida.')
  project.tree['main.py'] = {
    kind: 'file',
    content: `${loop ? 'while False: pass\n' : ''}print("submetido")\n`,
  }
  project.python.entrypoint = 'main.py'
  const transport = await pythonObjectiveTransportFixture(true, undefined, owner, original)
  transport.setReport((report) => {
    for (const input of report.inputs)
      for (const file of input.files) {
        if (!file.structure) throw new Error('Controlled private compiler facts required')
        file.structure.usesLoop = input.id === 'learner' ? loop : input.id === 'solution'
        file.structure.bindings.namespace = {
          version: 1,
          all: null,
          issues: [],
          events: [],
          reservedImports: [],
          mutations: [],
          unstable: [],
        }
      }
    const files = report.inputs.flatMap((input) => input.files)
    report.compilation.uniqueSources = new Set(files.map((file) => file.sha256)).size
    report.compilation.cacheHits = files.length - report.compilation.uniqueSources
    return report
  })
  const initial = structuredClone(project),
    solution = structuredClone(project)
  initial.tree['main.py'] = { kind: 'file', content: 'pass\n' }
  solution.tree['main.py'] = { kind: 'file', content: 'while False: pass\nprint("submetido")\n' }
  const references = transport.makeReferences(initial, solution)
  // Bind the destination lease in QA while retaining the production namespace/grader.
  const createChecker = (options: ConstructorParameters<typeof PythonProjectCheckerService>[0]) => {
    const service = new PythonProjectCheckerService({
      ...options,
      namespace: transport.namespaceService,
    })
    return {
      grade(input: Omit<Parameters<PythonProjectCheckerService['grade']>[0], 'references'>) {
        return service.grade({ ...input, references })
      },
    }
  }
  const checks = [
    {
      id: 'loop',
      label: 'Repetição',
      programmingLanguage: 'python' as const,
      profileId: project.runtime.profileId,
      rule: { type: 'usesLoop' as const },
    },
  ]
  return { project, policy: transport.policy, checks, createChecker, transport, references }
}

// Controlled compiler transport: real CPython/SDK is qualified separately.
// Every report still crosses the production exact-revision/facts verifiers.
async function reportFor(options: StudioPythonRuntimeClientOptions, usesLoop = false) {
  const snapshot = await verifyStudioPythonExecutionMetadata(options.snapshot)
  return StudioPythonInspectionReportSchema.parse({
    version: 1,
    revision: snapshot.revision,
    runtimeManifestSha256: snapshot.configuration.runtime.manifestSha256,
    pythonVersion: snapshot.configuration.python.dependencyLock.pythonVersion,
    status: 'passed',
    files: snapshot.files
      .filter((file) => file.kind === 'source' && /\.pyi?$/.test(file.path))
      .map((file) => ({
        path: file.path,
        sha256: file.sha256,
        status: 'passed',
        diagnostics: [],
        structure: {
          version: 2,
          bindings: {
            version: 2 as const,
            status: 'complete' as const,
            issues: [],
            imports: [],
            scopes: [{ id: 's0', parent: null, kind: 'module' as const, name: 'top', line: 0 }],
            symbols: [],
            calls: [],
          },
          nodesVisited: 1,
          usesLoop,
          usesConditional: false,
          assignedNames: [],
          definedFunctions: [],
          callTargets: [],
        },
      })),
  })
}
async function validationFor(
  options: Parameters<typeof validateStudioPythonRevision>[0],
  usesLoop = false,
  healthy = true,
) {
  return controlledPythonValidation(options, await reportFor(options, usesLoop), healthy)
}
const credentials = { runtimeUrl: 'https://runtime.example', runtimeToken: 's'.repeat(32) }
test('a missing destination lease or namespace cannot restore nominal grading', async () => {
  const f = await fixture()
  let authorized = 0
  const input = {
    userId: 'child',
    accountId: 'account',
    project: f.project,
    checks: f.checks,
    async authorize() {
      authorized++
      return {}
    },
  }
  const service = new PythonProjectCheckerService({
    ...credentials,
    policy: f.policy,
    namespace: f.transport.namespaceService,
  })
  await expect(Reflect.apply(service.grade, service, [input])).rejects.toThrow('indisponível')
  const withoutNamespace = new PythonProjectCheckerService({ ...credentials, policy: f.policy })
  await expect(withoutNamespace.grade({ ...input, references: f.references })).rejects.toThrow(
    'indisponível',
  )
  expect(authorized).toBe(0)
  expect(f.transport.calls).toEqual([])
})

test('invalid private compiler facts fail before original execution', async () => {
  const f = await fixture(true, undefined, true)
  f.transport.transformReport((report) => {
    for (const input of report.inputs) for (const file of input.files) file.structure = undefined
    return report
  })
  let executions = 0
  const checker = f.createChecker({
    ...credentials,
    policy: f.policy,
    validate: async (options) => {
      executions++
      return validationFor(options, true)
    },
  })
  await expect(
    checker.grade({
      userId: 'child',
      accountId: 'account',
      project: f.project,
      checks: f.checks,
      authorize: async () => ({}),
    }),
  ).rejects.toThrow('indisponível')
  expect(executions).toBe(0)
})

test('a release without mission execution cannot silently fall back to compiler or browser grading', async () => {
  const { project, policy, checks, createChecker } = await fixture(false)
  let called = false
  const service = createChecker({
    ...credentials,
    policy,
    execute: async () => {
      called = true
      throw new Error('Must not execute an unsupported runtime')
    },
  })
  await expect(
    service.grade({
      userId: 'child',
      accountId: 'account',
      project,
      checks: [
        {
          ...checks[0]!,
          rule: {
            type: 'behavior',
            steps: [],
            expect: { target: { kind: 'console' }, compare: 'contains', value: 'OK' },
          },
        },
      ],
      authorize: async () => ({}),
    }),
  ).rejects.toThrow('Atualize o ambiente Python')
  expect(called).toBe(false)
})

// Unit boundary for hostile/stale authenticated transport. Actual browser execution
// is covered by python-mission-smoke.ts, never inferred from these controlled facts.
async function executedReport(
  options: Parameters<typeof checkStudioPythonRevision>[0],
  output: string,
) {
  const snapshot = await verifyStudioPythonExecutionMetadata(options.snapshot)
  const mission = await verifyPythonMissionRequest(options.mission, snapshot)
  return PythonMissionValidationReportSchema.parse({
    version: 1,
    projectId: snapshot.projectId,
    status: 'passed',
    inspection: await reportFor(options),
    mission: {
      version: 1,
      identity: mission.identity,
      observations: mission.probes.map((probe) => ({
        id: probe.id,
        type: 'behavior',
        initial: { found: true, value: '' },
        final: { found: true, value: output },
      })),
    },
    executions: mission.probes.map((probe) => ({
      id: probe.id,
      report: {
        version: 1,
        projectId: snapshot.projectId,
        revision: snapshot.revision,
        runtimeManifestSha256: snapshot.configuration.runtime.manifestSha256,
        pythonVersion: snapshot.configuration.python.dependencyLock.pythonVersion,
        instanceId: crypto.randomUUID(),
        runId: crypto.randomUUID(),
        recipe: pythonMissionRecipe(probe),
        status: 'passed',
        started: true,
        stopped: true,
        stateBeforeStop: 'completed',
        observedDurationMs: 250,
        stdout: output,
        stderr: '',
        omittedChars: 0,
        errors: [],
        input: { stdinRequests: 0, stdinSubmitted: 0, keysDispatched: 0, clicksDispatched: 0 },
      },
    })),
  })
}

test.each([
  'submetido',
  'outro',
])('execution objectives use actual observed output (%s), never AST or caller pass flags', async (output) => {
  const { project, policy, checks: structure, createChecker } = await fixture()
  const checks: SectionPythonProjectCheck[] = [
    {
      ...structure[0]!,
      id: 'output',
      rule: {
        type: 'behavior',
        steps: [],
        expect: { target: { kind: 'console' }, compare: 'contains', value: 'submetido' },
      },
    },
  ]
  let calls = 0
  const service = createChecker({
    ...credentials,
    policy,
    validate: async () => {
      throw new Error('A behavioral check must run the program')
    },
    execute: async (options) => {
      calls++
      expect(JSON.stringify(options.mission)).not.toContain('submetido')
      expect(options.structure).toBe(false)
      return executedReport(options, output)
    },
  })
  const result = await service.grade({
    userId: 'child',
    accountId: 'account',
    project,
    checks,
    authorize: async () => ({}),
  })
  expect(calls).toBe(1)
  expect(result.passed).toBe(output === 'submetido')
  expect(result.results[0]).toMatchObject({
    kind: 'execution',
    verifiedBy: 'server',
    passed: output === 'submetido',
    // O que o programa mostrou (coluna "Aconteceu" do Construtor), certo ou errado.
    observado: output,
  })
})

test('o valor observado sai só da execução, com o teto, e nunca da estrutura', async () => {
  const { project, policy, checks: structure, createChecker } = await fixture()
  const checks: SectionPythonProjectCheck[] = [
    {
      ...structure[0]!,
      id: 'output',
      rule: {
        type: 'behavior',
        steps: [],
        expect: { target: { kind: 'console' }, compare: 'contains', value: 'submetido' },
      },
    },
    structure[0]!,
  ]
  const service = createChecker({
    ...credentials,
    policy,
    execute: async (options) => executedReport(options, `oi ${'x'.repeat(300)}`),
  })
  const result = await service.grade({
    userId: 'child',
    accountId: 'account',
    project,
    checks,
    authorize: async () => ({}),
  })
  const execucao = result.results.find((item) => item.checkId === 'output')
  expect(execucao?.passed).toBe(false)
  expect(execucao?.observado?.startsWith('oi xxx')).toBe(true)
  expect(execucao?.observado?.length).toBe(80)
  expect(execucao?.observado?.includes('submetido')).toBe(false)
  const estrutura = result.results.find((item) => item.checkId === 'loop')
  expect(estrutura !== undefined && Object.hasOwn(estrutura, 'observado')).toBe(false)
})

test.each([
  'revision',
  'omitted',
  'cleanup',
  'hidden-error',
])('invalid execution evidence fails closed: %s', async (change) => {
  const { project, policy, checks: structure, createChecker } = await fixture()
  const checks: SectionPythonProjectCheck[] = [
    {
      ...structure[0]!,
      rule: {
        type: 'behavior',
        steps: [],
        expect: { target: { kind: 'console' }, compare: 'contains', value: 'submetido' },
      },
    },
  ]
  const service = createChecker({
    ...credentials,
    policy,
    execute: async (options) => {
      const report = await executedReport(options, 'submetido')
      if (change === 'revision') report.mission!.identity.revision = 'f'.repeat(64)
      if (change === 'omitted') report.mission!.observations = []
      if (change === 'cleanup') report.executions![0]!.report.stopped = false
      if (change === 'hidden-error') {
        report.status = 'failed'
        report.executions![0]!.report.status = 'failed'
        report.executions![0]!.report.errors = ['erro omitido pela observação']
      }
      return report
    },
  })
  await expect(
    service.grade({
      userId: 'child',
      accountId: 'account',
      project,
      checks,
      authorize: async () => ({}),
    }),
  ).rejects.toThrow('indisponível')
})

test('Members materializes the submitted revision, captures ownership and requires execution alongside server structure', async () => {
  const { project, policy, checks, createChecker } = await fixture()
  let authorized = 0
  let inspected = 0
  const service = createChecker({
    ...credentials,
    policy,
    validate: async (options) => {
      inspected++
      expect(options.structure).toBe(false)
      expect(StudioPythonPlaytestRecipeSchema.parse(options.recipe).mission).toBe(true)
      expect(options.owner).toBe(
        createHash('sha256')
          .update(canonicalJson(['account', 'child']))
          .digest('hex'),
      )
      expect(new TextDecoder().decode(await options.read('main.py', options.signal))).toBe(
        'print("submetido")\n',
      )
      await expect(options.read('foreign.py', options.signal)).rejects.toThrow('não pertence')
      return validationFor(options)
    },
  })
  const grade = await service.grade({
    userId: 'child',
    accountId: 'account',
    project,
    checks,
    authorize: async () => {
      authorized++
      return {}
    },
  })
  expect(inspected).toBe(1)
  expect(authorized).toBeGreaterThanOrEqual(3)
  expect(grade).toMatchObject({
    passed: false,
    results: [{ checkId: 'loop', passed: false, verifiedBy: 'server' }],
  })
})

test('healthy execution and server compilation facts can approve structural concepts', async () => {
  const { project, policy, checks, createChecker } = await fixture(true, undefined, true)
  const service = createChecker({
    ...credentials,
    policy,
    validate: (options) => validationFor(options, true),
  })
  expect(
    await service.grade({
      userId: 'child',
      accountId: 'account',
      project,
      checks,
      authorize: async () => ({}),
    }),
  ).toMatchObject({
    passed: true,
    results: [{ checkId: 'loop', passed: true, verifiedBy: 'server' }],
  })
})
test('revocation after inspection propagates the contextual denial without accepting a grade', async () => {
  const { project, policy, checks, createChecker } = await fixture()
  let allowed = true
  const service = createChecker({
    ...credentials,
    policy,
    validate: async (options) => {
      const report = await validationFor(options, true)
      allowed = false
      return report
    },
  })
  await expect(
    service.grade({
      userId: 'child',
      accountId: 'account',
      project,
      checks,

      authorize: async () => {
        if (!allowed) throw new AccessDeniedError('Acesso retirado.')
        return {}
      },
    }),
  ).rejects.toThrow('Acesso retirado')
})

test('missing configuration, wrong profiles and incomplete or substituted facts never approve', async () => {
  const { project, policy, checks, createChecker } = await fixture()
  const input = {
    userId: 'child',
    accountId: 'account',
    project,
    checks,

    authorize: async () => ({}),
  }
  await expect(createChecker({}).grade(input)).rejects.toThrow('indisponível')
  let called = false
  const wrongProfile = createChecker({
    ...credentials,
    policy,
    validate: async (options) => {
      called = true
      return validationFor(options)
    },
  })
  await expect(
    wrongProfile.grade({
      ...input,
      checks: checks.map((check) => ({ ...check, profileId: 'other' })),
    }),
  ).rejects.toThrow('perfil')
  expect(called).toBe(false)
  for (const substitute of ['revision', 'files'] as const) {
    const service = createChecker({
      ...credentials,
      policy,
      validate: async (options) => {
        const report = await validationFor(options, true)
        if (substitute === 'revision') report.inspection.revision = 'f'.repeat(64)
        else report.inspection.files = []
        return report
      },
    })
    await expect(service.grade(input)).rejects.toThrow('indisponível')
  }
})

test('inputs and owner identity are captured before contextual asynchronous work', async () => {
  const { project, policy, checks, createChecker } = await fixture(true, undefined, true)
  let owner = ''
  const service = createChecker({
    ...credentials,
    policy,
    validate: async (options) => {
      owner = options.owner
      expect(new TextDecoder().decode(await options.read('main.py', options.signal))).toBe(
        'while False: pass\nprint("submetido")\n',
      )
      return validationFor(options, true)
    },
  })
  let first = true
  const input = {
    userId: 'child',
    accountId: 'account',
    project,
    checks,

    authorize: async () => {
      if (first) {
        first = false
        input.userId = 'other-child'
        input.accountId = 'other-account'
        project.tree['main.py'] = { kind: 'file', content: 'changed' }
        checks[0]!.rule = { type: 'usesLoop' }
      }
      return {}
    },
  }
  const grade = await service.grade(input)
  expect(owner).toBe(
    createHash('sha256')
      .update(canonicalJson(['account', 'child']))
      .digest('hex'),
  )
  expect(grade).toMatchObject({ passed: true })
})

test('school grading keeps the profile owner and original project identity without a family account', async () => {
  const { project, policy, checks, createChecker } = await fixture(
    true,
    { userId: 'school-child', accountId: null },
    true,
  )
  const before = JSON.stringify(project)
  let observedOwner: string | undefined
  const service = createChecker({
    ...credentials,
    policy,
    async validate(options) {
      observedOwner = options.owner
      return validationFor(options, true)
    },
  })
  const result = await service.grade({
    userId: 'school-child',
    accountId: null,
    project,
    checks,
    authorize: async () => ({}),
  })
  expect(observedOwner).toBe(pythonCheckOwnerSha256({ userId: 'school-child', accountId: null }))
  expect(result.passed).toBe(true)
  expect(JSON.stringify(project)).toBe(before)
})

test('an omitted account state cannot start grading as a school profile', async () => {
  const { project, policy, checks, createChecker } = await fixture()
  let authorizations = 0
  let executions = 0
  const service = createChecker({
    ...credentials,
    policy,
    async validate(options) {
      executions++
      return validationFor(options, true)
    },
  })
  await expect(
    Reflect.apply(service.grade, service, [
      {
        userId: 'school-child',
        project,
        checks,
        async authorize() {
          authorizations++
          return {}
        },
      },
    ]),
  ).rejects.toThrow('verificação Python está indisponível')
  expect(authorizations).toBe(0)
  expect(executions).toBe(0)
})

test('cancellation settles when contextual authorization ignores its signal', async () => {
  for (const heldCall of [1, 3]) {
    const { project, policy, checks, createChecker } = await fixture()
    const controller = new AbortController()
    let enter!: () => void
    const entered = new Promise<void>((resolve) => {
      enter = resolve
    })
    let release!: () => void
    const gate = new Promise<void>((resolve) => {
      release = resolve
    })
    let calls = 0
    const service = createChecker({
      ...credentials,
      policy,
      validate: (options) => validationFor(options, true),
    })
    const outcome = service
      .grade({
        userId: 'child',
        accountId: 'account',
        project,
        checks,
        signal: controller.signal,

        authorize: async () => {
          if (++calls === heldCall) {
            enter()
            await gate
          }
          return {}
        },
      })
      .then(
        () => 'approved',
        () => 'rejected',
      )
    await entered
    controller.abort(new DOMException('Operação retirada.', 'AbortError'))
    try {
      const settled = await Promise.race([
        outcome,
        new Promise<string>((resolve) => setTimeout(() => resolve('still-pending'), 100)),
      ])
      expect(settled).toBe('rejected')
    } finally {
      release()
      await outcome
    }
  }
})

test('a structural match never approves a program that fails to execute', async () => {
  const { project, policy, checks, createChecker } = await fixture(true, undefined, true)
  const service = createChecker({
    ...credentials,
    policy,
    validate: (options) => validationFor(options, true, false),
  })
  const grade = await service.grade({
    userId: 'child',
    accountId: 'account',
    project,
    checks,
    authorize: async () => ({}),
  })
  expect(grade.passed).toBe(false)
  expect(grade.results[0]).toMatchObject({ passed: false, kind: 'structure' })
  expect(grade.results[0]?.message).toContain('executar sem erros')
})
