import { describe, expect, test } from 'bun:test'
import {
  LIVE_RECORDING_PURGE_RETRY_BASE_MS,
  LIVE_RECORDING_PURGE_RETRY_MAX_MS,
  type LiveOccurrence,
  liveRecordingPurgeBackoffMs,
  liveRecordingPurgeComplete,
  liveRecordingPurgeDue,
  liveRecordingPurgeFailure,
  liveRecordingPurgeStart,
  liveRecordingRetentionEnded,
  liveRecordingStoragePrefix,
} from '../src/live'

type Recording = LiveOccurrence['recording']
const NOW = Date.parse('2026-12-20T12:00:00.000Z')
const recording = (overrides: Partial<Recording> = {}): Recording => ({
  state: 'ready',
  published: true,
  version: 1,
  storageKey: 'live/recordings/00000000-0000-4000-8000-000000000001/j/1/replay.mp4',
  retainUntil: '2026-12-19T12:00:00.000Z',
  ...overrides,
})

describe('remoção da gravação depois do prazo', () => {
  test('vence só com prazo passado; gravação sem prazo (antes da política) nunca vence', () => {
    expect(liveRecordingRetentionEnded(recording(), NOW)).toBe(true)
    expect(
      liveRecordingRetentionEnded(recording({ retainUntil: '2026-12-21T00:00:00.000Z' }), NOW),
    ).toBe(false)
    expect(liveRecordingRetentionEnded(recording({ retainUntil: null }), NOW)).toBe(false)
    expect(liveRecordingRetentionEnded(recording({ retainUntil: undefined }), NOW)).toBe(false)
  })

  test('devida: vencida, não apagada e fora da espera de uma falha', () => {
    expect(liveRecordingPurgeDue(recording(), NOW)).toBe(true)
    expect(liveRecordingPurgeDue(recording({ state: 'purged' }), NOW)).toBe(false)
    const waiting = liveRecordingPurgeFailure(liveRecordingPurgeStart(recording()), 'x', NOW)
    expect(liveRecordingPurgeDue(recording({ purge: waiting }), NOW)).toBe(false)
    expect(
      liveRecordingPurgeDue(
        recording({ purge: waiting }),
        NOW + LIVE_RECORDING_PURGE_RETRY_BASE_MS,
      ),
    ).toBe(true)
  })

  test('o Vimeo só fica pendente quando houve vídeo publicado', () => {
    expect(liveRecordingPurgeStart(recording()).vimeo).toBe('none')
    const withVideo = recording({
      vimeo: {
        videoId: '123',
        embedUrl: 'https://player.vimeo.com/video/123?h=a',
        status: 'ready',
      },
    })
    const start = liveRecordingPurgeStart(withVideo)
    expect(start).toMatchObject({ storage: 'pending', vimeo: 'pending', attempts: 0 })
    expect(liveRecordingPurgeComplete({ ...start, storage: 'done' })).toBe(false)
    expect(liveRecordingPurgeComplete({ ...start, storage: 'done', vimeo: 'done' })).toBe(true)
  })

  test('a falha espaça as tentativas (dobra até o teto) e nunca desiste', () => {
    expect(liveRecordingPurgeBackoffMs(1)).toBe(LIVE_RECORDING_PURGE_RETRY_BASE_MS)
    expect(liveRecordingPurgeBackoffMs(2)).toBe(2 * LIVE_RECORDING_PURGE_RETRY_BASE_MS)
    expect(liveRecordingPurgeBackoffMs(500)).toBe(LIVE_RECORDING_PURGE_RETRY_MAX_MS)
    let purge = liveRecordingPurgeStart(recording())
    for (let i = 0; i < 30; i++) purge = liveRecordingPurgeFailure(purge, `falha\n${i}`, NOW)
    expect(purge.attempts).toBe(30)
    expect(purge.lastError).toBe('falha 29')
    expect(Date.parse(purge.nextAttemptAt!)).toBe(NOW + LIVE_RECORDING_PURGE_RETRY_MAX_MS)
    expect(liveRecordingPurgeFailure(purge, 'a'.repeat(900), NOW).lastError).toHaveLength(300)
  })

  test('o prefixo cobre todos os jobs do encontro e recusa id torto', () => {
    expect(liveRecordingStoragePrefix('00000000-0000-4000-8000-000000000001')).toBe(
      'live/recordings/00000000-0000-4000-8000-000000000001/',
    )
    expect(() => liveRecordingStoragePrefix('../x')).toThrow(RangeError)
  })
})
