import { expect, test } from 'bun:test'
import { readPythonWorkerEvent } from './workerEvents'

test('audio messages carry only a bounded request and request identity', () => {
  const request = JSON.stringify({ version: 1, op: 'stop', id: null })
  expect(
    readPythonWorkerEvent({
      type: 'audio',
      requestId: 'sound-1',
      request,
      url: 'https://evil.test',
    }),
  ).toEqual({ type: 'audio', requestId: 'sound-1', request })
  for (const change of [
    { requestId: 'bad\n' },
    { request: JSON.stringify({ version: 1, op: 'stop', id: null, url: 'https://evil.test' }) },
    { request: ' '.repeat(2049) },
  ])
    expect(
      readPythonWorkerEvent({ type: 'audio', requestId: 'sound-1', request, ...change }),
    ).toBeUndefined()
})

test('graphics bounds reject shared memory, duplicate images and excessive payloads', () => {
  const event = {
    type: 'graphics' as const,
    requestId: 'gfx',
    request: '{}',
    images: [{ id: 1, bytes: new Uint8Array(4) }],
  }
  expect(readPythonWorkerEvent(event)).toEqual(event)
  // Pygame Zero's draw list travels as attachment 0.
  const list = { ...event, images: [{ id: 0, bytes: new Uint8Array(8) }] }
  expect(readPythonWorkerEvent(list)).toEqual(list)
  expect(
    readPythonWorkerEvent({ ...event, images: [{ id: -1, bytes: new Uint8Array(8) }] }),
  ).toBeUndefined()
  expect(readPythonWorkerEvent({ ...event, request: 'x'.repeat(2_000_001) })).toBeUndefined()
  expect(
    readPythonWorkerEvent({ ...event, images: [...event.images, ...event.images] }),
  ).toBeUndefined()
  expect(
    readPythonWorkerEvent({
      ...event,
      images: [{ id: 1, bytes: new Uint8Array(new SharedArrayBuffer(4)) }],
    }),
  ).toBeUndefined()
  expect(
    readPythonWorkerEvent({
      ...event,
      images: [{ id: 1, bytes: new Uint8Array(16 * 1024 * 1024 + 1) }],
    }),
  ).toBeUndefined()
})

test('worker events copy only bounded fields and never forward privileged or unknown data', () => {
  const event = {
    type: 'result',
    requestId: 'run',
    ok: true,
    text: '🐢',
    saveProject: { id: 'other' },
  }
  expect(readPythonWorkerEvent(event)).toEqual({
    type: 'result',
    requestId: 'run',
    ok: true,
    text: '🐢',
  })
  expect(readPythonWorkerEvent({ type: 'fetch', url: 'https://example.com' })).toBeUndefined()
  expect(readPythonWorkerEvent(null)).toBeUndefined()
  expect(readPythonWorkerEvent('ready')).toBeUndefined()
  expect(readPythonWorkerEvent({ ...event, text: '🐢'.repeat(4001) })).toBeUndefined()
  expect(readPythonWorkerEvent({ ...event, requestId: 'x\n' })).toBeUndefined()
})
test('console refuses shape, count and aggregate quotas without traversing excess entries', () => {
  const batch = {
    stream: 'stdout' as const,
    text: 'x'.repeat(8000),
    omittedLines: 0,
    omittedChars: 0,
  }
  const value = { type: 'console', batches: [batch] }
  const parsed = readPythonWorkerEvent(value)
  batch.text = 'changed'
  expect(parsed).toEqual({ type: 'console', batches: [{ ...batch, text: 'x'.repeat(8000) }] })
  expect(readPythonWorkerEvent({ type: 'console', batches: Array(131).fill(null) })).toBeUndefined()
  expect(
    readPythonWorkerEvent({
      type: 'console',
      batches: Array(9).fill({ ...batch, text: 'x'.repeat(8000) }),
    }),
  ).toBeUndefined()
  for (const replacement of [
    { text: 1 },
    { omittedLines: -1 },
    { omittedChars: Infinity },
    { omittedLines: 1 },
    { stream: 'html' },
  ])
    expect(
      readPythonWorkerEvent({ type: 'console', batches: [{ ...batch, ...replacement }] }),
    ).toBeUndefined()
})

test('a saved file carries only a portable path and bounded bytes', () => {
  const bytes = new Uint8Array([1, 2, 3])
  expect(
    readPythonWorkerEvent({ type: 'saved-file', path: 'placar.txt', bytes, extra: 1 }),
  ).toEqual({ type: 'saved-file', path: 'placar.txt', bytes })
  // A deleted file: bytes null, and still only a portable path.
  expect(readPythonWorkerEvent({ type: 'saved-file', path: 'placar.txt', bytes: null })).toEqual({
    type: 'saved-file',
    path: 'placar.txt',
    bytes: null,
  })
  for (const raw of [
    { type: 'saved-file', path: '../placar.txt', bytes: null },
    { type: 'saved-file', path: 'placar.txt' },
    { type: 'saved-file', path: '../placar.txt', bytes },
    { type: 'saved-file', path: 'placar.txt', bytes: [1, 2, 3] },
    { type: 'saved-file', path: 'placar.txt', bytes: new Uint8Array(64 * 1024 + 1) },
  ])
    expect(readPythonWorkerEvent(raw)).toBeUndefined()
})

test('the Multiplayer lifecycle is end-only and cannot carry new authority', () => {
  expect(readPythonWorkerEvent({ type: 'multiplayer-ended' })).toEqual({
    type: 'multiplayer-ended',
  })
  expect(readPythonWorkerEvent({ type: 'multiplayer-ended', port: {} })).toBeUndefined()
  expect(readPythonWorkerEvent({ type: 'multiplayer-ready' })).toBeUndefined()
})

test('an idle callback request carries correlation only, never ports or a readiness grant', () => {
  expect(
    readPythonWorkerEvent({ type: 'multiplayer-idle-request', requestId: 'events-1' }),
  ).toEqual({ type: 'multiplayer-idle-request', requestId: 'events-1' })
  for (const data of [
    { type: 'multiplayer-idle-request' },
    { type: 'multiplayer-idle-request', requestId: 'bad\n' },
    { type: 'multiplayer-idle-request', requestId: 'events-1', accepted: true },
  ])
    expect(readPythonWorkerEvent(data)).toBeUndefined()
})
