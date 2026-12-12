import { expect, test } from 'bun:test'
import {
  readStudioPythonMissionFrameObservation,
  readStudioPythonMissionProbe,
  type StudioPythonMissionObservation,
  verifyStudioPythonMissionObservation,
} from './python-mission-observation'
import { StudioPythonModuleAddressSchema } from './python-module-probe'

const address = () => ({
  path: ['box', 'score'],
  modules: [
    { name: '__main__', file: 'src/main.py', sha256: 'a'.repeat(64) },
    { name: 'helper', file: 'src/helper.py', sha256: 'b'.repeat(64) },
  ],
})

test('module probes detach addresses and reject author answers, malformed paths and mismatched depth', () => {
  const source = { type: 'projectValue', address: address() }
  const probe = readStudioPythonMissionProbe(source)
  source.address.path[0] = 'changed'
  expect(probe.type === 'projectValue' && probe.address.path[0]).toBe('box')
  expect(() => readStudioPythonMissionProbe({ ...source, expected: 7 })).toThrow()
  for (const invalid of [
    { ...address(), path: ['box'] },
    { ...address(), path: ['box', '__import__("evil")'] },
    { ...address(), path: ['box', 'ｓcore'] },
    { ...address(), modules: [{ name: '__main__', file: '../main.py', sha256: 'a'.repeat(64) }] },
  ])
    expect(StudioPythonModuleAddressSchema.safeParse(invalid).success).toBe(false)
})

test('host verifies complete module address, source hashes and instance count', () => {
  const probe = readStudioPythonMissionProbe({ type: 'projectValue', address: address() })
  const report: Extract<StudioPythonMissionObservation, { type: 'projectValue' }> = {
    type: 'projectValue',
    address: address(),
    instances: [1, 2],
    observed: { found: true, value: 7 },
  }
  expect(verifyStudioPythonMissionObservation(report, probe)).toEqual(report)
  expect(() => verifyStudioPythonMissionObservation({ ...report, instances: [1] }, probe)).toThrow()
  const changed = address()
  changed.modules[1] = { name: 'helper', file: 'src/helper.py', sha256: 'c'.repeat(64) }
  expect(() =>
    verifyStudioPythonMissionObservation({ ...report, address: changed }, probe),
  ).toThrow()
  expect(() =>
    verifyStudioPythonMissionObservation({ ...report, instances: [1, 513] }, probe),
  ).toThrow()
})

test('function probes preserve cases and cannot cross into legacy reports or another objective', () => {
  const probe = readStudioPythonMissionProbe({
    type: 'projectFunctionReturns',
    id: 'sum',
    address: address(),
    args: [[2, 3]],
  })
  const report: Extract<StudioPythonMissionObservation, { type: 'projectFunctionReturns' }> = {
    type: 'projectFunctionReturns',
    id: 'sum',
    address: address(),
    instances: [1, 2],
    cases: [{ ok: true, value: 5 }],
  }
  expect(verifyStudioPythonMissionObservation(report, probe)).toEqual(report)
  for (const changed of [
    { ...report, type: 'functionReturns' },
    { ...report, id: 'other' },
    { ...report, cases: [] },
    { ...report, cases: [{ ok: true }] },
  ])
    expect(() => verifyStudioPythonMissionObservation(changed, probe)).toThrow()
})

test('missing final storage is an observation with verified owners, not a fabricated identity', () => {
  const probe = readStudioPythonMissionProbe({ type: 'projectValue', address: address() })
  expect(
    verifyStudioPythonMissionObservation(
      { type: 'projectValue', address: address(), instances: [1, 2], observed: { found: false } },
      probe,
    ),
  ).toMatchObject({ observed: { found: false } })
  expect(() =>
    verifyStudioPythonMissionObservation(
      { type: 'projectValue', address: address(), instances: [], observed: { found: false } },
      probe,
    ),
  ).toThrow()
})

test('sprite handles are bound to the full own-module address and never accepted as scalar or legacy evidence', () => {
  const probe = readStudioPythonMissionProbe({ type: 'projectSprite', address: address() })
  const report = {
    type: 'projectSprite',
    address: address(),
    instances: [1, 2],
    observed: { found: true, objectId: 7 },
  }
  expect(verifyStudioPythonMissionObservation(report, probe)).toHaveProperty('observed.objectId', 7)
  expect(verifyStudioPythonMissionObservation(report, probe)).toHaveProperty(
    'type',
    'projectSprite',
  )
  for (const changed of [
    { ...report, type: 'sprite' },
    { ...report, instances: [1] },
    { ...report, observed: { found: true } },
    { ...report, observed: { found: false, objectId: 7 } },
    { ...report, address: { ...address(), path: ['other', 'score'] } },
  ])
    expect(() => verifyStudioPythonMissionObservation(changed, probe)).toThrow()
})

test('project sprite frames explicitly distinguish a presented pose from no graphic evidence', () => {
  const observation = {
    type: 'projectSprite',
    address: address(),
    instances: [1, 2],
    observed: { found: true, objectId: 7 },
  }
  const pose = { x: 12, y: -4, frame: 3, generation: 1, errors: 0, paused: false }
  expect(readStudioPythonMissionFrameObservation({ observation, pose })).toMatchObject({ pose })
  expect(readStudioPythonMissionFrameObservation({ observation, pose: null }).pose).toBeNull()
  expect(() => readStudioPythonMissionFrameObservation({ observation })).toThrow()
  expect(() =>
    readStudioPythonMissionFrameObservation({
      observation: { ...observation, observed: { found: false } },
      pose,
    }),
  ).toThrow()
})

test('only sprite observations carry graphical poses, preserving legacy sprite responses', () => {
  const pose = { x: 1, y: 2, frame: 3, generation: 1, errors: 0, paused: false }
  const value = { type: 'value' as const, observed: { found: true, value: 7 } }
  for (const graphical of [pose, null])
    expect(() =>
      readStudioPythonMissionFrameObservation({ observation: value, pose: graphical }),
    ).toThrow()
  expect(readStudioPythonMissionFrameObservation({ observation: value })).toEqual({
    observation: value,
  })
  expect(
    readStudioPythonMissionFrameObservation({
      observation: { type: 'sprite', observed: { found: true, objectId: 7 } },
    }),
  ).not.toHaveProperty('pose')
})
