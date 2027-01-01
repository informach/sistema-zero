import { describe, expect, test } from 'bun:test'
import {
  CREATION_SOURCE_PLANNED_PAUSE,
  isPlannedPauseResponse,
  MULTIPLAYER_CAPACITY_PLANNED_PAUSE,
  PLANNED_PAUSE_HEADER,
} from './planned-pause'

describe('pausa planejada (virada, lote V1)', () => {
  const response = (status: number, marker?: string) =>
    new Response(null, {
      status,
      headers: marker === undefined ? {} : { [PLANNED_PAUSE_HEADER]: marker },
    })

  test('só o 503 com um valor conhecido é pausa planejada', () => {
    expect(PLANNED_PAUSE_HEADER).toBe('x-sz-planned-pause')
    expect(isPlannedPauseResponse(response(503, CREATION_SOURCE_PLANNED_PAUSE))).toBe(true)
    expect(isPlannedPauseResponse(response(503))).toBe(false)
    expect(isPlannedPauseResponse(response(503, 'outra-coisa'))).toBe(false)
    expect(isPlannedPauseResponse(response(500, CREATION_SOURCE_PLANNED_PAUSE))).toBe(false)
    expect(isPlannedPauseResponse(response(502, CREATION_SOURCE_PLANNED_PAUSE))).toBe(false)
  })

  test('a pausa da coorte vale apenas para o 503 sinalizado pelo servidor', () => {
    expect(isPlannedPauseResponse(response(503, 'current-cohort'))).toBe(true)
    expect(isPlannedPauseResponse(response(500, 'current-cohort'))).toBe(false)
    expect(isPlannedPauseResponse(response(503, 'current-cohort-other'))).toBe(false)
  })

  test('o histórico protegido do Hub é uma pausa conhecida, sem liberar o relato', () => {
    expect(isPlannedPauseResponse(response(503, 'hub-report-history'))).toBe(true)
    expect(isPlannedPauseResponse(response(500, 'hub-report-history'))).toBe(false)
    expect(isPlannedPauseResponse(response(503, 'HUB-REPORT-HISTORY'))).toBe(false)
  })

  test('a capacidade cheia do Multiplayer é recusa de propósito, não falha do serviço', () => {
    expect(MULTIPLAYER_CAPACITY_PLANNED_PAUSE).toBe('multiplayer-capacity')
    expect(isPlannedPauseResponse(response(503, MULTIPLAYER_CAPACITY_PLANNED_PAUSE))).toBe(true)
    expect(isPlannedPauseResponse(response(500, MULTIPLAYER_CAPACITY_PLANNED_PAUSE))).toBe(false)
  })
})
