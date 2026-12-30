import { afterAll, describe, expect, test } from 'bun:test'
import type { PlayerInput } from '@sistemazero/core/multiplayer'
import {
  type AuthorizedEntityView,
  PresentationError,
  type RuntimeLifecycleEvent,
} from '../adapter-runtime-contract'
import {
  createGameKitWindow,
  type GameKitWindow,
  restoreGameKitCanvas,
} from './__fixtures__/game2dAdvanced/gameKitWindow'
import { advancedRules } from './__fixtures__/game2dAdvanced/rules'
import { GAME_2D_ADVANCED_PRESENTATION } from './game2dAdvancedPhysics'
import {
  createGame2dAdvancedRuntimeBridge,
  type Game2dAdvancedReplicaAppearance,
  game2dAdvancedControls,
} from './game2dAdvancedRuntimeBridge'

afterAll(restoreGameKitCanvas)

const APPEARANCE: Game2dAdvancedReplicaAppearance[] = [
  { w: 12, h: 15, color: '#38bdf8', ownColor: '#facc15' },
  { w: 28, h: 6, color: '#c7925b' },
  { w: 10, h: 10, color: '#fbbf24', hiddenWhen: 'field.taken' },
]

async function setup(
  window: GameKitWindow = createGameKitWindow(),
  controls = game2dAdvancedControls(advancedRules('competitive-action')),
) {
  const bridge = createGame2dAdvancedRuntimeBridge({
    api: window.api,
    events: window.events,
    appearance: APPEARANCE,
    descriptor: GAME_2D_ADVANCED_PRESENTATION,
    controls,
  })
  await window.run(bridge.projectFactory)
  return { window, bridge }
}

const view = (entityId: number, overrides: Partial<AuthorizedEntityView> = {}) =>
  ({
    entityId,
    ownerSlot: 1,
    position: [1, 2, 0],
    rotation: [0, 0, 0, 1],
    presentation: { kind: 0, owned: true },
    ...overrides,
  }) satisfies AuthorizedEntityView

/** No último quadro só o cenário do jogo individual foi desenhado. */
const onlyScenery = (window: GameKitWindow) =>
  window.drawnCharacters().length === 1 && window.drawnCharacters()[0] === window.global('cenario')

const replicaDrawn = (window: GameKitWindow, entity: object) => {
  window.frame()
  return window.drawnCharacters().filter((character) => character === entity).length
}

describe('ponte de apresentação do Jogo 2D Avançado', () => {
  test('lê das regras a ação de andar e pular e os botões', () => {
    expect(game2dAdvancedControls(advancedRules('competitive-action'))).toEqual({
      movement: { action: 'move' },
      buttons: [],
    })
    expect(game2dAdvancedControls(advancedRules('turn-based')).buttons).toEqual(['pass'])
  })

  test('cria e move a réplica no runtime real, convertendo tiles, eixo e ângulo', async () => {
    const { bridge, window } = await setup()
    const handle = bridge.createReplica(view(1))
    window.frame()
    const character = window.drawnCharacters().find((item) => item.color === '#facc15')!
    // Palco 480×270 do projeto, origem no centro, 16 px por tile e y para baixo no canvas.
    expect(character.x).toBe(240 + 16 - 6)
    expect(character.y).toBe(135 - 32 - 7.5)
    const half = Math.SQRT1_2
    bridge.applyReplica(handle, view(1, { position: [-2, 0, 0], rotation: [0, 0, half, half] }))
    expect(character.x).toBe(240 - 32 - 6)
    // +90° no kernel (anti-horário, y para cima) é -90° no canvas; o motor gira em graus.
    expect(character._angle).toBeCloseTo(-90, 10)
    expect(bridge.findBoundEntity(1)).toBe(handle)
    expect(replicaDrawn(window, character)).toBe(1)
    bridge.removeReplica(handle)
    expect(bridge.findBoundEntity(1)).toBeNull()
    expect(replicaDrawn(window, character)).toBe(0)
  })

  test('o catálogo recusa chave desconhecida, entidade repetida e definição sem aparência', async () => {
    const { bridge } = await setup()
    expect(() =>
      bridge.createReplica(view(1, { presentation: { kind: 0, imagem: 1 } as never })),
    ).toThrow(PresentationError)
    bridge.createReplica(view(1))
    expect(() => bridge.createReplica(view(1))).toThrow('já tem réplica')
    expect(() => bridge.createReplica(view(2, { presentation: { kind: 9 } }))).toThrow(
      'sem aparência',
    )
  })

  test('a moeda some pelo campo público que o kernel decidiu', async () => {
    const { bridge, window } = await setup()
    const coin = bridge.createReplica(
      view(20, { ownerSlot: null, presentation: { kind: 2, owned: false, 'field.taken': false } }),
    )
    window.frame()
    const character = window.drawnCharacters().find((item) => item.color === '#fbbf24')!
    expect(character.opacity).toBe(1)
    bridge.applyReplica(
      coin,
      view(20, { ownerSlot: null, presentation: { kind: 2, owned: false, 'field.taken': true } }),
    )
    expect(character.opacity).toBe(0)
  })

  test('só o gancho atual desenha, mesmo com o projeto reiniciando a fábrica', async () => {
    const { bridge, window } = await setup()
    bridge.createReplica(view(1))
    window.frame()
    const character = window.drawnCharacters().find((item) => item.color === '#facc15')!
    // O próprio projeto reinicia (bloco "jogar de novo"): o reset apaga os ganchos e a fábrica
    // embrulhada pelo anfitrião registra os da ponte de novo. A partida é do kernel: a réplica fica.
    for (let index = 0; index < 5; index++) window.api.restartGame()
    expect(replicaDrawn(window, character)).toBe(1)
    // O cenário do jogo individual voltou e também é desenhado uma vez.
    const cenario = window.global('cenario')
    expect(replicaDrawn(window, cenario as object)).toBe(1)
  })

  test('restart pela prévia invalida handles, mantém o placar e avisa o adaptador', async () => {
    const { bridge, window } = await setup()
    const events: RuntimeLifecycleEvent[] = []
    bridge.subscribeLifecycle((event) => events.push(event))
    const old = bridge.createReplica(view(1))
    bridge.presentEffect({
      effectId: '3:public:0',
      tick: 3,
      seatEpoch: null,
      recipient: null,
      kind: 'score',
      subjectId: 'family',
      entityId: null,
      entityGeneration: null,
      value: 2,
    })
    bridge.restart()
    expect(events).toEqual(['restart'])
    expect(() => bridge.applyReplica(old, view(1))).toThrow('execução anterior')
    const fresh = bridge.createReplica(view(1))
    expect(fresh.generation).toBe(old.generation + 1)
    window.frame()
    expect(window.drawnCharacters().filter((item) => item.color === '#facc15')).toHaveLength(1)
    // O placar sobreviveu ao restart da execução.
    expect(window.hudTexts()).toEqual(['Pontos: 2'])
  })

  test('restart pela prévia sem a fábrica embrulhada ainda desenha, uma vez', async () => {
    const window = createGameKitWindow()
    const bridge = createGame2dAdvancedRuntimeBridge({
      api: window.api,
      events: window.events,
      appearance: APPEARANCE,
      descriptor: GAME_2D_ADVANCED_PRESENTATION,
      controls: game2dAdvancedControls(advancedRules('competitive-action')),
    })
    await window.run() // o anfitrião NÃO embrulhou a fábrica
    for (let index = 0; index < 3; index++) bridge.restart()
    bridge.createReplica(view(1))
    window.frame()
    expect(window.drawnCharacters().filter((item) => item.color === '#facc15')).toHaveLength(1)
  })

  test('a fábrica da criança que lança erro não apaga o desenho da partida', async () => {
    const window = createGameKitWindow()
    const bridge = createGame2dAdvancedRuntimeBridge({
      api: window.api,
      events: window.events,
      appearance: APPEARANCE,
      descriptor: GAME_2D_ADVANCED_PRESENTATION,
      controls: game2dAdvancedControls(advancedRules('competitive-action')),
    })
    const broken = () => {
      window.soloFactory()
      throw new Error('erro no Ao iniciar')
    }
    window.api.runProject(bridge.projectFactory(broken))
    window.api.start()
    await new Promise((done) => setTimeout(done, 0))
    window.api.restartGame()
    bridge.createReplica(view(1))
    window.frame()
    expect(window.drawnCharacters().filter((item) => item.color === '#facc15')).toHaveLength(1)
    expect(window.drawnCharacters().some((item) => item === window.global('cenario'))).toBe(true)
  })

  test('visto de cima (andar em x e y, sem pulo), as quatro setas andam e soltar para', async () => {
    // O "mover com as setas" do motor é de cima (WASD e setas, sem gravidade); as regras com
    // andar `(x: -1..1, y: -1..1)` também andam para cima e para baixo na partida (achado do e2e
    // da MP-51: os exemplos do Jogo 2D Avançado não andavam).
    const axis = { kind: 'number', minimum: -1, maximum: 1 }
    const controls = game2dAdvancedControls({
      actions: [
        {
          id: 'andar',
          trigger: 'input',
          arguments: [
            { id: 'x', valueType: axis },
            { id: 'y', valueType: axis },
          ],
        },
      ],
    })
    expect(controls).toEqual({ movement: { action: 'andar', topDown: true }, buttons: [] })
    const { bridge, window } = await setup(createGameKitWindow(), controls)
    const inputs: PlayerInput[] = []
    bridge.subscribeInput((input) => inputs.push(input))
    window.key('ArrowUp', 'keydown')
    window.key('ArrowRight', 'keydown')
    window.key('ArrowUp', 'keyup')
    window.key(' ', 'keydown')
    window.key('ArrowRight', 'keyup')
    window.key('s', 'keydown')
    window.fire('blur')
    expect(inputs.map(({ action, values }) => [action, values])).toEqual([
      ['andar', [0, 1]],
      ['andar', [1, 1]],
      ['andar', [1, 0]],
      ['andar', [0, 0]],
      ['andar', [0, -1]],
      ['andar', [0, 0]],
    ])
  })

  test('um adaptador novo recebe a tecla que já estava segurada', async () => {
    const { bridge, window } = await setup()
    window.key('ArrowRight', 'keydown')
    const inputs: PlayerInput[] = []
    bridge.subscribeInput((input) => inputs.push(input))
    expect(inputs.map(({ action, values }) => [action, values])).toEqual([['move', [1, 0]]])
  })

  test('teclado vira andar e pular das regras; pausa e perda de foco soltam tudo', async () => {
    const { bridge, window } = await setup()
    const inputs: PlayerInput[] = []
    bridge.subscribeInput((input) => inputs.push(input))
    window.key('ArrowRight', 'keydown')
    window.key(' ', 'keydown')
    window.key(' ', 'keydown', true)
    window.key('ArrowRight', 'keyup')
    window.key('a', 'keydown')
    window.fire('blur')
    expect(inputs.map(({ action, values }) => [action, values])).toEqual([
      ['move', [1, 0]],
      ['move', [1, 1]],
      ['move', [0, 0]],
      ['move', [-1, 0]],
      ['move', [0, 0]],
    ])
    window.key('d', 'keydown')
    bridge.stop()
    window.key('ArrowLeft', 'keydown')
    window.key(' ', 'keydown')
    bridge.resume()
    expect(inputs.slice(5).map(({ values }) => values)).toEqual([
      [1, 0],
      [0, 0],
    ])
  })

  test('descarte devolve o runtime como estava e o jogo individual segue igual', async () => {
    // A régua: o mesmo projeto rodando sem a ponte.
    const solo = createGameKitWindow()
    await solo.run()
    const baseline = solo.listenerCount()
    const { bridge, window } = await setup()
    bridge.createReplica(view(1))
    expect(window.listenerCount()).toBeGreaterThan(baseline)
    bridge.dispose()
    bridge.dispose()
    expect(window.listenerCount()).toBe(baseline)
    expect(() => bridge.createReplica(view(1))).toThrow('descartada')
    window.frame()
    // Só o cenário do jogo é desenhado: as réplicas e o gancho da ponte ficaram inertes.
    expect(onlyScenery(window)).toBe(true)
    window.api.restartGame()
    window.frame()
    expect(onlyScenery(window)).toBe(true)
    expect(window.errors.filter((message) => !message.startsWith('aviso:'))).toEqual([])
  })

  test('o projeto individual roda igual com e sem a ponte, inclusive o reinício', async () => {
    const solo = createGameKitWindow()
    await solo.run()
    const { window } = await setup()
    for (const each of [solo, window]) {
      each.api.restartGame()
      each.frame()
    }
    expect(window.drawnCharacters()).toHaveLength(solo.drawnCharacters().length)
    expect(window.api.state()).toBe(solo.api.state())
    expect(window.errors).toEqual(solo.errors)
  })

  test('réplicas removidas não ocupam o registro de caixas do motor individual', async () => {
    const { bridge, window } = await setup()
    try {
      window.fire('keydown', { key: '`', code: 'Backquote' })
      window.frame()
      window.takeDrawCalls()
      window.frame()
      const baseline = window.takeDrawCalls()
      expect(baseline).toBeGreaterThan(0)
      for (let index = 0; index < 220; index++) {
        const handle = bridge.createReplica(view(index + 1))
        window.frame()
        expect(window.takeDrawCalls()).toBeGreaterThan(baseline)
        bridge.removeReplica(handle)
        window.frame()
        expect(window.takeDrawCalls()).toBe(baseline)
      }
    } finally {
      bridge.dispose()
    }
  })
})

describe('ponte do Jogo 2D Avançado com a fase privada do motor (Etapa 3)', () => {
  test('desenha pela fase registrada uma vez, sem ganchos que o runProject apagaria', async () => {
    const window = createGameKitWindow()
    const registrations: { draw: () => void; drawHud: () => void }[] = []
    let stopped = 0
    const bridge = createGame2dAdvancedRuntimeBridge({
      api: window.api,
      events: window.events,
      appearance: APPEARANCE,
      descriptor: GAME_2D_ADVANCED_PRESENTATION,
      controls: game2dAdvancedControls(advancedRules('competitive-action')),
      presentation: {
        stageSize: () => ({ width: 480, height: 270 }),
        render(draw, drawHud) {
          registrations.push({ draw, drawHud })
          return () => {
            stopped++
          }
        },
      },
    })
    await window.run(bridge.projectFactory)
    expect(registrations).toHaveLength(1)
    const handle = bridge.createReplica(view(1))
    // Sem gancho onDraw da ponte: o quadro comum só desenha o cenário do projeto.
    window.frame()
    expect(onlyScenery(window)).toBe(true)
    bridge.restart()
    expect(registrations).toHaveLength(1)
    expect(() => bridge.applyReplica(handle, view(1))).toThrow(PresentationError)
    bridge.dispose()
    bridge.dispose()
    expect(stopped).toBe(1)
  })
})

describe('ponte do Jogo 2D Avançado com os controles de toque (Etapa 3)', () => {
  test('← e → andam, ↑ pula uma vez por toque, A e B são os botões, e o descarte solta', async () => {
    const window = createGameKitWindow()
    let touch:
      | ((event: {
          control: 'left' | 'right' | 'up' | 'down' | 'primary' | 'secondary'
          pressed: boolean
        }) => void)
      | null = null
    let unsubscribed = 0
    const bridge = createGame2dAdvancedRuntimeBridge({
      api: window.api,
      events: {
        addEventListener: window.events.addEventListener.bind(window.events),
        removeEventListener: window.events.removeEventListener.bind(window.events),
        subscribeControls(listener) {
          touch = listener
          return () => {
            unsubscribed++
          }
        },
      },
      appearance: APPEARANCE,
      descriptor: GAME_2D_ADVANCED_PRESENTATION,
      controls: { movement: { action: 'move' }, buttons: ['pass'] },
    })
    const inputs: PlayerInput[] = []
    bridge.subscribeInput((input) => inputs.push(input))
    const press = (
      control: 'left' | 'right' | 'up' | 'down' | 'primary' | 'secondary',
      pressed: boolean,
    ) => touch?.({ control, pressed })
    press('right', true)
    press('up', true)
    press('up', true)
    press('up', false)
    press('primary', true)
    press('secondary', true)
    press('right', false)
    expect(inputs.map((input) => [input.action, ...input.values])).toEqual([
      ['move', 1, 0],
      ['move', 1, 1],
      ['pass'],
      ['move', 0, 0],
    ])
    bridge.stop()
    press('left', true)
    expect(inputs).toHaveLength(4)
    bridge.dispose()
    expect(unsubscribed).toBe(1)
  })
})

describe('ponte do Jogo 2D Avançado na aventura (MP-35, peças da campanha)', () => {
  const number = (minimum: number, maximum: number) => ({
    valueType: { kind: 'number', minimum, maximum },
  })
  const boolean = { valueType: { kind: 'boolean' } }
  const campaignRules = {
    actions: [
      {
        id: 'aventura-andar',
        trigger: 'input',
        arguments: [number(-1, 1), number(-1, 1), number(0, 1), boolean, boolean],
      },
    ],
  }

  test('as teclas da campanha: cima/baixo, correr, o pulo segurado e o aperto', async () => {
    expect(game2dAdvancedControls(campaignRules)).toEqual({
      movement: { action: 'aventura-andar', campaign: true },
      buttons: [],
    })
    const window = createGameKitWindow()
    const bridge = createGame2dAdvancedRuntimeBridge({
      api: window.api,
      events: window.events,
      appearance: APPEARANCE,
      descriptor: GAME_2D_ADVANCED_PRESENTATION,
      controls: game2dAdvancedControls(campaignRules),
    })
    await window.run(bridge.projectFactory)
    const inputs: PlayerInput[] = []
    bridge.subscribeInput((input) => inputs.push(input))
    window.key('ArrowRight', 'keydown')
    // A seta de cima é "cima" na aventura (sobe a escada, nada), não pular.
    window.key('ArrowUp', 'keydown')
    window.key('x', 'keydown')
    window.key('x', 'keydown', true)
    window.key('Shift', 'keydown')
    window.key('x', 'keyup')
    window.key('ArrowDown', 'keydown')
    window.fire('blur')
    expect(inputs.map(({ values }) => values)).toEqual([
      [1, 0, 0, 0, 0],
      [1, 1, 0, 0, 0],
      [1, 1, 0, 1, 1],
      [1, 1, 1, 1, 0],
      [1, 1, 1, 0, 0],
      [1, 0, 1, 0, 0],
      [0, 0, 0, 0, 0],
    ])
    bridge.dispose()
  })

  test('o bloco sai do cenário quando a réplica some e o herói tem a cor da forma', async () => {
    const window = createGameKitWindow()
    const tiles: [number, number, string][] = []
    const appearance: Game2dAdvancedReplicaAppearance[] = [
      {
        ...APPEARANCE[0]!,
        colorByField: { field: 'field.forma', colors: ['', '#ff5b55', '#ff77d5'] },
      },
      { w: 16, h: 16, color: '#000000', hidden: true, tile: '?' },
    ]
    const bridge = createGame2dAdvancedRuntimeBridge({
      api: window.api,
      events: window.events,
      appearance,
      descriptor: GAME_2D_ADVANCED_PRESENTATION,
      controls: game2dAdvancedControls(campaignRules),
      campaign: {
        stages: () => [{ id: 'fase', width: 4, height: 3, tiles: ['....', '.?B.', '####'] }],
        show: (index) => index === 0,
        setTile: (column, row, tile) => {
          tiles.push([column, row, tile])
          return true
        },
      },
    })
    await window.run(bridge.projectFactory)
    // Mostrar a fase tira do cenário os blocos que a partida controla (só o `?` aqui).
    bridge.campaignPhase('aventura-fase-1')
    expect(tiles).toEqual([[1, 1, '.']])
    const block = bridge.createReplica(
      view(50, { ownerSlot: null, position: [1.5, 1.5, 0], presentation: { kind: 1 } }),
    )
    expect(tiles.at(-1)).toEqual([1, 1, '?'])
    bridge.removeReplica(block)
    expect(tiles.at(-1)).toEqual([1, 1, '.'])
    // A forma do herói pinta a réplica com a cor da campanha; pequeno, a cor de sempre.
    const hero = bridge.createReplica(
      view(1, { position: [1.5, 2, 0], presentation: { kind: 0, owned: true, 'field.forma': 1 } }),
    )
    const colors = () => {
      window.frame()
      return window.drawnCharacters().map((drawn) => (drawn as { color?: unknown }).color)
    }
    expect(colors()).toContain('#ff5b55')
    bridge.applyReplica(
      hero,
      view(1, { position: [1.5, 2, 0], presentation: { kind: 0, owned: true, 'field.forma': 0 } }),
    )
    expect(colors()).toContain('#facc15')
    bridge.dispose()
  })

  test('o gatilho que a partida disparou vai ao projeto pela porta da aventura', async () => {
    const window = createGameKitWindow()
    const emitted: number[] = []
    const bridge = createGame2dAdvancedRuntimeBridge({
      api: window.api,
      events: window.events,
      appearance: APPEARANCE,
      descriptor: GAME_2D_ADVANCED_PRESENTATION,
      controls: game2dAdvancedControls(campaignRules),
      campaign: {
        stages: () => [],
        show: () => false,
        emit: (number) => {
          emitted.push(number)
          return true
        },
      },
    })
    await window.run(bridge.projectFactory)
    const effect = (subjectId: string, value: unknown) =>
      ({
        effectId: `e-${emitted.length}`,
        tick: 1,
        seatEpoch: null,
        recipient: null,
        kind: 'shared-value',
        subjectId,
        entityId: null,
        entityGeneration: null,
        value,
      }) as Parameters<typeof bridge.presentEffect>[0]
    bridge.presentEffect(effect('aventura-gatilhos', 3))
    bridge.presentEffect(effect('outro-valor', 4))
    bridge.presentEffect(effect('aventura-gatilhos', 2))
    expect(emitted).toEqual([3, 2])
    bridge.dispose()
  })

  test('os avisos da campanha e o guardião derrotado vão ao projeto pela porta (MP-35)', async () => {
    const window = createGameKitWindow()
    const notified: number[] = []
    const emitted: number[] = []
    // O guardião com o número do aviso dele (`field.aviso`), como na aparência da aventura.
    const appearance: Game2dAdvancedReplicaAppearance[] = [
      ...APPEARANCE,
      { w: 24, h: 22, color: '#8e3b9c', defeatNotice: 'field.aviso' },
    ]
    const stages = [
      { id: 'campo-1', width: 40, height: 8 },
      { id: 'campo-2', width: 40, height: 8 },
    ]
    const bridge = createGame2dAdvancedRuntimeBridge({
      api: window.api,
      events: window.events,
      appearance,
      descriptor: GAME_2D_ADVANCED_PRESENTATION,
      controls: game2dAdvancedControls(campaignRules),
      campaign: {
        stages: () => stages,
        show: (index) => index >= 0 && index < stages.length,
        emit: (number) => {
          emitted.push(number)
          return true
        },
        notify: (number) => {
          notified.push(number)
          return true
        },
      },
    })
    await window.run(bridge.projectFactory)
    let serial = 0
    const effect = (
      kind: 'shared-value' | 'despawn',
      subjectId: string | null,
      entityId: number | null,
      value: unknown,
    ) =>
      ({
        effectId: `e-${serial++}`,
        tick: serial,
        seatEpoch: null,
        recipient: null,
        kind,
        subjectId,
        entityId,
        entityGeneration: entityId === null ? null : 1,
        value,
      }) as Parameters<typeof bridge.presentEffect>[0]
    // O valor dos avisos vai à porta; o dos gatilhos, como antes; um campo de entidade, não.
    bridge.campaignPhase('aventura-fase-1')
    bridge.presentEffect(effect('shared-value', 'aventura-avisos', null, 9))
    bridge.presentEffect(effect('shared-value', 'aventura-gatilhos', null, 1))
    bridge.presentEffect(effect('shared-value', 'aventura-avisos', 7, 15))
    expect(notified).toEqual([9])
    expect(emitted).toEqual([1])
    const boss = (entityId: number, x: number, notice: number) =>
      bridge.createReplica(
        view(entityId, {
          ownerSlot: null,
          position: [x, 3, 0],
          presentation: { kind: 3, 'field.aviso': notice },
        }),
      )
    // Derrotado na fase mostrada: a réplica sai e o kernel confirma o `despawn`.
    bridge.removeReplica(boss(40, 30, 6 + 8 * 2))
    bridge.presentEffect(effect('despawn', null, 40, null))
    expect(notified).toEqual([9, 6 + 8 * 2])
    // Só uma vez: o mesmo `despawn` repetido não avisa de novo.
    bridge.presentEffect(effect('despawn', null, 40, null))
    expect(notified).toEqual([9, 6 + 8 * 2])
    // A troca de fase tira os inimigos da fase que fica (a tela já mostra a nova): não avisa.
    const old = boss(41, 30, 6 + 8 * 2)
    bridge.campaignPhase('aventura-fase-2')
    bridge.removeReplica(old)
    bridge.presentEffect(effect('despawn', null, 41, null))
    // A réplica que sai sem o `despawn` do kernel (recomeço da tela) também não avisa.
    bridge.removeReplica(boss(42, 600 + 30, 6 + 8 * (128 + 2)))
    bridge.restart()
    bridge.presentEffect(effect('despawn', null, 42, null))
    // Um `despawn` de outra entidade, sem aviso.
    bridge.presentEffect(effect('despawn', null, 43, null))
    expect(notified).toEqual([9, 6 + 8 * 2])
    bridge.dispose()
  })
})
