import { expect, test } from 'bun:test'
import { captureMissionPythonObjectiveReferences } from '../../src/application/studio/python-mission-objective-references'
import { pythonCheckOwnerSha256 } from '../../src/domain/studio/python-check-owner'
import { authoringFixture } from '../fakes/studio-authoring-policy'
import { studioObjectiveRequestAuthority } from '../fakes/studio-objective-request-authority'

async function fixture() {
  const f = await authoringFixture('python', 'classic')
  if (f.project.programmingLanguage !== 'python') throw new Error('Python required')
  return {
    userId: 'profile',
    accountId: 'family',
    context: { kind: 'mission' as const, id: crypto.randomUUID(), revision: 3 },
    initial: structuredClone(f.project),
    solution: structuredClone(f.project),
    checks: [
      {
        id: 'loop',
        label: 'Repetir',
        programmingLanguage: 'python' as const,
        profileId: 'python-browser',
        rule: { type: 'usesLoop' as const },
      },
    ],
    authority: studioObjectiveRequestAuthority(),
  }
}

test('mission captures private programs, owner and immutable publisher revision before awaiting authority', async () => {
  const input = await fixture()
  const before = structuredClone({ initial: input.initial, solution: input.solution })
  input.authority = {
    signal: input.authority.signal,
    async assertCurrent() {
      input.solution.name = 'late mutation'
      input.context.revision = 900
      input.checks[0]!.label = 'late criteria'
    },
  }
  const lease = await captureMissionPythonObjectiveReferences(input)
  expect(lease.identity.kind).toBe('mission')
  expect(lease.identity.id).toBe(`arquipelago/${input.context.id}/3`)
  expect(lease.ownerSha256).toBe(pythonCheckOwnerSha256({ userId: 'profile', accountId: 'family' }))
  const read = await lease.read(input.authority.signal)
  expect(read).toEqual(before)
  if (!read.solution) throw new Error('Missing solution')
  read.solution.name = 'caller mutation'
  expect(await lease.read(input.authority.signal)).toEqual(before)
})

test('mission withdrawal and cancellation stop subsequent private reads', async () => {
  const input = await fixture()
  const abort = new AbortController()
  let active = true
  input.authority = {
    signal: abort.signal,
    async assertCurrent(signal) {
      signal.throwIfAborted()
      if (!active) throw new Error('Authority withdrawn')
    },
  }
  const lease = await captureMissionPythonObjectiveReferences(input)
  active = false
  await expect(lease.read(abort.signal)).rejects.toThrow('Authority withdrawn')
  active = true
  abort.abort()
  await expect(lease.read(new AbortController().signal)).rejects.toThrow()
})

test('invalid published model cannot fall back to nominal grading', async () => {
  const input = await fixture()
  await expect(
    captureMissionPythonObjectiveReferences({ ...input, solution: { files: {} } }),
  ).rejects.toThrow()
  await expect(
    captureMissionPythonObjectiveReferences({ ...input, accountId: '' }),
  ).rejects.toThrow()
})

test('criteria and publisher revision are bound to a different lease identity', async () => {
  const input = await fixture()
  const first = await captureMissionPythonObjectiveReferences(input)
  input.context.revision++
  const next = await captureMissionPythonObjectiveReferences(input)
  expect(next.identity.revision).not.toBe(first.identity.revision)
  input.checks[0]!.label = 'Changed rule title'
  const criteria = await captureMissionPythonObjectiveReferences(input)
  expect(criteria.identity.revision).not.toBe(next.identity.revision)
})
