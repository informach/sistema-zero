import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  captureLessonPythonObjectiveReferences,
  capturePythonObjectiveReferences,
} from '../../src/application/studio/python-objective-references'
import type { LessonObjectiveReferenceReader } from '../../src/domain/ports/lesson-objective-reference-reader.port'
import {
  type PythonCheckOwner,
  pythonCheckOwnerSha256,
} from '../../src/domain/studio/python-check-owner'
import { authoringFixture } from '../fakes/studio-authoring-policy'

async function fixture(owner: PythonCheckOwner = { userId: 'learner', accountId: 'family' }) {
  const { project } = await authoringFixture('python', 'pro')
  if (project.programmingLanguage !== 'python' || project.kind !== 'pro')
    throw new Error('Expected Python Pro')
  project.python.entrypoint = 'main.py'
  project.tree = {
    'main.py': { kind: 'file', content: 'ready=False\n' },
    'requirements.txt': { kind: 'file', content: '' },
  }
  const scope = {
    lessonId: randomUUID(),
    blockId: randomUUID(),
    sectionId: randomUUID(),
    contentRevision: 'a'.repeat(32),
    structureRevision: 'b'.repeat(32),
  }
  let current = true,
    allowed = true,
    reads = 0,
    fences = 0
  let selected: { registry: unknown } | null = { registry: undefined }
  const reader: LessonObjectiveReferenceReader = {
    async read(input) {
      reads++
      expect(input).toEqual({
        lessonId: scope.lessonId,
        blockId: scope.blockId,
        sectionId: scope.sectionId,
        contentRevision: scope.contentRevision,
      })
      return selected ? { ...selected, referenceRevision: 'private-v1' } : null
    },
    async isCurrent() {
      fences++
      return current
    },
  }
  const input = {
    ...owner,
    ...scope,
    reader,
    initialProject: project,
    signal: new AbortController().signal,
    async assertContext() {
      if (!allowed) throw new Error('withdrawn lesson authority')
    },
  }
  const entryId = randomUUID(),
    solutionId = randomUUID()
  const registry = {
    version: 1,
    examples: {
      [entryId]: { ...structuredClone(project), name: 'Private entry' },
      [solutionId]: { ...structuredClone(project), name: 'Private solution' },
    },
    sections: { [scope.sectionId]: { entryExampleId: entryId, solutionExampleId: solutionId } },
  }
  return {
    input,
    project,
    registry,
    entryId,
    solutionId,
    setSelected(value: typeof selected) {
      selected = value
    },
    withdraw() {
      allowed = false
    },
    archive() {
      current = false
    },
    counts: () => ({ reads, fences }),
  }
}
test('lesson Python references use only the pinned section association and preserve independent snapshots', async () => {
  const f = await fixture()
  f.setSelected({ registry: f.registry })
  const lease = await captureLessonPythonObjectiveReferences(f.input)
  f.registry.examples[f.entryId]!.name = 'caller edit'
  const projects = await lease.read(f.input.signal)
  expect(projects.initial?.name).toBe('Private entry')
  expect(projects.solution?.name).toBe('Private solution')
  projects.initial!.name = 'consumer edit'
  expect((await lease.read(f.input.signal)).initial?.name).toBe('Private entry')
  await lease.assertCurrent(f.input.signal)
  expect(f.counts().reads).toBe(1)
  expect(f.counts().fences).toBeGreaterThan(1)
})

test('school references retain profile ownership and current authority without a fabricated family account', async () => {
  const owner = { userId: 'school-profile', accountId: null }
  const f = await fixture(owner)
  f.setSelected({ registry: f.registry })
  const lease = await captureLessonPythonObjectiveReferences(f.input)
  expect(lease.ownerSha256).toBe(pythonCheckOwnerSha256(owner))
  expect((await lease.read(f.input.signal)).solution?.name).toBe('Private solution')
  f.withdraw()
  await expect(lease.read(f.input.signal)).rejects.toThrow('withdrawn lesson authority')
  await expect(lease.assertCurrent(f.input.signal)).rejects.toThrow('withdrawn lesson authority')
  expect(f.counts().reads).toBe(1)
})

test('an omitted school account state fails before private lesson reading or authorization', async () => {
  const f = await fixture({ userId: 'school-profile', accountId: null })
  let authorizations = 0
  await expect(
    Reflect.apply(captureLessonPythonObjectiveReferences, undefined, [
      {
        ...f.input,
        accountId: undefined,
        async assertContext() {
          authorizations++
        },
      },
    ]),
  ).rejects.toThrow('verificação Python está indisponível')
  expect(f.counts().reads).toBe(0)
  expect(authorizations).toBe(0)
})
test('absence or an intentionally unassociated section uses the captured initial project without importing another solution', async () => {
  for (const registry of [undefined, { version: 1, examples: {}, sections: {} }]) {
    const f = await fixture()
    f.setSelected({ registry })
    const pending = captureLessonPythonObjectiveReferences(f.input)
    f.project.tree['main.py'] = { kind: 'file', content: 'caller changed source' }
    const projects = await (await pending).read(f.input.signal)
    expect(projects.initial?.kind === 'pro' && projects.initial.tree['main.py']).toEqual({
      kind: 'file',
      content: 'ready=False\n',
    })
    expect(projects.solution).toBeUndefined()
  }
})
test('missing revision, dangling references and invalid registry never fall back to the initial project', async () => {
  for (const value of [
    null,
    { registry: null },
    { registry: { version: 2, examples: {}, sections: {} } },
    {
      registry: {
        version: 1,
        examples: {},
        sections: { invalid: { solutionExampleId: randomUUID() } },
      },
    },
  ]) {
    const f = await fixture()
    f.setSelected(value)
    await expect(captureLessonPythonObjectiveReferences(f.input)).rejects.toThrow()
  }
})
test('authorization precedes private reading and withdrawal/archival invalidates an existing lease', async () => {
  const denied = await fixture()
  denied.withdraw()
  await expect(captureLessonPythonObjectiveReferences(denied.input)).rejects.toThrow('withdrawn')
  expect(denied.counts().reads).toBe(0)
  for (const event of ['withdraw', 'archive'] as const) {
    const f = await fixture()
    const lease = await captureLessonPythonObjectiveReferences(f.input)
    f[event]()
    await expect(lease.read(f.input.signal)).rejects.toThrow()
    await expect(lease.assertCurrent(f.input.signal)).rejects.toThrow()
    expect(f.counts().reads).toBe(1)
  }
})
test('private models in another language are technical failures, without falling back or exposing their contents', async () => {
  const f = await fixture()
  const js = (await authoringFixture('javascript', 'pro')).project
  js.name = 'PRIVATE MODEL MARKER'
  f.setSelected({
    registry: { ...f.registry, examples: { ...f.registry.examples, [f.solutionId]: js } },
  })
  await expect(captureLessonPythonObjectiveReferences(f.input)).rejects.toThrow(
    'verificação Python está indisponível',
  )
})
test('generic destination leases bind kind/id/revision and respect abort without delivering late private projects', async () => {
  const f = await fixture(),
    entered = Promise.withResolvers<void>(),
    release = Promise.withResolvers<void>()
  const lease = capturePythonObjectiveReferences({
    userId: 'learner',
    accountId: 'family',
    identity: { version: 1, kind: 'library', id: 'activity/variant', revision: 'c'.repeat(64) },
    solution: f.project,
    async assertCurrent() {
      entered.resolve()
      await release.promise
    },
  })
  const controller = new AbortController(),
    pending = lease.read(controller.signal)
  await entered.promise
  controller.abort()
  await expect(pending).rejects.toThrow()
  release.resolve()
  expect(lease.identity.kind).toBe('library')
})

test('a changed structure or workspace invalidates the lease even when block content revision is still current', async () => {
  const f = await fixture()
  let structureCurrent = true
  const original = f.input.assertContext
  const input = {
    ...f.input,
    async assertContext(
      signal: AbortSignal,
      expected: Readonly<
        import('../../src/application/studio/python-objective-references').LessonPythonObjectiveContext
      >,
    ) {
      signal.throwIfAborted()
      expect(expected.structureRevision).toBe(f.input.structureRevision)
      expect(expected.sectionId).toBe(f.input.sectionId)
      await original()
      if (!structureCurrent) throw new Error('structure revision changed')
    },
  }
  const lease = await captureLessonPythonObjectiveReferences(input)
  structureCurrent = false
  await expect(lease.assertCurrent(input.signal)).rejects.toThrow('structure revision changed')
  expect(f.counts().reads).toBe(1)
})
