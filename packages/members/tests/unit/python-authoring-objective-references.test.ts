import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { captureAuthoringPythonObjectiveReferences } from '../../src/application/studio/python-authoring-objective-references'
import { authoringFixture } from '../fakes/studio-authoring-policy'

async function fixture() {
  const { project } = await authoringFixture('python', 'pro')
  const scope = {
    lessonId: randomUUID(),
    blockId: randomUUID(),
    sectionId: randomUUID(),
    draftRevision: randomUUID(),
  }
  const expectedScope = structuredClone(scope)
  const entryId = randomUUID(),
    solutionId = randomUUID(),
    registry = {
      version: 1,
      examples: {
        [entryId]: { ...structuredClone(project), name: 'Private entry' },
        [solutionId]: { ...structuredClone(project), name: 'Private solution' },
      },
      sections: { [scope.sectionId]: { entryExampleId: entryId, solutionExampleId: solutionId } },
    }
  let allowed = true,
    current = true,
    reads = 0
  let selected: { initialProject: unknown; registry: unknown } | null = {
    initialProject: project,
    registry,
  }
  let duringFence = () => {}
  const input = {
    userId: randomUUID(),
    accountId: randomUUID(),
    scope,
    signal: new AbortController().signal,
    reader: {
      async readStudioObjectiveReferences(value: typeof scope) {
        expect(value).toEqual(expectedScope)
        reads++
        return selected
      },
      async isStudioObjectiveReferencesCurrent(value: typeof scope) {
        expect(value).toEqual(expectedScope)
        duringFence()
        return current
      },
    },
    async assertContext(_signal: AbortSignal, value: typeof scope) {
      expect(value).toEqual(expectedScope)
      if (!allowed) throw new Error('author withdrawn')
    },
  }
  return {
    input,
    project,
    registry,
    entryId,
    solutionId,
    reads: () => reads,
    deny() {
      allowed = false
    },
    stale() {
      current = false
    },
    setSelected(value: typeof selected) {
      selected = value
    },
    duringFence(next: typeof duringFence) {
      duringFence = next
    },
  }
}

test('authoring references use this persisted section and detach models before the next asynchronous fence', async () => {
  const f = await fixture()
  f.duringFence(() => {
    const solution = f.registry.examples[f.solutionId]
    if (!solution) throw new Error('Private solution required')
    solution.name = 'mutation while fencing'
  })
  const lease = await captureAuthoringPythonObjectiveReferences(f.input)
  expect(lease.identity.kind).toBe('authoring')
  expect(lease.identity.id).toBe(
    `${f.input.scope.lessonId}/${f.input.scope.blockId}/${f.input.scope.sectionId}`,
  )
  expect((await lease.read(f.input.signal)).solution?.name).toBe('Private solution')
  expect((await lease.read(f.input.signal)).initial?.name).toBe('Private entry')
  expect(f.reads()).toBe(1)
})

test('absent draft examples use its stored initial project without taking a candidate or another section model', async () => {
  const f = await fixture()
  f.setSelected({ initialProject: f.project, registry: undefined })
  const lease = await captureAuthoringPythonObjectiveReferences(f.input)
  expect((await lease.read(f.input.signal)).initial?.id).toBe(f.project.id)
  expect((await lease.read(f.input.signal)).solution).toBeUndefined()
})

test('authoring authorization precedes private reads and a changed draft or withdrawn author invalidates the lease', async () => {
  const denied = await fixture()
  denied.deny()
  await expect(captureAuthoringPythonObjectiveReferences(denied.input)).rejects.toThrow(
    'author withdrawn',
  )
  expect(denied.reads()).toBe(0)
  for (const mode of ['deny', 'stale'] as const) {
    const f = await fixture()
    const lease = await captureAuthoringPythonObjectiveReferences(f.input)
    f[mode]()
    await expect(lease.read(f.input.signal)).rejects.toThrow()
    await expect(lease.assertCurrent(f.input.signal)).rejects.toThrow()
    expect(f.reads()).toBe(1)
  }
})

test('missing or invalid draft associations never use the initial project as a nominal fallback', async () => {
  for (const registry of [null, { version: 2, examples: {}, sections: {} }]) {
    const f = await fixture()
    f.setSelected({ initialProject: f.project, registry })
    await expect(captureAuthoringPythonObjectiveReferences(f.input)).rejects.toThrow()
  }
  const missing = await fixture()
  missing.setSelected(null)
  await expect(captureAuthoringPythonObjectiveReferences(missing.input)).rejects.toThrow()
  const dangling = await fixture()
  dangling.registry.sections[dangling.input.scope.sectionId] = {
    entryExampleId: dangling.entryId,
    solutionExampleId: randomUUID(),
  }
  await expect(captureAuthoringPythonObjectiveReferences(dangling.input)).rejects.toThrow()
})

test('a cancelled authoring request never reads private draft projects', async () => {
  const f = await fixture()
  const controller = new AbortController()
  controller.abort()
  await expect(
    captureAuthoringPythonObjectiveReferences({ ...f.input, signal: controller.signal }),
  ).rejects.toThrow()
  expect(f.reads()).toBe(0)
})

test('authoring scope is detached before the first asynchronous authorization', async () => {
  const f = await fixture()
  const expected = structuredClone(f.input.scope)
  const pending = captureAuthoringPythonObjectiveReferences(f.input)
  f.input.scope.blockId = randomUUID()
  const lease = await pending
  expect(lease.identity.id).toBe(`${expected.lessonId}/${expected.blockId}/${expected.sectionId}`)
  expect((await lease.read(f.input.signal)).solution?.name).toBe('Private solution')
})
