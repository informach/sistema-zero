import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  defaultLessonSection,
  SectionPythonProjectTestResponseSchema,
} from '@sistemazero/core/learning'
import { verifyStudioPythonExecutionMetadata } from '@sistemazero/core/studio/python-execution-content'
import { StudioPythonInspectionReportSchema } from '@sistemazero/core/studio/python-inspection'
import { PythonProjectCheckerService } from '../../src/application/studio/python-project-checker.service'
import { controlledPythonValidation } from '../fakes/python-execution-evidence'
import { pythonObjectiveTransportFixture } from '../fakes/python-objective-transport'
import { authoringFixture } from '../fakes/studio-authoring-policy'
import { buildApp, seedSampleCourse } from '../helpers'

const STAFF = '11111111-1111-4111-8111-111111111111'
async function setup(
  afterExecute: () => void = () => {},
  overrideChecker?: Pick<PythonProjectCheckerService, 'grade'>,
) {
  const f = await authoringFixture('python', 'pro')
  if (f.project.programmingLanguage !== 'python' || f.project.kind !== 'pro')
    throw new Error('Python required')
  f.project.python.entrypoint = 'main.py'
  f.project.tree = {
    'main.py': { kind: 'file', content: 'pass\n' },
    'requirements.txt': { kind: 'file', content: '' },
  }
  const transport = await pythonObjectiveTransportFixture(
    true,
    undefined,
    { userId: STAFF, accountId: STAFF },
    f,
  )
  transport.setReport((report) => {
    for (const input of report.inputs)
      for (const file of input.files) {
        if (!file.structure) throw new Error('Controlled compiler facts required')
        file.structure.usesLoop = input.id === 'solution'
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
  let called = 0
  const checker = new PythonProjectCheckerService({
    policy: transport.policy,
    runtimeUrl: 'https://runtime.example',
    runtimeToken: 'server-only-token',
    namespace: transport.namespaceService,
    validate: async (options) => {
      called++
      const snapshot = await verifyStudioPythonExecutionMetadata(options.snapshot)
      const inspection = StudioPythonInspectionReportSchema.parse({
        version: 1,
        revision: snapshot.revision,
        runtimeManifestSha256: snapshot.configuration.runtime.manifestSha256,
        pythonVersion: '3.14.2',
        status: 'passed',
        files: snapshot.files
          .filter((file) => file.path.endsWith('.py'))
          .map((file) => ({
            path: file.path,
            sha256: file.sha256,
            status: 'passed',
            diagnostics: [],
            structure: {
              version: 2,
              nodesVisited: 1,
              usesLoop: false,
              usesConditional: false,
              assignedNames: [],
              definedFunctions: [],
              callTargets: [],
              bindings: {
                version: 2,
                status: 'complete',
                issues: [],
                imports: [],
                scopes: [{ id: 's0', parent: null, kind: 'module', name: 'top', line: 0 }],
                symbols: [],
                calls: [],
              },
            },
          })),
      })
      afterExecute()
      return controlledPythonValidation(options, inspection)
    },
  })
  const env = buildApp({
    studioRuntimePolicy: transport.policy,
    pythonProjectChecker: overrideChecker ?? checker,
  })
  const course = seedSampleCourse(env.courses)
  const lessonId = course.lessonIds[0]
  const draft = await env.drafts.read(lessonId)
  const blockId = randomUUID(),
    sectionId = randomUUID(),
    solutionId = randomUUID()
  const solution = structuredClone(f.project)
  solution.name = 'PRIVATE_AUTHORING_SOLUTION'
  solution.tree['main.py'] = {
    kind: 'file',
    content: '# PRIVATE_AUTHORING_SOLUTION\nwhile False: pass\n',
  }
  const registry = {
    version: 1,
    examples: { [solutionId]: solution },
    sections: { [sectionId]: { solutionExampleId: solutionId } },
  }
  const saved = structuredClone(draft)
  saved.document.blocks = [
    {
      id: blockId,
      content: { kind: 'studio', initialProject: f.project, projectExamples: registry },
    },
  ]
  saved.document.sections = [
    { ...defaultLessonSection(sectionId, 'Objetivo', [blockId]), workspaceBlockId: blockId },
  ]
  env.drafts.drafts.set(lessonId, saved)
  const body = {
    project: f.project,
    sectionId,
    checks: [
      {
        id: 'loop',
        label: 'Use repetição',
        programmingLanguage: 'python',
        profileId: f.project.runtime.profileId,
        rule: { type: 'usesLoop' },
      },
    ],
    context: {
      kind: 'authoring',
      lessonId,
      draftRevision: saved.revision,
      blockId,
      purpose: 'rehearsal',
    },
  }
  const request = (input: unknown = body, headers: Record<string, string> = {}) =>
    env.app.handle(
      new Request('http://localhost/members/admin/python-project-checks/test', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-auth-user-id': STAFF,
          'x-auth-user-role': 'staff',
          'x-auth-user-status': 'active',
          'x-consumer-id': 'admin-bff',
          ...headers,
        },
        body: JSON.stringify(input),
      }),
    )
  return { ...env, body, request, saved, registry, solutionId, transport, called: () => called }
}

test('Admin objective rehearsal checks persisted section references and active staff without saving learner progress', async () => {
  const f = await setup()
  const response = await f.request()
  expect(response.status).toBe(200)
  expect(response.headers.get('cache-control')).toBe('private, no-store')
  const text = await response.text()
  expect(JSON.parse(text)).toMatchObject({
    passed: false,
    results: [{ checkId: 'loop', verifiedBy: 'server', kind: 'structure', passed: false }],
  })
  expect(text).not.toContain('PRIVATE_AUTHORING_SOLUTION')
  expect(f.called()).toBe(1)
  expect(f.transport.getOpen()?.batch.inputs.map((input) => input.id)).toEqual([
    'learner',
    'initial',
    'solution',
  ])
  const large = structuredClone(f.body)
  large.project.tree['main.py'] = {
    kind: 'file',
    content: '# projeto real com mais de 64 KB\n'.repeat(3000),
  }
  expect((await f.request(large)).status).toBe(200)
  expect(f.called()).toBe(2)
  expect((await f.request(f.body, { 'content-length': '4500001' })).status).toBe(413)
  const deniedHeaders: Record<string, string>[] = [
    { 'x-auth-user-role': 'student' },
    { 'x-auth-user-status': 'inactive' },
    { 'x-auth-impersonator-id': randomUUID() },
  ]
  for (const headers of deniedHeaders) expect((await f.request(f.body, headers)).status).toBe(403)
  expect(
    (await f.request({ ...f.body, clientResults: [{ checkId: 'loop', passed: true }] })).status,
  ).toBe(400)
  expect((await f.request({ ...f.body, referenceProject: f.body.project })).status).toBe(400)
  f.saved.revision = randomUUID()
  expect((await f.request()).status).toBe(409)
  expect(f.called()).toBe(2)
})

test('invalid private draft examples cannot fall back to nominal Python rehearsal', async () => {
  const f = await setup()
  f.registry.sections[f.body.sectionId] = { solutionExampleId: randomUUID() }
  const response = await f.request()
  expect(response.status).toBe(503)
  expect(f.called()).toBe(0)
  expect(f.transport.calls).toHaveLength(0)
})

test('a foreign authoring section cannot select another private model', async () => {
  const f = await setup()
  expect((await f.request({ ...f.body, sectionId: randomUUID() })).status).toBe(409)
  expect(f.called()).toBe(0)
  expect(f.transport.calls).toHaveLength(0)
})

test('a draft changed during rehearsal cannot return a stale grade', async () => {
  let withdraw = () => {}
  const f = await setup(() => withdraw())
  withdraw = () => {
    f.saved.revision = randomUUID()
  }
  expect((await f.request()).status).toBe(409)
  expect(f.called()).toBe(1)
  expect(f.transport.calls.filter((path) => path.endsWith('/remove'))).toHaveLength(1)
})

test('the strict Admin rehearsal response omits the observed value used by the lesson', async () => {
  const f = await setup(() => {}, {
    async grade(input) {
      expect(input.references.identity.kind).toBe('authoring')
      return {
        passed: true,
        results: input.checks.map((check) => ({
          checkId: check.id,
          passed: true,
          kind: 'structure' as const,
          verifiedBy: 'server' as const,
          observado: 'PRIVATE_OBSERVATION_NOT_IN_ADMIN_DTO',
        })),
      }
    },
  })
  const response = await f.request()
  expect(response.status).toBe(200)
  const body = await response.json()
  expect(SectionPythonProjectTestResponseSchema.safeParse(body).success).toBe(true)
  expect(JSON.stringify(body)).not.toContain('observado')
  expect(JSON.stringify(body)).not.toContain('PRIVATE_OBSERVATION_NOT_IN_ADMIN_DTO')
})
