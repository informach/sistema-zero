import { describe, expect, test } from 'bun:test'
import type { PlayerInput } from '@sistemazero/core/multiplayer'
import fixture from '../../../../../multiplayer-sim/tests/fixtures/2d-race.json'
import {
  createGame2dWindow,
  FAMILY_GAME_SCRIPT,
  type Game2dWindow,
} from '../../../../tests/multiplayer/game2dWindow'
import type { GameTwoDSprite } from '../../game-2d/runtimeContract'
import {
  type AuthorizedEntityView,
  PresentationError,
  type RuntimeLifecycleEvent,
} from '../adapter-runtime-contract'
import { simulatorControls } from '../simulator/rulesControls'

const GAME_2D_PRESENTATION = {
  engineId: 'game-2d',
  dimension: '2d',
  unitsPerKernelUnit: 12,
  verticalAxis: 'y-down',
  origin: 'stage-center',
} as const

import { createGame2dRuntimeBridge, type Game2dReplicaAppearance } from './game2dRuntimeBridge'

const APPEARANCE: Game2dReplicaAppearance[] = [
  { w: 16, h: 16, color: '#38bdf8', ownColor: '#facc15' },
  { w: 10, h: 10, color: '#fbbf24', hiddenWhen: 'field.taken' },
  { w: 4, h: 4, color: '#f472b6' },
  { w: 400, h: 4, color: '#334155' },
  { w: 10, h: 10, color: '#a3e635' },
]

function setup(
  window: Game2dWindow = createGame2dWindow(FAMILY_GAME_SCRIPT),
  touch?: {
    subscribeControls(
      listener: (event: { control: 'left' | 'right' | 'up' | 'primary'; pressed: boolean }) => void,
    ): () => void
  },
) {
  const created: GameTwoDSprite[] = []
  const destroyed = new Set<GameTwoDSprite>()
  const drawn: GameTwoDSprite[] = []
  const api = {
    ...window.api,
    drawSprite: (context: Parameters<typeof window.api.drawSprite>[0], sprite: GameTwoDSprite) => {
      drawn.push(sprite)
      window.api.drawSprite(context, sprite)
    },
    createSprite: (options?: Parameters<typeof window.api.createSprite>[0]) => {
      const sprite = window.api.createSprite(options)
      created.push(sprite)
      return sprite
    },
    destroySprite: (sprite: GameTwoDSprite) => {
      destroyed.add(sprite)
      window.api.destroySprite(sprite)
    },
  }
  const bridge = createGame2dRuntimeBridge({
    api,
    events: { ...window.events, ...touch },
    context: () => window.context,
    appearance: APPEARANCE,
    descriptor: GAME_2D_PRESENTATION,
    controls: simulatorControls(fixture),
  })
  const live = () => created.filter((sprite) => !destroyed.has(sprite))
  return { window, bridge, created, live, drawn }
}

const score = (value: number) => ({
  effectId: `3:public:${value}`,
  tick: 3,
  seatEpoch: null,
  recipient: null,
  kind: 'score' as const,
  subjectId: 'family',
  entityId: null,
  entityGeneration: null,
  value,
})

test('touch intents combine with physical keys, release on stop and detach with the bridge', () => {
  type Control = { control: 'left' | 'right' | 'up' | 'primary'; pressed: boolean }
  let receive: ((event: Control) => void) | null = null
  const { bridge, window } = setup(undefined, {
    subscribeControls(listener) {
      receive = listener
      return () => {
        receive = null
      }
    },
  })
  const inputs: PlayerInput[] = []
  bridge.subscribeInput((input) => inputs.push(input))
  function press(control: Control['control'], pressed: boolean) {
    if (!receive) throw new Error('Touch source not subscribed')
    receive({ control, pressed })
  }
  try {
    press('right', true)
    window.key('d', 'keydown')
    press('up', true)
    press('right', false)
    window.key('d', 'keyup')
    press('primary', true)
    press('primary', true)
    press('primary', false)
    bridge.stop()
    press('left', true)
    bridge.resume()
    press('left', true)
    press('left', false)
    expect(inputs.map(({ action, values }) => [action, values])).toEqual([
      ['move', [1, 0]],
      ['move', [1, 1]],
      ['move', [0, 1]],
      ['fire', []],
      ['move', [0, 0]],
      ['move', [-1, 0]],
      ['move', [0, 0]],
    ])
  } finally {
    bridge.dispose()
  }
  expect(receive === null).toBe(true)
})

const view = (entityId: number, overrides: Partial<AuthorizedEntityView> = {}) =>
  ({
    entityId,
    ownerSlot: 1,
    position: [1, 2, 0],
    rotation: [0, 0, 0, 1],
    presentation: { kind: 0, owned: true },
    ...overrides,
  }) satisfies AuthorizedEntityView

describe('ponte de apresentação do Jogo 2D', () => {
  test('cria, move e remove réplicas no runtime real, convertendo unidades e eixo', () => {
    const { bridge, live, window } = setup()
    const handle = bridge.createReplica(view(1))
    const [sprite] = live()
    // Palco 480×360, origem no centro, 12 px por unidade e y para baixo no canvas.
    expect(sprite!.x).toBe(240 + 12 - 8)
    expect(sprite!.y).toBe(180 - 24 - 8)
    expect(sprite!.color).toBe('#facc15')
    expect(bridge.findBoundEntity(1)).toBe(handle)

    const half = Math.SQRT1_2
    bridge.applyReplica(handle, view(1, { position: [-2, 0, 0], rotation: [0, 0, half, half] }))
    expect(sprite!.x).toBe(240 - 24 - 8)
    // +90° no kernel (anti-horário, y para cima) é -90° no canvas, que tem y para baixo.
    expect(sprite!.angle).toBeCloseTo(-Math.PI / 2, 10)

    window.takeDrawCalls()
    window.frame()
    expect(window.takeDrawCalls()).toBeGreaterThan(0)

    bridge.removeReplica(handle)
    expect(live()).toHaveLength(0)
    expect(bridge.findBoundEntity(1)).toBeNull()
  })

  test('o catálogo recusa chave desconhecida e entidade já ligada', () => {
    const { bridge } = setup()
    expect(() =>
      bridge.createReplica(view(1, { presentation: { kind: 0, imagem: 1 } as never })),
    ).toThrow(PresentationError)
    bridge.createReplica(view(1))
    expect(() => bridge.createReplica(view(1))).toThrow('já tem réplica')
    expect(() => bridge.createReplica(view(2, { presentation: { kind: 9 } }))).toThrow(
      'sem aparência',
    )
  })

  test('esconde a moeda pelo campo público que o kernel decidiu', () => {
    const { bridge, live } = setup()
    const coin = bridge.createReplica(
      view(10, { ownerSlot: null, presentation: { kind: 1, owned: false, 'field.taken': false } }),
    )
    expect(live()[0]!.opacity).toBe(1)
    bridge.applyReplica(
      coin,
      view(10, { ownerSlot: null, presentation: { kind: 1, owned: false, 'field.taken': true } }),
    )
    expect(live()[0]!.opacity).toBe(0)
  })

  test('restart da execução pela prévia invalida handles, mantém o placar e avisa o adaptador', () => {
    const { bridge, live, window } = setup()
    const events: RuntimeLifecycleEvent[] = []
    bridge.subscribeLifecycle((event) => events.push(event))
    const old = bridge.createReplica(view(1))
    bridge.presentEffect(score(1))
    bridge.restart()
    expect(events).toEqual(['restart'])
    expect(live()).toHaveLength(0)
    expect(() => bridge.applyReplica(old, view(1))).toThrow('execução anterior')
    expect(() => bridge.removeReplica(old)).toThrow(PresentationError)

    const fresh = bridge.createReplica(view(1))
    expect(fresh.generation).toBe(old.generation + 1)
    window.takeDrawCalls()
    window.frame()
    // O jogo e o desenho das réplicas (e o placar, que não some no restart) voltaram.
    expect(window.takeDrawCalls()).toBeGreaterThan(0)
    expect(window.global('cenario')).toBeTruthy()
  })

  test('restart do próprio jogo não mexe nas réplicas e o desenho volta na próxima aplicação', () => {
    const { bridge, live, window, drawn } = setup()
    const events: RuntimeLifecycleEvent[] = []
    bridge.subscribeLifecycle((event) => events.push(event))
    const handle = bridge.createReplica(view(1))
    window.api.restart()
    // A partida é do kernel: o bloco "reiniciar" do aluno não derruba as réplicas.
    expect(events).toEqual([])
    expect(live()).toHaveLength(1)
    // Sem aplicação nova, o loop limpo pelo restart não desenha a réplica...
    drawn.length = 0
    window.frame()
    expect(drawn).toEqual([])
    // ...e a próxima aplicação devolve o desenho.
    bridge.applyReplica(handle, view(1, { position: [2, 2, 0] }))
    window.frame()
    expect(drawn).toEqual([live()[0]!])
  })

  test('jogo sem preparação: com a ponte, o restart só avisa, como sem ela', () => {
    const script = `
SZGame2D.setupStage(480, 360, '#11172a');
var ctx = document.getElementById('tela').getContext('2d');
window.cenario = SZGame2D.createSprite({ x: 16, y: 320, w: 64, h: 24, color: '#7c3aed' });
SZGame2D.gameLoop(function () { SZGame2D.clear(); SZGame2D.drawSprite(ctx, window.cenario); }, 'jogo');
`
    const solo = createGame2dWindow(script)
    solo.api.restart()
    const { bridge, window } = setup(createGame2dWindow(script))
    bridge.createReplica(view(1))
    window.api.restart()
    bridge.dispose()
    window.api.restart()
    // Mesmo aviso e o loop do jogo segue vivo, nos dois casos.
    expect(window.errors).toEqual(solo.errors)
    expect(window.errors.join(' ')).toContain('onStart')
    window.takeDrawCalls()
    window.frame()
    expect(window.takeDrawCalls()).toBeGreaterThan(0)
  })

  test('descartar a ponte antiga não apaga o desenho da nova no mesmo runtime', () => {
    const window = createGame2dWindow(FAMILY_GAME_SCRIPT)
    const first = setup(window)
    const second = setup(window)
    first.bridge.createReplica(view(1))
    second.bridge.createReplica(view(2))
    first.bridge.dispose()
    second.drawn.length = 0
    window.frame()
    expect(second.drawn).toEqual([second.live()[0]!])
    second.bridge.dispose()
  })

  test('teclado da janela vira entrada das regras, e solta tudo na perda de foco e na pausa', () => {
    const { bridge, window } = setup()
    const inputs: PlayerInput[] = []
    bridge.subscribeInput((input) => inputs.push(input))
    window.key('ArrowRight', 'keydown')
    window.key('ArrowUp', 'keydown')
    window.key(' ', 'keydown')
    window.fire('blur')
    expect(inputs.map(({ action, values }) => [action, values])).toEqual([
      ['move', [1, 0]],
      ['move', [1, 1]],
      ['fire', []],
      ['move', [0, 0]],
    ])
    expect(inputs.map((input) => input.seq)).toEqual([1, 2, 3, 4])
    window.key('d', 'keydown')
    bridge.stop()
    window.key('ArrowLeft', 'keydown')
    bridge.resume()
    expect(inputs.slice(4).map(({ values }) => values)).toEqual([
      [1, 0],
      [0, 0],
    ])
  })

  test('descarte devolve o runtime como estava: réplicas, loop, listeners e assinaturas', () => {
    const window = createGame2dWindow(FAMILY_GAME_SCRIPT)
    const baseline = window.listenerCount()
    const { bridge, live } = setup(window)
    const events: RuntimeLifecycleEvent[] = []
    bridge.subscribeLifecycle((event) => events.push(event))
    bridge.createReplica(view(1))
    bridge.presentEffect({
      effectId: '3:public:0',
      tick: 3,
      seatEpoch: null,
      recipient: null,
      kind: 'score',
      subjectId: 'family',
      entityId: null,
      entityGeneration: null,
      value: 1,
    })
    expect(window.listenerCount()).toBeGreaterThan(baseline)
    bridge.dispose()
    bridge.dispose()
    expect(events).toEqual(['dispose'])
    expect(live()).toHaveLength(0)
    expect(window.listenerCount()).toBe(baseline)
    expect(() => bridge.createReplica(view(1))).toThrow('descartada')
    // Um restart depois do descarte não ressuscita a ponte nem quebra o jogo individual.
    window.api.restart()
    window.takeDrawCalls()
    window.frame()
    expect(window.takeDrawCalls()).toBeGreaterThan(0)
    expect(window.errors).toEqual([])
  })
})
