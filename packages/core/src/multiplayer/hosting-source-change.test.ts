import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { HostingSourceChangeSchema, hostingSourceIntervalId } from './hosting-source-change'

function fixture() {
  const source = { kind: 'manual' as const, id: `entitlement-admin:${randomUUID()}` }
  return {
    version: 1,
    eventId: randomUUID(),
    source,
    sourceVersion: 7,
    effectiveAt: '2026-11-30T12:00:00Z',
    intervals: [
      {
        sourceId: hostingSourceIntervalId(source),
        sourceVersion: 7,
        startsAt: '2026-11-01T00:00:00Z',
        endsAt: '2026-11-30T12:00:00Z',
        benefits: { singlePlayer: true, multiplayer: false },
      },
    ],
  }
}
test('a complete source retains actual provenance, historical windows and explicit empty snapshots', () => {
  const input = fixture(),
    result = HostingSourceChangeSchema.parse(input)
  expect(result.effectiveAt).toBe('2026-11-30T12:00:00.000Z')
  expect(result.intervals[0]?.sourceId).toBe(`manual:${input.source.id}`)
  input.intervals[0]!.benefits.multiplayer = true
  expect(result.intervals[0]?.benefits.multiplayer).toBe(false)
  expect(
    HostingSourceChangeSchema.parse({ ...input, sourceVersion: 8, intervals: [] }),
  ).toMatchObject({
    sourceVersion: 8,
    intervals: [],
  })
})
test('opaque source identities remain distinct across all authority kinds without fake subscription IDs', () => {
  const ids = new Set<string>()
  for (const kind of ['purchase', 'subscription', 'manual', 'institution-license'] as const)
    ids.add(hostingSourceIntervalId({ kind, id: 'grant:real-owner:part-2' }))
  expect(ids.size).toBe(4)
  expect(hostingSourceIntervalId({ kind: 'manual', id: 'x:y' })).not.toBe(
    hostingSourceIntervalId({ kind: 'manual', id: 'x:y ' }),
  )
})

test('even empty source snapshots reject malformed Unicode and controls without rejecting valid international IDs', () => {
  const f = fixture()
  for (const id of ['bad\u0000id', 'bad\ud800id', 'bad\udc00id'])
    expect(
      HostingSourceChangeSchema.safeParse({ ...f, source: { kind: 'manual', id }, intervals: [] })
        .success,
    ).toBe(false)
  expect(
    HostingSourceChangeSchema.parse({
      ...f,
      source: { kind: 'manual', id: 'licença:👾' },
      intervals: [],
    }).source.id,
  ).toBe('licença:👾')
})
test('mixed source or version, empty benefits and invalid intervals cannot enter a complete snapshot', () => {
  const f = fixture()
  for (const patch of [
    { sourceId: 'subscription:another-source' },
    { sourceVersion: 8 },
    { benefits: { singlePlayer: false, multiplayer: false } },
    { endsAt: '2026-10-01T00:00:00Z' },
  ])
    expect(
      HostingSourceChangeSchema.safeParse({ ...f, intervals: [{ ...f.intervals[0], ...patch }] })
        .success,
    ).toBe(false)
})
test('future formats, uncontrolled fields, unsafe versions, invalid times and overflow fail closed', () => {
  const f = fixture()
  for (const patch of [
    { version: 2 },
    { accountId: randomUUID() },
    { sourceVersion: 0 },
    { sourceVersion: Number.MAX_SAFE_INTEGER + 1 },
    { effectiveAt: '2026-02-30T00:00:00Z' },
    { source: { kind: 'manual', id: 'invalid\u0000id' } },
    { intervals: Array.from({ length: 4097 }, () => f.intervals[0]) },
  ])
    expect(HostingSourceChangeSchema.safeParse({ ...f, ...patch }).success).toBe(false)
})
