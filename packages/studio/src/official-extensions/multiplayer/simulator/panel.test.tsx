import { afterEach, describe, expect, test } from 'bun:test'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { SCENARIOS } from './__tests__/scenarios'
import { PlayerWindow } from './PlayerWindow'
import { MultiplayerSimulatorPanel } from './panel'
import { simulatorCopy, simulatorCopyKeys } from './panelCopy'
import type { LocalRoomClient } from './roomClient'
import type { RoomSnapshot } from './roomProtocol'
import { movementValues, simulatorControls } from './rulesControls'
import {
  type LocalRoomConfig,
  type LocalRoomStats,
  NETWORK_PRESETS,
  type PlayerSlot,
} from './types'

afterEach(cleanup)

const stats = (overrides: Partial<LocalRoomStats>): LocalRoomStats => ({
  status: 'lobby',
  generation: 1,
  tick: 0,
  finished: false,
  winner: null,
  players: [],
  pendingJoins: [],
  liveKernelInstances: 0,
  failure: null,
  queues: {
    inputs: { 1: 0, 2: 0, 3: 0, 4: 0 },
    commands: 0,
    pendingActions: 0,
    downlinkMessages: { 1: 0, 2: 0, 3: 0, 4: 0 },
    downlinkBytes: { 1: 0, 2: 0, 3: 0, 4: 0 },
  },
  network: {
    sent: 0,
    delivered: 0,
    lost: 0,
    duplicated: 0,
    reordered: 0,
    staleInputs: 0,
    refused: 0,
  },
  journal: { frames: 0, truncated: false },
  ...overrides,
})

/** Um cliente de mentira, só para a estrutura do painel (o real é testado com o kernel). */
function fakeClient() {
  const players = new Set<PlayerSlot>()
  const calls: string[] = []
  let listener: ((snapshot: RoomSnapshot | null) => void) | null = null
  let snapshot: RoomSnapshot | null = { stats: stats({}), views: {} }
  const publish = () => {
    snapshot = { stats: stats({ players: [...players].sort() }), views: {} }
    listener?.(snapshot)
  }
  const client: LocalRoomClient = {
    get snapshot() {
      return snapshot
    },
    closed: false,
    async subscribeConfirmations() {
      throw new Error('A fixture de layout não fornece confirmações do kernel.')
    },
    subscribe(next) {
      listener = next
      return () => {
        listener = null
      }
    },
    async join(slot) {
      calls.push(`join:${slot}`)
      players.add(slot as PlayerSlot)
      publish()
    },
    async leave(slot) {
      calls.push(`leave:${slot}`)
      players.delete(slot as PlayerSlot)
      publish()
    },
    start: async () => void calls.push('start'),
    step: async () => undefined,
    pause: async () => void calls.push('pause'),
    resume: async () => void calls.push('resume'),
    reset: async () => void calls.push('reset'),
    dispose: async () => void calls.push('dispose'),
    injectNetwork: async (_profile, slot) => void calls.push(`network:${slot}`),
    sendInput: async () => undefined,
    sendAction: async () => '',
  }
  return { client, calls }
}

const config = { rules: SCENARIOS.cooperation2d.rules } as unknown as LocalRoomConfig

test('falha ao preparar as vagas fecha o cliente já aberto', async () => {
  const { client, calls } = fakeClient()
  client.join = async () => {
    throw new Error('a vaga não pôde ser preparada')
  }
  render(<MultiplayerSimulatorPanel config={config} openRoom={async () => client} />)
  await waitFor(() => expect(screen.getByRole('button', { name: 'Abrir de novo' })).toBeTruthy())
  await waitFor(() => expect(calls).toContain('dispose'))
})

test('o contador de 30 Hz fica fora das regiões de anúncio do leitor de tela', () => {
  render(
    <PlayerWindow
      slot={1}
      focused={true}
      controls={simulatorControls(SCENARIOS.cooperation2d.rules)}
      t={simulatorCopy('pt-BR')}
      view={{
        slot: 1,
        seatEpoch: 1,
        tick: 42,
        connected: true,
        needsResync: false,
        confirmed: null,
        render: null,
        effects: [],
        outcomes: [],
        actions: [],
        network: NETWORK_PRESETS.ideal,
      }}
    />,
  )
  const hasLiveAncestor =
    screen.getByText('Passo 42').closest('[role="status"], [aria-live]') !== null
  expect(hasLiveAncestor).toBe(false)
})

describe('painel de teste do Multiplayer', () => {
  test('mostra que é teste local, os quatro jogadores e troca o controlado por 1 a 4', async () => {
    const { client, calls } = fakeClient()
    render(<MultiplayerSimulatorPanel config={config} openRoom={async () => client} />)
    await waitFor(() => expect(calls.includes('join:2')).toBe(true))
    expect(screen.getByRole('note').textContent).toContain('nada vai para a internet')
    expect(screen.getByRole('note').textContent).toContain('autorização')
    const buttons = [1, 2, 3, 4].map(
      (n) => document.querySelector(`[data-sz-mp-focus="${n}"]`) as HTMLButtonElement,
    )
    // O nome acessível diz quem é e qual está sendo controlado (o símbolo é decorativo).
    expect(buttons[0]!.textContent).toContain('Jogador 1')
    expect(buttons[0]!.textContent).toContain('Você está controlando este jogador')
    expect(buttons[1]!.textContent).not.toContain('Você está controlando')
    expect(buttons.map((button) => button.getAttribute('aria-pressed'))).toEqual([
      'true',
      'false',
      'false',
      'false',
    ])
    const panel = document.querySelector('[data-sz-mp-simulator]')!
    fireEvent.keyDown(panel, { key: '3' })
    expect(buttons[2]!.getAttribute('aria-pressed')).toBe('true')
    expect(
      document.querySelector('[data-sz-mp-controls]')!.getAttribute('data-sz-mp-controls'),
    ).toBe('3')
    // Começar fica liberado com o mínimo (dois jogadores já entraram).
    const start = screen.getByRole('button', { name: 'Começar' }) as HTMLButtonElement
    expect(start.disabled).toBe(false)
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Sair: Jogador 2' }))
    })
    expect(calls).toContain('leave:2')
    expect((screen.getByRole('button', { name: 'Começar' }) as HTMLButtonElement).disabled).toBe(
      true,
    )
    expect(screen.getByText('Precisa de pelo menos 2 jogadores.')).toBeTruthy()
    await act(async () => {
      fireEvent.change(document.querySelector('[data-sz-mp-network="4"]')!, {
        target: { value: 'bad-wifi' },
      })
    })
    expect(calls).toContain('network:4')
  })

  test('sair do painel fecha a sala (o Worker não fica rodando)', async () => {
    const { client, calls } = fakeClient()
    const view = render(<MultiplayerSimulatorPanel config={config} openRoom={async () => client} />)
    await waitFor(() => expect(calls.includes('join:2')).toBe(true))
    view.unmount()
    await waitFor(() => expect(calls.includes('dispose')).toBe(true))
  })

  test('os controles saem das regras: movimento e botões de ação', () => {
    expect(simulatorControls(SCENARIOS.cooperation2d.rules)).toMatchObject({
      dimension: '2d',
      movement: { action: 'move', arity: 2, axes: 2 },
      buttons: ['fire'],
    })
    expect(simulatorControls(SCENARIOS.action3d.rules)).toMatchObject({
      dimension: '3d',
      movement: { action: 'move', arity: 3, axes: 2 },
    })
    expect(simulatorControls(SCENARIOS.hybrid3d.rules).buttons).toEqual(['pass', 'shoot'])
    expect(simulatorControls(SCENARIOS.turns2d.rules).choiceLabel('hand', 'card', 2)).toBe(
      'Carta 3',
    )
    // Para cima na tela: y em 2D; em 3D é ir para a frente (z negativo), com 2 ou 3 eixos.
    const up = { x: 0, y: 1 }
    expect(
      movementValues({ dimension: '2d', movement: { action: 'm', arity: 2, axes: 2 } }, up),
    ).toEqual([0, 1])
    expect(
      movementValues({ dimension: '3d', movement: { action: 'm', arity: 3, axes: 2 } }, up),
    ).toEqual([0, -1, 0])
    expect(
      movementValues({ dimension: '3d', movement: { action: 'm', arity: 3, axes: 3 } }, up),
    ).toEqual([0, 0, -1])
  })

  test('textos nas duas línguas, com as mesmas chaves, sem travessão nem "IA"', () => {
    expect(simulatorCopyKeys('en')).toEqual(simulatorCopyKeys('pt-BR'))
    for (const locale of ['pt-BR', 'en'] as const) {
      const t = simulatorCopy(locale)
      for (const key of simulatorCopyKeys(locale)) {
        const text = t(key as Parameters<typeof t>[0])
        expect(text, key).not.toMatch(/[—–]|\bIA\b|\bAI\b/u)
      }
    }
  })
})
