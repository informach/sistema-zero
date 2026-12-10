import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import {
  isExecutionJson,
  judgeExecutionObservation,
  ProjectSymbolResolutionError,
  type SectionExecutionRule,
} from '@sistemazero/core/learning'
import { prepareStudioPythonAccessIdentities } from '@sistemazero/core/studio/python-access-roles'
import { prepareStudioPythonImportIdentities } from '@sistemazero/core/studio/python-import-roles'
import { prepareStudioPythonNamespace } from '@sistemazero/core/studio/python-namespace'
import { PYTHON_PUBLIC_NAMESPACE_FEATURE } from '@sistemazero/core/studio/python-runtime-features'
import {
  prepareStudioPythonRoleResolution,
  type StudioPythonRoleFile,
  type StudioPythonRoleRequest,
} from '@sistemazero/core/studio/python-symbol-roles'

// Trusted repository fixtures only. CPython compiled all source bytes first;
// author code is never executed. Positive AND negative values are observed in a
// separate native interpreter, not fabricated from a fake transport response.
const [source, python] = process.argv.slice(2)
assert(source && python, 'Usage: verify-python-role-resolution.ts <native-fixtures.json> <python>')
const fixtures = JSON.parse(await readFile(source, 'utf8')) as {
  id: string
  source: string
  current: StudioPythonRoleFile[]
  references: StudioPythonRoleFile[][]
  request: StudioPythonRoleRequest
  expected: {
    status: 'mapped' | 'absent' | 'unresolved'
    name?: string
    observed?: unknown
    args?: unknown[] | null
  }
}[]
assert(fixtures.length >= 35, 'Native role cases required, no empty or skipped run.')
const hostControls = new Map<string, { answer: number | boolean; passed: boolean }>([
  ['renamed-memory', { answer: false, passed: true }],
  ['incorrect-value-is-still-only-a-target', { answer: false, passed: false }],
  ['different-correct-algorithm', { answer: 8, passed: true }],
  ['different-wrong-algorithm', { answer: 8, passed: false }],
])
// Import-role contracts use explicit controlled SDK metadata, not import spellings
// as provenance. Real SDK curation is independently required by the image smoke.
const fixtureResolver = (fixture: (typeof fixtures)[number]) => {
  const program = (files: StudioPythonRoleFile[]) => {
    const entrypoint = files[0]?.path
    assert(entrypoint)
    return {
      files,
      namespace: prepareStudioPythonNamespace({
        revision: 'b'.repeat(64),
        runtimeManifestSha256: 'a'.repeat(64),
        compilerFeatures: [PYTHON_PUBLIC_NAMESPACE_FEATURE],
        entrypoint,
        files,
        directories: [],
        sdk: {
          runtimeManifestSha256: 'a'.repeat(64),
          projectRevision: 'b'.repeat(64),
          mainGlobals: [],
          builtins: [],
          modules: [
            {
              name: 'turtle',
              kind: 'module',
              preloaded: false,
              members: [{ name: 'forward', module: null }],
              starExports: 'public',
            },
            {
              name: 'math',
              kind: 'module',
              preloaded: false,
              members: [{ name: 'sqrt', module: null }],
              starExports: 'public',
            },
          ],
        },
      }),
    }
  }
  const accesses = new Map<number | null, ReturnType<typeof prepareStudioPythonAccessIdentities>>()
  const origins = new Map<number | null, ReturnType<typeof prepareStudioPythonImportIdentities>>()
  const resolve: ReturnType<typeof prepareStudioPythonRoleResolution> =
    prepareStudioPythonRoleResolution({
      ...fixture,
      importIdentity: ({ owner, file, binding }) => {
        let identify = origins.get(owner)
        if (!identify) {
          const input = owner === null ? fixture.current : fixture.references[owner]
          assert(input)
          identify = prepareStudioPythonImportIdentities({
            ...program(input),
            fileRole: (path) => path,
            declarationRole: (request) => {
              if (owner === null) return request
              const target = resolve(request)
              assert(target.status === 'mapped')
              return target
            },
          })
          origins.set(owner, identify)
        }
        return identify(file, binding)
      },
      accessIdentity: ({ owner, file, access }) => {
        assert(!fixture.id.startsWith('local-'), 'Local roots must not request module identities.')
        let identify = accesses.get(owner)
        if (!identify) {
          const input = owner === null ? fixture.current : fixture.references[owner]
          assert(input)
          identify = prepareStudioPythonAccessIdentities({
            ...program(input),
            fileRole: (path) => path,
            declarationRole: (request) => {
              if (owner === null) return request
              const target = resolve(request)
              assert(target.status === 'mapped')
              return target
            },
          })
          accesses.set(owner, identify)
        }
        return identify(file, access)
      },
    })
  return resolve
}
let executions = 0,
  canonicalVerdicts = 0
for (const fixture of fixtures) {
  console.log(JSON.stringify({ nativeRoleCase: fixture.id, expected: fixture.expected.status }))
  if (fixture.expected.status === 'unresolved') {
    assert.throws(
      () => fixtureResolver(fixture)(fixture.request),
      ProjectSymbolResolutionError,
      fixture.id,
    )
    continue
  }
  const resolve = fixtureResolver(fixture)
  const target = resolve(fixture.request)
  assert.equal(target.status, fixture.expected.status, fixture.id)
  if (target.status !== 'mapped') continue
  assert.equal(target.name, fixture.expected.name, fixture.id)
  // The detached mapper must not retain aliases to caller-owned facts.
  const before = JSON.stringify(target)
  fixture.current[0]!.bindings.symbols.length = 0
  assert.equal(JSON.stringify(resolve(fixture.request)), before, fixture.id)
  if (fixture.expected.observed === undefined || fixture.expected.observed === null) continue
  const native: Bun.Subprocess<Blob, 'pipe', 'pipe'> = Bun.spawn(
    [
      python,
      '-I',
      '-B',
      '-c',
      `import json,sys
payload=json.load(sys.stdin)
namespace={}
exec(compile(payload['source'],'main.py','exec'),namespace)
value=namespace[payload['name']]
if payload['args'] is not None: value=value(*payload['args'])
print(json.dumps(value))`,
    ],
    {
      stdin: new Blob([
        JSON.stringify({
          source: fixture.source,
          name: target.name,
          args: fixture.expected.args ?? null,
        }),
      ]),
      stdout: 'pipe',
      stderr: 'pipe',
    },
  )
  const [code, stdout, stderr]: [number, string, string] = await Promise.all([
    native.exited,
    new Response(native.stdout).text(),
    new Response(native.stderr).text(),
  ])
  assert.equal(code, 0, `${fixture.id}: ${stderr}`)
  const observed: unknown = JSON.parse(stdout)
  assert.deepEqual(observed, fixture.expected.observed, fixture.id)
  const control = hostControls.get(fixture.id)
  if (control) {
    // Only the host knows the answer. The child receives unchanged fixture source,
    // the resolved target and arguments, never expected values or author sources.
    const args = fixture.expected.args?.map((value) => {
      assert(isExecutionJson(value))
      return value
    })
    const rule: SectionExecutionRule = args
      ? {
          type: 'functionReturns',
          name: target.name,
          cases: [{ args, expected: control.answer }],
        }
      : {
          type: 'behavior',
          steps: [],
          expect: {
            target: { kind: 'value', path: target.name },
            compare: 'equals',
            value: control.answer,
          },
        }
    const verdict = judgeExecutionObservation(
      rule,
      args
        ? {
            id: fixture.id,
            type: 'functionReturns',
            cases: [{ ok: true, value: observed }],
          }
        : { id: fixture.id, type: 'behavior', final: { found: true, value: observed } },
    )
    assert.equal(verdict.passed, control.passed, fixture.id)
    canonicalVerdicts++
  }
  executions++
}
assert(executions >= 10, 'Actual fixture value/function observations required.')
assert.equal(
  canonicalVerdicts,
  4,
  'Canonical host grading must accept correct and reject incorrect native results.',
)
console.log(
  JSON.stringify({
    verified: true,
    nativeRoleCases: fixtures.length,
    actualNativeExecutions: executions,
    canonicalHostVerdicts: canonicalVerdicts,
  }),
)
