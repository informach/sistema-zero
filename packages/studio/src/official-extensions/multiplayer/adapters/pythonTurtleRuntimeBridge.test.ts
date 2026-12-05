import { describe, expect, test } from 'bun:test'
import { type PlayerInput, validateRules } from '@sistemazero/core/multiplayer'
import {
  readTurtlePresentationBatch,
  TURTLE_PRESENTATION_LIMITS,
  type TurtlePresentationBatch,
} from '../../../runtime/python/turtle/presentationProtocol'
import type {
  AuthorizedEntityView,
  ParticipantState,
  RuntimeLifecycleEvent,
} from '../adapter-runtime-contract'
import { simulatorControls } from '../simulator/rulesControls'
import { TURTLE_APPEARANCE, TURTLE_DEFINITIONS } from './__fixtures__/turtle/appearance'
import { TURTLE_DRAWING_BUDGET, TURTLE_PALETTE, turtleRules } from './__fixtures__/turtle/rules'
import { PYTHON_TURTLE_PRESENTATION } from './pythonTurtlePresentation'
import { createPythonTurtleRuntimeBridge } from './pythonTurtleRuntimeBridge'

const checked = validateRules(turtleRules('cooperative'))
if (!checked.ok) throw new Error(JSON.stringify(checked.diagnostics))
const rules = checked.value
const controls = simulatorControls(rules)

function fakeTarget(fail = false) {
  const batches: TurtlePresentationBatch[] = []
  const keyListeners = new Set<(key: string, down: boolean) => void>()
  return {
    batches,
    press(key: string, down = true) {
      for (const listener of keyListeners) listener(key, down)
    },
    listeners: () => keyListeners.size,
    target: {
      apply(batch: TurtlePresentationBatch) {
        batches.push(structuredClone(batch))
        if (fail) throw new Error('quadro fechado')
      },
      subscribeKeys(listener: (key: string, down: boolean) => void) {
        keyListeners.add(listener)
        return () => keyListeners.delete(listener)
      },
    },
  }
}

function bridgeOn(port: ReturnType<typeof fakeTarget>, errors: unknown[] = []) {
  return createPythonTurtleRuntimeBridge({
    target: port.target,
    definitions: TURTLE_DEFINITIONS,
    appearance: TURTLE_APPEARANCE,
    palette: TURTLE_PALETTE,
    descriptor: PYTHON_TURTLE_PRESENTATION,
    controls,
    drawingBudget: TURTLE_DRAWING_BUDGET,
    onError: (error) => errors.push(error),
  })
}

const turtleView = (
  entityId: number,
  owner: number,
  position: [number, number],
  owned = false,
): AuthorizedEntityView => ({
  entityId,
  ownerSlot: owner,
  position: [position[0], position[1], 0],
  rotation: [0, 0, 0, 1],
  presentation: {
    kind: 0,
    owned,
    'field.cor': owner - 1,
    'field.linha': owner * 100_000,
    ...(owned ? { 'private.segredo': 2 } : {}),
  },
})
const pointView = (
  entityId: number,
  position: [number, number],
  line: number,
  order: number,
  color = 0,
): AuthorizedEntityView => ({
  entityId,
  ownerSlot: null,
  position: [position[0], position[1], 0],
  rotation: [0, 0, 0, 1],
  presentation: {
    kind: 1,
    owned: false,
    'field.cor': color,
    'field.linha': line,
    'field.ordem': order,
  },
})

/** As operações de linha do último estado (por id). */
function strokes(batches: readonly TurtlePresentationBatch[]) {
  const shown = new Map<number, number[][]>()
  for (const batch of batches)
    for (const operation of batch.operations) {
      if (operation.op === 'stroke')
        shown.set(
          operation.id,
          operation.points.map((point) => [...point]),
        )
      if (operation.op === 'stroke-remove') shown.delete(operation.id)
    }
  return [...shown.values()]
}

describe('ponte do Turtle', () => {
  test('só apresenta regras 2D do Turtle', () => {
    const port = fakeTarget()
    expect(() =>
      createPythonTurtleRuntimeBridge({
        target: port.target,
        definitions: TURTLE_DEFINITIONS,
        appearance: TURTLE_APPEARANCE,
        palette: TURTLE_PALETTE,
        descriptor: { ...PYTHON_TURTLE_PRESENTATION, engineId: 'game-2d' },
        controls,
        drawingBudget: TURTLE_DRAWING_BUDGET,
      }),
    ).toThrow(expect.objectContaining({ code: 'ENGINE_MISMATCH' }))
  })

  test('liga os pontos de cada linha pela ordem, converte para a tela e atualiza só o que mudou', async () => {
    const port = fakeTarget()
    const bridge = bridgeOn(port)
    try {
      // Chegam fora de ordem; a linha sai pela ordem da partida.
      const b = bridge.createReplica(pointView(51, [2, 1], 7, 2))
      bridge.createReplica(pointView(50, [1, 0], 7, 1))
      bridge.createReplica(pointView(52, [3, 3], 8, 3, 2))
      await bridge.flush()
      expect(strokes(port.batches)).toEqual([
        [
          [20, 0],
          [40, -20],
        ],
        [[60, -60]],
      ])
      const colors = port.batches
        .flatMap((batch) => batch.operations)
        .filter((operation) => operation.op === 'stroke')
        .map((operation) => (operation.op === 'stroke' ? operation.color : ''))
      expect(colors).toContain(TURTLE_PALETTE[2]!)
      // O ponto 51 muda de linha: as duas linhas são redesenhadas, nenhuma outra.
      port.batches.length = 0
      bridge.applyReplica(b, pointView(51, [2, 1], 8, 4))
      await bridge.flush()
      expect(port.batches.flatMap((batch) => batch.operations).map((op) => op.op)).toEqual([
        'stroke',
        'stroke',
      ])
      expect(strokes(port.batches).sort((x, y) => x.length - y.length)).toEqual([
        [[20, 0]],
        [
          [60, -60],
          [40, -20],
        ],
      ])
      // Reaplicar o mesmo estado manda o mesmo conteúdo (idempotente), sem linha nova.
      const before = bridge.counts()
      for (let index = 0; index < 3; index++) bridge.applyReplica(b, pointView(51, [2, 1], 8, 4))
      await bridge.flush()
      expect(bridge.counts()).toEqual(before)
      // O último ponto de uma linha sai: a linha some da tela.
      port.batches.length = 0
      bridge.removeReplica(bridge.findBoundEntity(50)!)
      await bridge.flush()
      expect(
        port.batches.flatMap((batch) => batch.operations).filter((op) => op.op === 'stroke-remove'),
      ).toHaveLength(1)
      expect(bridge.counts()).toMatchObject({ points: 2, lines: 1 })
    } finally {
      bridge.dispose()
    }
  })

  test('a pista só aparece para a própria tartaruga e o orçamento cheio vira aviso', async () => {
    const port = fakeTarget()
    const bridge = bridgeOn(port)
    try {
      bridge.createReplica(turtleView(1, 1, [0, 0], true))
      bridge.createReplica(turtleView(2, 2, [1, 0]))
      for (let index = 0; index < TURTLE_DRAWING_BUDGET; index++)
        bridge.createReplica(pointView(100 + index, [index % 5, 0], 7, index))
      await bridge.flush()
      const operations = port.batches.flatMap((batch) => batch.operations)
      const hud = operations.filter((operation) => operation.op === 'hud').at(-1)
      expect(hud && 'lines' in hud ? hud.lines : []).toContain('Sua pista: 3')
      const notice = operations.filter((operation) => operation.op === 'notice').at(-1)
      expect(notice && 'text' in notice ? notice.text : null).toContain('chegou ao limite')
      const sprites = operations.filter((operation) => operation.op === 'sprite')
      expect(sprites.map((sprite) => (sprite.op === 'sprite' ? sprite.ring : null))).toEqual([
        '#facc15',
        null,
      ])
    } finally {
      bridge.dispose()
    }
  })

  test('confere as invariantes do estado antes de qualquer conciliação', () => {
    const port = fakeTarget()
    const bridge = bridgeOn(port)
    const state = (entities: { definitionId: string; ownerSlot: number | null }[]) =>
      ({
        publicState: {
          entities: entities.map((entity, index) => ({ entityId: index + 1, ...entity })),
        },
      }) as unknown as ParticipantState
    try {
      expect(() =>
        bridge.validateState(
          state([
            { definitionId: 'tartaruga', ownerSlot: 1 },
            { definitionId: 'tartaruga', ownerSlot: 2 },
          ]),
        ),
      ).not.toThrow()
      expect(() =>
        bridge.validateState(
          state([
            { definitionId: 'tartaruga', ownerSlot: 1 },
            { definitionId: 'tartaruga', ownerSlot: 1 },
          ]),
        ),
      ).toThrow(expect.objectContaining({ code: 'STATE_INVALID' }))
      expect(() =>
        bridge.validateState(state([{ definitionId: 'tartaruga', ownerSlot: null }])),
      ).toThrow(expect.objectContaining({ code: 'STATE_INVALID' }))
      expect(() =>
        bridge.validateState(
          state(
            Array.from({ length: TURTLE_DRAWING_BUDGET + 1 }, () => ({
              definitionId: 'ponto',
              ownerSlot: null,
            })),
          ),
        ),
      ).toThrow(expect.objectContaining({ code: 'STATE_INVALID' }))
    } finally {
      bridge.dispose()
    }
  })

  test('teclas: movimento só quando muda, ações só as das regras, câmera e escolha nunca saem', () => {
    const port = fakeTarget()
    const bridge = bridgeOn(port)
    const inputs: PlayerInput[] = []
    const lifecycle: RuntimeLifecycleEvent[] = []
    bridge.subscribeInput((input) => inputs.push(input))
    bridge.subscribeLifecycle((event) => lifecycle.push(event))
    try {
      bridge.createReplica(turtleView(1, 1, [0, 0], true))
      port.press('ArrowRight')
      port.press('ArrowRight')
      port.press(' ')
      port.press('k')
      port.press('q')
      port.press('c')
      port.press('x')
      // `passar` não existe na cooperação: o Enter não vira nada.
      port.press('Enter')
      expect(inputs.map((input) => [input.action, input.values])).toEqual([
        ['move', [1, 0]],
        ['marcar', []],
        ['trocar-cor', []],
      ])
      expect(bridge.personal()).toEqual({ camera: 'seguir', selected: 1 })
      bridge.stop()
      expect(inputs.at(-1)).toMatchObject({ action: 'move', values: [0, 0] })
      expect(lifecycle).toEqual(['stop'])
      port.press(' ')
      expect(inputs.at(-1)?.action).toBe('move')
    } finally {
      bridge.dispose()
    }
  })

  test('falha do quadro: avisa e segue; depois do descarte nada sai nem chega', async () => {
    const errors: unknown[] = []
    const port = fakeTarget(true)
    const bridge = bridgeOn(port, errors)
    const lifecycle: RuntimeLifecycleEvent[] = []
    const inputs: PlayerInput[] = []
    bridge.subscribeLifecycle((event) => lifecycle.push(event))
    bridge.subscribeInput((input) => inputs.push(input))
    const handle = bridge.createReplica(turtleView(1, 1, [0, 0], true))
    await bridge.flush()
    expect(errors).toHaveLength(1)
    const sent = port.batches.length
    // Um lote pedido e o descarte antes dele sair: nada mais é enviado.
    bridge.applyReplica(handle, turtleView(1, 1, [1, 1], true))
    bridge.dispose()
    await bridge.flush()
    expect(port.batches).toHaveLength(sent)
    expect(lifecycle).toEqual(['dispose'])
    expect(port.listeners()).toBe(0)
    port.press('ArrowLeft')
    expect(inputs).toEqual([])
    expect(() => bridge.findBoundEntity(1)).toThrow(expect.objectContaining({ code: 'DETACHED' }))
    expect(() => bridge.applyReplica(handle, turtleView(1, 1, [0, 0]))).toThrow(
      expect.objectContaining({ code: 'DETACHED' }),
    )
    bridge.dispose()
    expect(lifecycle).toEqual(['dispose'])
  })

  test('estado parado não manda nada: só sai o que mudou', async () => {
    const port = fakeTarget()
    const bridge = bridgeOn(port)
    try {
      const own = bridge.createReplica(turtleView(1, 1, [0, 0], true))
      const other = bridge.createReplica(turtleView(2, 2, [1, 0]))
      const a = bridge.createReplica(pointView(50, [1, 0], 7, 1))
      const b = bridge.createReplica(pointView(51, [2, 1], 7, 2))
      await bridge.flush()
      port.batches.length = 0
      // Cinco ticks com o mesmo estado confirmado: nenhuma tartaruga, linha ou placar sai de novo.
      for (let tick = 0; tick < 5; tick++) {
        bridge.applyReplica(own, turtleView(1, 1, [0, 0], true))
        bridge.applyReplica(other, turtleView(2, 2, [1, 0]))
        bridge.applyReplica(a, pointView(50, [1, 0], 7, 1))
        bridge.applyReplica(b, pointView(51, [2, 1], 7, 2))
        await bridge.flush()
      }
      expect(port.batches).toEqual([])
      // Uma tartaruga anda: sai só ela.
      bridge.applyReplica(other, turtleView(2, 2, [2, 0]))
      await bridge.flush()
      expect(port.batches.flatMap((batch) => batch.operations)).toEqual([
        expect.objectContaining({ op: 'sprite', id: other.localId, x: 40 }),
      ])
    } finally {
      bridge.dispose()
    }
  })

  test('alvo lento: um lote por vez, e o que muda no caminho se junta no próximo', async () => {
    const batches: TurtlePresentationBatch[] = []
    const waiting: (() => void)[] = []
    const bridge = createPythonTurtleRuntimeBridge({
      target: {
        apply(batch) {
          batches.push(structuredClone(batch))
          return new Promise<void>((done) => waiting.push(done))
        },
        subscribeKeys: () => () => {},
      },
      definitions: TURTLE_DEFINITIONS,
      appearance: TURTLE_APPEARANCE,
      palette: TURTLE_PALETTE,
      descriptor: PYTHON_TURTLE_PRESENTATION,
      controls,
      drawingBudget: TURTLE_DRAWING_BUDGET,
    })
    const settle = () => new Promise((done) => setTimeout(done, 0))
    try {
      const own = bridge.createReplica(turtleView(1, 1, [0, 0], true))
      await settle()
      expect(batches).toHaveLength(1)
      // Cinquenta ticks enquanto o primeiro lote não chegou: nada mais sai por enquanto.
      for (let tick = 1; tick <= 50; tick++) {
        bridge.applyReplica(own, turtleView(1, 1, [tick, 0], true))
        await settle()
      }
      expect(batches).toHaveLength(1)
      // O primeiro chegou: sai um lote só, com a última pose.
      waiting.shift()!()
      await settle()
      expect(batches).toHaveLength(2)
      const sprites = batches[1]!.operations.filter((operation) => operation.op === 'sprite')
      expect(sprites).toEqual([expect.objectContaining({ id: own.localId, x: 1000 })])
      waiting.shift()!()
      await bridge.flush()
      expect(batches).toHaveLength(2)
    } finally {
      for (const done of waiting.splice(0)) done()
      bridge.dispose()
    }
  })

  test('depois de um lote recusado, o próximo envio leva o estado inteiro numa camada nova', async () => {
    const errors: unknown[] = []
    const batches: TurtlePresentationBatch[] = []
    let refuse = true
    const bridge = createPythonTurtleRuntimeBridge({
      target: {
        apply(batch) {
          batches.push(structuredClone(batch))
          if (refuse) {
            refuse = false
            throw new Error('lote recusado')
          }
        },
        subscribeKeys: () => () => {},
      },
      definitions: TURTLE_DEFINITIONS,
      appearance: TURTLE_APPEARANCE,
      palette: TURTLE_PALETTE,
      descriptor: PYTHON_TURTLE_PRESENTATION,
      controls,
      drawingBudget: TURTLE_DRAWING_BUDGET,
      onError: (error) => errors.push(error),
    })
    try {
      const own = bridge.createReplica(turtleView(1, 1, [0, 0], true))
      bridge.createReplica(pointView(50, [1, 0], 7, 1))
      bridge.createReplica(pointView(51, [2, 1], 7, 2))
      await bridge.flush()
      expect(errors).toHaveLength(1)
      const refused = batches[0]!.layer
      batches.length = 0
      // O próximo tick não muda nada, mas a tela ficou sem o lote: tudo sai de novo.
      bridge.applyReplica(own, turtleView(1, 1, [0, 0], true))
      await bridge.flush()
      expect(batches).toHaveLength(1)
      expect(batches[0]!.layer).toBeGreaterThan(refused)
      expect(batches[0]!.operations.map((operation) => operation.op).sort()).toEqual([
        'hud',
        'notice',
        'sprite',
        'stroke',
        'view',
      ])
      expect(strokes(batches)).toEqual([
        [
          [20, 0],
          [40, -20],
        ],
      ])
    } finally {
      bridge.dispose()
    }
  })

  test('sala nova zera o placar e a vaga; nova execução mantém', async () => {
    const port = fakeTarget()
    const bridge = bridgeOn(port)
    const hud = () => {
      const last = port.batches
        .flatMap((batch) => batch.operations)
        .filter((operation) => operation.op === 'hud')
        .at(-1)
      return last?.op === 'hud' ? last.lines : []
    }
    const effect = (kind: 'score' | 'turn', value: number | { kind: 'player-ref'; slot: number }) =>
      ({
        effectId: `3:public:${kind}`,
        tick: 3,
        seatEpoch: null,
        recipient: null,
        kind,
        subjectId: 'family',
        entityId: null,
        entityGeneration: null,
        value,
      }) as Parameters<typeof bridge.presentEffect>[0]
    try {
      bridge.createReplica(turtleView(1, 1, [0, 0], true))
      bridge.presentEffect(effect('score', 3))
      bridge.presentEffect(effect('turn', { kind: 'player-ref', slot: 1 }))
      await bridge.flush()
      expect(hud()).toEqual([
        'Sua vez de desenhar',
        'Pontos da família: 3',
        'Sua pista: 3',
        'Câmera: quadro',
      ])
      bridge.restart()
      await bridge.flush()
      expect(hud()).toContain('Pontos da família: 3')
      bridge.clear()
      await bridge.flush()
      expect(hud()).toEqual(['Câmera: quadro'])
      // Na sala nova a vaga 1 não é mais desta tela até a tartaruga dela chegar.
      bridge.presentEffect(effect('turn', { kind: 'player-ref', slot: 1 }))
      await bridge.flush()
      expect(hud()[0]).toBe('Vez do Jogador 1')
    } finally {
      bridge.dispose()
    }
  })

  test('recusa opções fora do protocolo e mantém o que sai dentro dos limites', async () => {
    const port = fakeTarget()
    const options = {
      target: port.target,
      definitions: TURTLE_DEFINITIONS,
      appearance: TURTLE_APPEARANCE,
      palette: TURTLE_PALETTE,
      descriptor: PYTHON_TURTLE_PRESENTATION,
      controls,
      drawingBudget: TURTLE_DRAWING_BUDGET,
    }
    for (const drawingBudget of [0, 1.5, TURTLE_PRESENTATION_LIMITS.strokePoints + 1])
      expect(() => createPythonTurtleRuntimeBridge({ ...options, drawingBudget })).toThrow(
        expect.objectContaining({ code: 'PRESENTATION_INVALID' }),
      )
    expect(() => createPythonTurtleRuntimeBridge({ ...options, palette: ['red'] })).toThrow(
      expect.objectContaining({ code: 'PRESENTATION_INVALID' }),
    )
    const bridge = createPythonTurtleRuntimeBridge(options)
    try {
      // Uma posição enorme (o kernel aceita mundos grandes) não derruba o lote inteiro.
      bridge.createReplica(turtleView(1, 1, [10_000_000, -10_000_000], true))
      await bridge.flush()
      for (const batch of port.batches)
        expect(() => readTurtlePresentationBatch(batch)).not.toThrow()
      const sprite = port.batches
        .flatMap((batch) => batch.operations)
        .find((operation) => operation.op === 'sprite')
      expect(sprite).toMatchObject({
        x: TURTLE_PRESENTATION_LIMITS.coordinate,
        y: TURTLE_PRESENTATION_LIMITS.coordinate,
      })
    } finally {
      bridge.dispose()
    }
  })

  test('reiniciar abre uma camada maior; o handle de antes fica velho', async () => {
    const port = fakeTarget()
    const bridge = bridgeOn(port)
    try {
      const handle = bridge.createReplica(turtleView(1, 1, [0, 0], true))
      await bridge.flush()
      const first = port.batches.at(-1)!.layer
      bridge.restart()
      bridge.createReplica(turtleView(1, 1, [0, 0], true))
      await bridge.flush()
      expect(port.batches.at(-1)!.layer).toBeGreaterThan(first)
      expect(() => bridge.applyReplica(handle, turtleView(1, 1, [0, 0], true))).toThrow(
        expect.objectContaining({ code: 'STALE_HANDLE' }),
      )
    } finally {
      bridge.dispose()
    }
  })
})

test('descarte revoga antes dos observadores e notifica uma única vez com reentrada', async () => {
  const port = fakeTarget()
  const bridge = bridgeOn(port)
  bridge.createReplica(turtleView(1, 1, [0, 0], true))
  await bridge.flush()
  let calls = 0
  let revoked = false
  bridge.subscribeLifecycle((event) => {
    if (event !== 'dispose') return
    calls++
    if (calls === 1) bridge.dispose()
    try {
      bridge.createReplica(turtleView(2, 2, [1, 0]))
    } catch {
      revoked = true
    }
  })
  bridge.dispose()
  expect(calls).toBe(1)
  expect(revoked).toBe(true)
  expect(bridge.counts().replicas).toBe(0)
  expect(port.listeners()).toBe(0)
})

test('native authoring heading is confirmed rotation, independent of motion or coalesced states', async () => {
  for (const native of [false, true]) {
    const port = fakeTarget()
    const bridge = createPythonTurtleRuntimeBridge({
      target: port.target,
      definitions: TURTLE_DEFINITIONS,
      appearance: TURTLE_APPEARANCE,
      palette: TURTLE_PALETTE,
      descriptor: PYTHON_TURTLE_PRESENTATION,
      controls,
      drawingBudget: TURTLE_DRAWING_BUDGET,
      authoringControls: native,
    })
    try {
      const handle = bridge.createReplica(turtleView(1, 1, [0, 0], true))
      await bridge.flush()
      port.batches.length = 0
      bridge.applyReplica(handle, turtleView(1, 1, [0, 2], true))
      await bridge.flush()
      const sprites = port.batches
        .flatMap((batch) => batch.operations)
        .filter((operation) => operation.op === 'sprite')
      expect(sprites).toHaveLength(1)
      expect(sprites[0]).toMatchObject({ heading: native ? 0 : 90, x: 0, y: -40 })
    } finally {
      bridge.dispose()
    }
  }
})

test('authored non-drawing games use participant colors without fake fields, private demo HUD or a full-board warning', async () => {
  const port = fakeTarget()
  const palette = ['#ef4444', '#16a34a', '#2563eb', '#9333ea']
  const bridge = createPythonTurtleRuntimeBridge({
    target: port.target,
    definitions: ['hero'],
    appearance: [{ role: 'turtle', size: 12, colorField: null }],
    palette,
    descriptor: PYTHON_TURTLE_PRESENTATION,
    controls,
    drawingBudget: 0,
    buttons: {},
    authoringControls: true,
    systemHud: false,
  })
  try {
    for (const slot of [1, 2, 3, 4])
      bridge.createReplica(turtleView(slot, slot, [slot, 0], slot === 1))
    await bridge.flush()
    const operations = port.batches.flatMap((batch) => batch.operations)
    const sprites = operations.filter((operation) => operation.op === 'sprite')
    expect(sprites).toHaveLength(4)
    expect(sprites.map((sprite) => sprite.color)).toEqual(palette)
    expect(sprites.map((sprite) => sprite.label)).toEqual([
      'Jogador 1',
      'Jogador 2',
      'Jogador 3',
      'Jogador 4',
    ])
    expect(operations.filter((operation) => operation.op === 'notice')).toEqual([
      { op: 'notice', text: null },
    ])
    expect(operations.filter((operation) => operation.op === 'hud')).toEqual([
      { op: 'hud', lines: [] },
    ])
  } finally {
    bridge.dispose()
  }
})
