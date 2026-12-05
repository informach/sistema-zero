import { expect, test } from 'bun:test'
import {
  isLiveSaveState,
  LIVE_SAVE_STATE_TEACHER_LABELS,
  LIVE_SAVE_STATES,
  LIVE_SAVE_STATUS_TEXT,
  liveReportedSaveState,
} from '../src/live'

const base = { ready: true, recovery: null, error: false } as const

test('cada estado tem frase para a criança e rótulo para a professora', () => {
  for (const state of LIVE_SAVE_STATES) {
    expect(LIVE_SAVE_STATE_TEACHER_LABELS[state]).toBeTruthy()
    if (state !== 'not-open') expect(LIVE_SAVE_STATUS_TEXT[state]).toBeTruthy()
  }
  expect(isLiveSaveState('pending')).toBe(true)
  expect(isLiveSaveState('enviado')).toBe(false)
})

test('pendente, sem conexão e conflito nunca viram "salvo"', () => {
  expect(liveReportedSaveState({ ...base, status: 'saved' })).toBe('saved')
  expect(liveReportedSaveState({ ...base, status: 'pending' })).toBe('pending')
  expect(liveReportedSaveState({ ...base, status: 'offline' })).toBe('offline')
  expect(liveReportedSaveState({ ...base, recovery: 'connection', status: 'saved' })).toBe(
    'offline',
  )
  expect(liveReportedSaveState({ ...base, recovery: 'authorship', status: 'saved' })).toBe(
    'conflict',
  )
  expect(liveReportedSaveState({ ...base, error: true, status: 'saved' })).toBe('pending')
  expect(liveReportedSaveState({ ...base, ready: false, status: 'saved' })).toBe('not-open')
  // A recuperação vale mesmo antes de o editor reabrir.
  expect(
    liveReportedSaveState({ ready: false, recovery: 'authorship', error: false, status: 'saved' }),
  ).toBe('conflict')
})
