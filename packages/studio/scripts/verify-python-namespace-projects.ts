import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import {
  isExecutionJson,
  judgeExecutionObservation,
  ProjectSymbolResolutionError,
  type SectionExecutionRule,
} from '@sistemazero/core/learning'
import { StudioPythonBindingsSchema } from '@sistemazero/core/studio/python-bindings'
import { prepareStudioPythonNamespace } from '@sistemazero/core/studio/python-namespace'
import { StudioPythonSdkNamespaceRequiredError } from '@sistemazero/core/studio/python-namespace-demand'
import { StudioPythonNamespaceSdkSchema } from '@sistemazero/core/studio/python-namespace-sdk'
import { z } from 'zod'

assert.equal(process.env.GITHUB_ACTIONS, 'true', 'Heavy native fixture proof runs in GitHub only.')
const storage = z.strictObject({
  module: z.string(),
  file: z.string().nullable(),
  name: z.string(),
})
const identity = z.strictObject({
  kind: z.enum(['declaration', 'module', 'external', 'unknown']),
  module: z.string().optional(),
  file: z.string().optional(),
  name: z.string().optional(),
  event: z.number().optional(),
})
const schema = z.array(
  z.strictObject({
    id: z.string(),
    input: z.strictObject({
      revision: z.string(),
      runtimeManifestSha256: z.string(),
      compilerFeatures: z.array(z.string()),
      entrypoint: z.string(),
      files: z.array(
        z.strictObject({ path: z.string(), bindings: StudioPythonBindingsSchema.optional() }),
      ),
      directories: z.array(z.string()),
      sdk: StudioPythonNamespaceSdkSchema,
    }),
    analysisError: z.boolean(),
    probes: z.array(
      z.strictObject({
        module: z.string(),
        path: z.array(z.string()),
        status: z.enum(['candidate', 'missing-declaration', 'unresolved']),
        storage: storage.optional(),
        origin: identity.optional(),
        args: z.array(z.unknown()).optional(),
        observed: z.unknown().optional(),
        answer: z.unknown().optional(),
        passed: z.boolean().optional(),
      }),
    ),
    observations: z
      .strictObject({
        startupError: z.string().optional(),
        results: z.array(
          z.strictObject({
            found: z.boolean(),
            storage: storage.optional(),
            identity: identity.nullable().optional(),
            value: z.unknown().optional(),
            error: z.string().optional(),
          }),
        ),
      })
      .optional(),
  }),
)
type NativeObservation = NonNullable<
  z.infer<typeof schema>[number]['observations']
>['results'][number]
const source = process.argv[2]
assert(source, 'Usage: verify-python-namespace-projects.ts <native-project-fixtures.json>')
const cases = schema.parse(JSON.parse(await readFile(source, 'utf8')))
assert(cases.length >= 45, 'Multi-file native cases must not be empty or skipped.')
let candidates = 0,
  unresolved = 0,
  executions = 0,
  verdicts = 0,
  rejected = 0
for (const fixture of cases) {
  if (fixture.observations) executions++
  if (fixture.analysisError) {
    assert.throws(
      () => prepareStudioPythonNamespace(fixture.input),
      ProjectSymbolResolutionError,
      fixture.id,
    )
    unresolved++
    continue
  }
  const project = prepareStudioPythonNamespace(fixture.input)
  assert(
    fixture.observations && !fixture.observations.startupError,
    `${fixture.id}: native startup must succeed`,
  )
  assert.equal(fixture.observations.results.length, fixture.probes.length, fixture.id)
  for (const [index, probe] of fixture.probes.entries()) {
    if (probe.status === 'unresolved') {
      assert.throws(() => project.lookup(probe), ProjectSymbolResolutionError, fixture.id)
      unresolved++
      continue
    }
    const target = project.lookup(probe)
    assert.equal(target.status, probe.status, fixture.id)
    const actual: NativeObservation | undefined = fixture.observations.results[index]
    assert(actual, fixture.id)
    if (target.status === 'missing-declaration') {
      assert.equal(actual.found, false, fixture.id)
      continue
    }
    candidates++
    assert.equal(actual.found, true, fixture.id)
    const actualStorage = {
      module: target.storage.module,
      file: target.storage.file,
      name: target.storage.name,
    }
    assert.deepEqual(actualStorage, actual.storage, fixture.id)
    if (probe.storage) assert.deepEqual(actualStorage, probe.storage, fixture.id)
    if (target.storage.binding !== null) {
      const file = fixture.input.files.find((file) => file.path === target.storage.file)
      assert(
        file?.bindings?.symbols.some(
          (symbol) =>
            symbol.id === target.storage.binding &&
            symbol.scope === 's0' &&
            symbol.name === target.storage.name,
        ),
        fixture.id,
      )
    }
    if (probe.origin) {
      assert.deepEqual(
        Object.fromEntries(
          Object.keys(probe.origin).map((key) => [key, Reflect.get(target.value, key)]),
        ),
        probe.origin,
        fixture.id,
      )
    }
    // CPython function/module metadata corroborates the proposed provenance;
    // primitive values have no such origin and are NEVER inferred from syntax.
    if (actual.identity && target.value.kind !== 'unknown') {
      assert.deepEqual(
        Object.fromEntries(
          Object.keys(actual.identity).map((key) => [key, Reflect.get(target.value, key)]),
        ),
        actual.identity,
        fixture.id,
      )
    }
    if (Object.hasOwn(probe, 'observed')) {
      assert.deepEqual(actual.value, probe.observed, fixture.id)
      const answer = Object.hasOwn(probe, 'answer') ? probe.answer : probe.observed
      assert(isExecutionJson(answer) && isExecutionJson(actual.value), fixture.id)
      const args = probe.args?.map((value) => {
        assert(isExecutionJson(value))
        return value
      })
      let rule: SectionExecutionRule
      if (args) {
        rule = {
          type: 'functionReturns',
          name: target.storage.name,
          cases: [{ args, expected: answer }],
        }
      } else {
        assert(
          typeof answer === 'string' || typeof answer === 'number' || typeof answer === 'boolean',
          'Behavior fixtures require a scalar answer; JSON functions use functionReturns.',
        )
        rule = {
          type: 'behavior',
          steps: [],
          expect: {
            target: { kind: 'value', path: probe.path.join('.') },
            compare: 'equals',
            value: answer,
          },
        }
      }
      const verdict = judgeExecutionObservation(
        rule,
        args
          ? { id: fixture.id, type: 'functionReturns', cases: [{ ok: true, value: actual.value }] }
          : { id: fixture.id, type: 'behavior', final: { found: true, value: actual.value } },
      )
      assert.equal(verdict.passed, probe.passed ?? true, fixture.id)
      verdicts++
      if (!verdict.passed) rejected++
    }
    // Detached outputs cannot modify subsequent lookups or the projected graph.
    const before = JSON.stringify(target)
    target.access.path.length = 0
    target.storage.name = 'modified'
    Reflect.set(target.value, 'module', 'modified')
    assert.equal(JSON.stringify(project.lookup(probe)), before, fixture.id)
  }
}
assert(
  executions >= 45 && candidates >= 40 && verdicts >= 30 && unresolved >= 8 && rejected >= 2,
  'Positive, technical, and wrong-result controls are all required.',
)
console.log(
  JSON.stringify({
    verified: true,
    nativeProjects: cases.length,
    actualIsolatedLearnerExecutions: executions,
    candidates,
    technicalCases: unresolved,
    canonicalHostVerdicts: verdicts,
    rejectedWrongResults: rejected,
  }),
)

// Same compiler-produced graphs and native observations above; only the closed
// fixture SDK inventory is withheld here to qualify the host demand protocol.
// This is not a substitute for the real SDK curator image proof.
const demands = [
  ['later-sdk-regular-package-wins-own-namespace-portion', 'atlas'],
  ['namespace-portions-merge', 'atlas'],
  ['sdk-star-explicit-contract', 'atlas'],
  ['explicit-empty-directory-is-namespace', 'empty'],
]
for (const [id, module] of demands) {
  const fixture = cases.find((item) => item.id === id)
  assert(fixture, id)
  const withheld = {
    ...fixture.input.sdk,
    modules: [],
    mainGlobals: [],
    builtins: [],
    cacheAliases: [],
  }
  assert.throws(
    () => prepareStudioPythonNamespace({ ...fixture.input, sdk: withheld, discoverSdk: true }),
    (error: unknown) =>
      error instanceof StudioPythonSdkNamespaceRequiredError && error.module === module,
    id,
  )
}
const ownOnly = [
  'sdk-path-module-loses-to-own-module',
  'public-child-binding-prevents-extra-import',
  'unused-old-evidence-does-not-veto',
  'same-file-main-and-imported-instance',
]
for (const id of ownOnly) {
  const fixture = cases.find((item) => item.id === id)
  assert(fixture, id)
  const project = prepareStudioPythonNamespace({ ...fixture.input, discoverSdk: true })
  for (const probe of fixture.probes) assert.equal(project.lookup(probe).status, probe.status, id)
}
console.log(
  JSON.stringify({
    nativeGraphSdkDiscoveryProtocol: true,
    explicitSdkDemands: demands.length,
    ownModuleControls: ownOnly.length,
  }),
)
