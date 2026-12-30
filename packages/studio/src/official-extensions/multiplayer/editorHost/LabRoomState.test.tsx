import { afterEach, describe, expect, test } from 'bun:test'
import { act, cleanup, render, screen } from '@testing-library/react'
import type { RoomSnapshot } from '../simulator/roomProtocol'
import type { LocalRoomStats, PlayerSlot, PlayerViewState } from '../simulator/types'
import { LabRoomState, labRoomLine, labRoomState } from './LabRoomState'

afterEach(cleanup)

type PublicState = NonNullable<PlayerViewState['confirmed']>['publicState']

/** O estado público que a sala manda para uma tela (só os campos que o quadro lê). */
function publicState(overrides: Partial<PublicState>): PublicState {
  return {
    version: 1,
    tick: 12,
    revision: 3,
    phaseId: 'partida',
    mode: 'turn-based',
    currentPlayer: 2,
    globals: [{ fieldId: 'total', value: 3 }],
    entities: [],
    players: [1, 2, 3, 4],
    teams: [{ teamId: 'turma', players: [1, 2, 3, 4], score: 0 }],
    objectives: [],
    round: 1,
    finished: false,
    winner: null,
    phaseStartedTick: 0,
    turnDeadlineTick: 600,
    seatEpochs: [],
    admissionOpen: true,
    roundReady: true,
    hostSlot: null,
    winnerSeatEpoch: null,
    ...overrides,
  } as unknown as PublicState
}

function snapshot(states: Partial<Record<PlayerSlot, PublicState | null>>): RoomSnapshot {
  const views: RoomSnapshot['views'] = {}
  for (const [slot, state] of Object.entries(states))
    views[Number(slot) as PlayerSlot] = {
      slot: Number(slot) as PlayerSlot,
      tick: 14,
      confirmed: state ? { publicState: state, privateState: {} } : null,
      actions: [
        { operationId: 'a', action: 'somar', state: 'refused', code: 'RULES', attempts: 1 },
      ],
    } as unknown as PlayerViewState
  return {
    stats: { tick: 15, finished: false, winner: null, failure: null } as unknown as LocalRoomStats,
    views,
  }
}

describe('O que a sala confirmou (laboratório da equipe)', () => {
  test('fechado, o quadro não desenha nem publica o estado das telas', () => {
    render(<LabRoomState snapshot={snapshot({ 1: publicState({}) })} />)
    expect(screen.getByText('O que a sala confirmou')).toBeTruthy()
    expect(document.querySelector('[data-lab-room-state]') === null).toBe(true)
  })

  test('sem sala (o laboratório parou antes das telas), o quadro não aparece', () => {
    render(<LabRoomState snapshot={null} />)
    expect(screen.queryByText('O que a sala confirmou') === null).toBe(true)
    expect(document.querySelector('[data-lab-room]') === null).toBe(true)
  })

  test('aberto, mostra uma linha por tela e publica o estado que a sala mandou', () => {
    const state = publicState({})
    const room = snapshot({ 1: state, 2: state, 3: state, 4: null })
    render(<LabRoomState snapshot={room} />)
    const details = document.querySelector('details[data-lab-room]') as HTMLDetailsElement
    act(() => {
      details.open = true
      details.dispatchEvent(new Event('toggle'))
    })
    const published = document.querySelector('[data-lab-room-state]')
    const data = JSON.parse(published?.getAttribute('data-lab-room-state') ?? 'null')
    expect(data).toEqual(JSON.parse(JSON.stringify(labRoomState(room))))
    expect(data.tick).toBe(15)
    const actions = [{ action: 'somar', state: 'refused', code: 'RULES' }]
    expect(data.views['1']).toEqual({ tick: 14, state: JSON.parse(JSON.stringify(state)), actions })
    expect(data.views['4']).toEqual({ tick: 14, state: null, actions })
    const lines = [...(published?.querySelectorAll('li') ?? [])].map((item) => item.textContent)
    expect(lines).toHaveLength(4)
    expect(lines[0]).toContain(
      'Passo 14 · Vez do Jogador 2 · valores: total 3 · equipes: turma 0 · Última ação: somar (recusada)',
    )
    expect(lines[3]).toContain('Passo 14 · Ainda sem estado confirmado.')
  })

  test('a linha mostra o fim, o vencedor e as metas', () => {
    expect(
      labRoomLine({
        tick: 40,
        actions: [],
        state: publicState({
          finished: true,
          winner: 3,
          globals: [{ fieldId: 'terminou', value: true }] as PublicState['globals'],
          objectives: [
            { objectiveId: 'meta', progress: 6, completed: true },
          ] as unknown as PublicState['objectives'],
        }),
      }),
    ).toBe(
      'Passo 40 · Jogador 3 venceu · valores: terminou true · equipes: turma 0 · metas: meta 6 ✓',
    )
    expect(
      labRoomLine({ tick: 2, actions: [], state: publicState({ finished: true, winner: null }) }),
    ).toContain('Fim de jogo')
  })
})
