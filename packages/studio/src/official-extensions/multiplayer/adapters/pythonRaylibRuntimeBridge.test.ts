/**
 * A ponte de canvas comum com os motores `python-raylib-2d` (MP-42) e `python-raylib-3d` (MP-43):
 * primeiro as recusas (descritor, dimensão e handle de outro motor, imagem na aparência, controles
 * sem a concessão do dono, execução antiga), depois o que a camada recebe em cada extensão.
 */
import { describe, expect, test } from 'bun:test'
import { type PlayerInput, validateRules } from '@sistemazero/core/multiplayer'
import {
  type PgzeroPresentationBatch,
  type PgzeroPresentationInput,
  readPgzeroPresentationBatch,
} from '../../../runtime/python/pgzero/presentationProtocol'
import { type AuthorizedEntityView, PresentationError } from '../adapter-runtime-contract'
import { simulatorControls } from '../simulator/rulesControls'
import { game3dRules } from './__fixtures__/game3d/rules'
import { PGZERO_APPEARANCE, PGZERO_DEFINITIONS } from './__fixtures__/pgzero/appearance'
import { PGZERO_PALETTE, pgzeroRules } from './__fixtures__/pgzero/rules'
import {
  RAYLIB2D_APPEARANCE,
  RAYLIB3D_APPEARANCE,
  RAYLIB3D_DEFINITIONS,
} from './__fixtures__/raylib/appearance'
import { PGZERO_INTENT_INTERVAL_MS } from './pythonCanvasRuntimeBridge'
import { PYTHON_PYGAME_PRESENTATION } from './pythonPygamePresentation'
import { createPythonRaylib2dAdapter } from './pythonRaylib2d'
import { createPythonRaylib3dAdapter } from './pythonRaylib3d'
import {
  PYTHON_RAYLIB2D_PRESENTATION,
  PYTHON_RAYLIB3D_PRESENTATION,
} from './pythonRaylibPresentation'
import {
  createPythonRaylib2dRuntimeBridge,
  createPythonRaylib3dRuntimeBridge,
  pythonRaylibShapes,
} from './pythonRaylibRuntimeBridge'

function checked(raw: unknown) {
  const result = validateRules(raw)
  if (!result.ok) throw new Error(JSON.stringify(result.diagnostics))
  return result.value
}
const rules2d = checked(pgzeroRules('cooperative'))
const rules3d = checked(game3dRules('cooperative'))
const KIND_3D = Object.fromEntries(RAYLIB3D_DEFINITIONS.map((id, index) => [id, index]))

function view(
  entityId: number,
  options: { own?: boolean; kind?: number; position?: [number, number, number] } = {},
): AuthorizedEntityView {
  const own = options.own ?? true
  return {
    entityId,
    ownerSlot: own ? 1 : 2,
    position: options.position ?? [2, 3, 0],
    rotation: [0, 0, 0, 1],
    presentation: { kind: options.kind ?? 0, owned: own },
  }
}

function target(
  batches: PgzeroPresentationBatch[],
  listeners: Set<(input: PgzeroPresentationInput) => void>,
) {
  return {
    apply(batch: PgzeroPresentationBatch) {
      // O mesmo validador que o quadro protegido usa: um lote fora dele derrubaria a camada.
      batches.push(readPgzeroPresentationBatch(JSON.parse(JSON.stringify(batch))))
    },
    subscribeInput(listener: (input: PgzeroPresentationInput) => void) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}

/** Relógio manual: a fila de intenções (30 por segundo) sai só quando o teste avança. */
function setup(world: boolean, authoringControls = true) {
  let time = 10_000
  const timers = new Map<number, { at: number; run(): void }>()
  let nextTimer = 1
  const listeners = new Set<(input: PgzeroPresentationInput) => void>()
  const batches: PgzeroPresentationBatch[] = []
  const options = {
    target: target(batches, listeners),
    definitions: world ? RAYLIB3D_DEFINITIONS : PGZERO_DEFINITIONS,
    appearance: world ? RAYLIB3D_APPEARANCE : RAYLIB2D_APPEARANCE,
    shapes: pythonRaylibShapes(world ? rules3d : rules2d),
    palette: PGZERO_PALETTE,
    descriptor: world ? PYTHON_RAYLIB3D_PRESENTATION : PYTHON_RAYLIB2D_PRESENTATION,
    controls: simulatorControls(world ? rules3d : rules2d),
    authoringControls,
    clock: {
      now: () => time,
      setTimer(run: () => void, ms: number) {
        const id = nextTimer++
        timers.set(id, { at: time + ms, run })
        return id
      },
      clearTimer(id: unknown) {
        timers.delete(id as number)
      },
    },
  }
  const bridge = world
    ? createPythonRaylib3dRuntimeBridge(options)
    : createPythonRaylib2dRuntimeBridge(options)
  const inputs: PlayerInput[] = []
  bridge.subscribeInput((input) => inputs.push(input))
  function advance(ms = PGZERO_INTENT_INTERVAL_MS + 1) {
    const end = time + ms
    for (;;) {
      const due = [...timers]
        .filter(([, timer]) => timer.at <= end)
        .sort((a, b) => a[1].at - b[1].at)[0]
      if (!due) break
      timers.delete(due[0])
      time = Math.max(time, due[1].at)
      due[1].run()
    }
    time = end
  }
  const send = (input: PgzeroPresentationInput) => {
    for (const listener of listeners) listener(input)
    advance()
  }
  return {
    bridge,
    inputs,
    batches,
    key: (key: string, down = true) => send({ kind: 'key', key, down }),
    pointer: (x: number, y: number, down = true) => send({ kind: 'pointer', x, y, down }),
  }
}

const actors = (batches: PgzeroPresentationBatch[]) =>
  batches.flatMap((batch) => batch.operations.filter((operation) => operation.op === 'actor'))

describe('ponte de canvas com os motores do Raylib: recusas', () => {
  test('descritor, dimensão e motor de outra extensão são recusados', () => {
    const base2d = {
      target: target([], new Set()),
      definitions: PGZERO_DEFINITIONS,
      appearance: RAYLIB2D_APPEARANCE,
      shapes: pythonRaylibShapes(rules2d),
      palette: PGZERO_PALETTE,
      controls: simulatorControls(rules2d),
    }
    // O descritor de um motor nunca vale no outro, nem o 3D no 2D.
    for (const descriptor of [PYTHON_PYGAME_PRESENTATION, PYTHON_RAYLIB3D_PRESENTATION])
      expect(() => createPythonRaylib2dRuntimeBridge({ ...base2d, descriptor })).toThrow(
        PresentationError,
      )
    // O Raylib 3D exige regras e controles 3D.
    expect(() =>
      createPythonRaylib3dRuntimeBridge({
        ...base2d,
        descriptor: PYTHON_RAYLIB3D_PRESENTATION,
      }),
    ).toThrow(/regras 3D do Raylib 3D/)
    // A camada do Raylib nunca recebe as texturas do jogo.
    expect(() =>
      createPythonRaylib2dRuntimeBridge({
        ...base2d,
        appearance: PGZERO_APPEARANCE,
        descriptor: PYTHON_RAYLIB2D_PRESENTATION,
      }),
    ).toThrow(/Raylib 2D a aparência da partida não usa imagem/)
  })

  test('o handle de uma extensão nunca vale na outra, e o de uma execução antiga é recusado', () => {
    const two = setup(false)
    const three = setup(true)
    const handle2d = two.bridge.createReplica(view(1))
    const handle3d = three.bridge.createReplica(view(1, { kind: KIND_3D.hero }))
    expect(handle2d.engineId).toBe('python-raylib-2d')
    expect(handle3d.engineId).toBe('python-raylib-3d')
    expect(() => three.bridge.applyReplica(handle2d, view(1))).toThrow(
      expect.objectContaining({ code: 'ENGINE_MISMATCH' }),
    )
    expect(() => two.bridge.applyReplica(handle3d, view(1))).toThrow(
      expect.objectContaining({ code: 'ENGINE_MISMATCH' }),
    )
    two.bridge.restart()
    expect(() => two.bridge.applyReplica(handle2d, view(1))).toThrow(
      expect.objectContaining({ code: 'STALE_HANDLE' }),
    )
  })

  test('sem a concessão do dono não sai entrada; o ator de outra pessoa nunca é concedido', () => {
    const { bridge, inputs, key } = setup(true)
    const own = bridge.createReplica(view(1, { kind: KIND_3D.hero }))
    const other = bridge.createReplica(view(2, { own: false, kind: KIND_3D.hero }))
    key('ArrowUp')
    expect(inputs).toEqual([])
    expect(() => bridge.acquirePlayerControls(other)).toThrow(
      expect.objectContaining({ code: 'UNKNOWN_HANDLE' }),
    )
    expect(() => bridge.followPlayer(other)).toThrow(
      expect.objectContaining({ code: 'UNKNOWN_HANDLE' }),
    )
    const release = bridge.acquirePlayerControls(own)
    key('ArrowUp', false)
    key('ArrowUp')
    expect(inputs.at(-1)?.values).toEqual([0, -1, 0])
    // Soltar a concessão (fim da execução) zera a direção na hora: nada fica preso.
    release()
    expect(inputs.at(-1)?.values).toEqual([0, 0, 0])
  })

  test('pausar solta a direção e nada mais sai até retomar', () => {
    const { bridge, inputs, key } = setup(false)
    bridge.acquirePlayerControls(bridge.createReplica(view(1)))
    key('ArrowRight')
    expect(inputs.at(-1)?.values.slice(0, 2)).toEqual([1, 0])
    bridge.stop()
    expect(inputs.at(-1)?.values.slice(0, 2)).toEqual([0, 0])
    const count = inputs.length
    key('ArrowLeft')
    expect(inputs).toHaveLength(count)
    bridge.resume()
    key('ArrowLeft', false)
    key('ArrowLeft')
    expect(inputs.at(-1)?.values.slice(0, 2)).toEqual([-1, 0])
  })
})

describe('ponte de canvas com os motores do Raylib: a camada', () => {
  test('Raylib 2D: pixels da janela a partir do centro, y para baixo, tamanho do collider', async () => {
    const { bridge, batches } = setup(false)
    bridge.createReplica(view(1))
    await bridge.flush()
    const [actor] = actors(batches)
    expect(actor).toMatchObject({ x: 64, y: -96, image: null, label: 'Jogador 1' })
    expect(actor && 'z' in actor).toBe(false)
  })

  test('Raylib 3D: o ponto do mundo com z, tamanho em unidades, sem giro, e o cenário fica com o jogo', async () => {
    const { bridge, batches } = setup(true)
    bridge.createReplica(view(1, { kind: KIND_3D.hero, position: [1.5, 0.75, -2] }))
    bridge.createReplica(view(100, { own: false, kind: KIND_3D.ground, position: [0, -0.2, 0] }))
    await bridge.flush()
    const [hero, ground] = actors(batches)
    // A cápsula do herói (raio 0,35, meia altura 0,4): 0,7 de largura e 1,5 de altura.
    expect(hero).toMatchObject({ x: 1.5, y: 0.75, z: -2, w: 0.7, h: 1.5, angle: 0 })
    expect(hero?.visible).toBe(true)
    // O chão continua na partida, mas a camada não pinta nada por cima do jogo.
    expect(ground).toMatchObject({ z: 0, visible: false })
  })

  test('Raylib 2D: o toque chega no mundo do jogo e a vista seguir não o desfaz como zoom', () => {
    const { bridge, inputs, pointer } = setup(false)
    const own = bridge.createReplica(view(1))
    bridge.acquirePlayerControls(own)
    bridge.followPlayer(own)
    // O próprio ator está em (64, −96) do mundo; o dedo em (0, −96): a direção é para a esquerda.
    pointer(0, -96)
    expect(inputs.at(-1)?.values.slice(0, 2)).toEqual([-1, 0])
    pointer(0, -96, false)
    expect(inputs.at(-1)?.values.slice(0, 2)).toEqual([0, 0])
  })

  test('Raylib 3D: as setas e o toque saem como a direção do mundo (para cima é −z)', () => {
    const { bridge, inputs, key, pointer } = setup(true)
    bridge.acquirePlayerControls(bridge.createReplica(view(1, { kind: KIND_3D.hero })))
    key('ArrowRight')
    expect(inputs.at(-1)?.values).toEqual([1, 0, 0])
    key('ArrowRight', false)
    expect(inputs.at(-1)?.values).toEqual([0, 0, 0])
    // O toque é um controle: do centro da tela até o dedo, sem depender da câmera do jogo.
    pointer(0, -120)
    expect(inputs.at(-1)?.values).toEqual([0, -1, 0])
    pointer(0, -120, false)
    expect(inputs.at(-1)?.values).toEqual([0, 0, 0])
  })

  test('os adaptadores finos montam sobre a ponte de cada extensão', async () => {
    const bridge2d = setup(false).bridge
    const bridge3d = setup(true).bridge
    if (bridge2d.engineId !== 'python-raylib-2d' || bridge3d.engineId !== 'python-raylib-3d')
      throw new Error('A ponte de cada extensão tem o próprio motor.')
    const two = createPythonRaylib2dAdapter(bridge2d)
    const three = createPythonRaylib3dAdapter(bridge3d)
    await two.attach({ playerSlot: 1, rules: rules2d })
    await three.attach({ playerSlot: 1, rules: rules3d })
    expect(two.descriptor).toEqual(PYTHON_RAYLIB2D_PRESENTATION)
    expect(three.descriptor).toEqual(PYTHON_RAYLIB3D_PRESENTATION)
    two.detach()
    three.detach()
  })
})
