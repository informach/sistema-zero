/**
 * A ponte de canvas comum com o motor `python-pygame` (MP-41): o motor é parâmetro, nada vale entre
 * motores, o pygame-ce recusa imagem na aparência e as concessões do dono (execução protegida)
 * valem como no Pygame Zero: a ponte começa sem controles e só aceita um ator próprio e vivo.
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
import { PGZERO_APPEARANCE, PGZERO_DEFINITIONS } from './__fixtures__/pgzero/appearance'
import { PGZERO_PALETTE, pgzeroRules } from './__fixtures__/pgzero/rules'
import { PYGAME_APPEARANCE } from './__fixtures__/pygame/appearance'
import {
  createPythonCanvasRuntimeBridge,
  PGZERO_INTENT_INTERVAL_MS,
} from './pythonCanvasRuntimeBridge'
import { PYTHON_PGZERO_PRESENTATION } from './pythonPgzeroPresentation'
import { createPythonPgzeroRuntimeBridge } from './pythonPgzeroRuntimeBridge'
import { createPythonPygameAdapter } from './pythonPygame'
import { PYTHON_PYGAME_PRESENTATION } from './pythonPygamePresentation'
import { createPythonPygameRuntimeBridge, pythonPygameShapes } from './pythonPygameRuntimeBridge'

const checked = validateRules(pgzeroRules('cooperative'))
if (!checked.ok) throw new Error(JSON.stringify(checked.diagnostics))
const rules = checked.value
const controls = simulatorControls(rules)

function view(entityId: number, own = true): AuthorizedEntityView {
  return {
    entityId,
    ownerSlot: own ? 1 : 2,
    position: [2, 3, 0],
    rotation: [0, 0, 0, 1],
    presentation: { kind: 0, owned: own },
  }
}

function target(
  batches: PgzeroPresentationBatch[],
  listeners: Set<(input: PgzeroPresentationInput) => void>,
) {
  return {
    apply(batch: PgzeroPresentationBatch) {
      batches.push(readPgzeroPresentationBatch(JSON.parse(JSON.stringify(batch))))
    },
    subscribeInput(listener: (input: PgzeroPresentationInput) => void) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}

/** Relógio manual: a fila de intenções (30 por segundo) sai só quando o teste avança. */
function setup(authoringControls = true) {
  let time = 10_000
  const timers = new Map<number, { at: number; run(): void }>()
  let nextTimer = 1
  const listeners = new Set<(input: PgzeroPresentationInput) => void>()
  const batches: PgzeroPresentationBatch[] = []
  const bridge = createPythonPygameRuntimeBridge({
    target: target(batches, listeners),
    definitions: PGZERO_DEFINITIONS,
    appearance: PYGAME_APPEARANCE,
    shapes: pythonPygameShapes(rules),
    palette: PGZERO_PALETTE,
    descriptor: PYTHON_PYGAME_PRESENTATION,
    controls,
    authoringControls,
    clock: {
      now: () => time,
      setTimer(run, ms) {
        const id = nextTimer++
        timers.set(id, { at: time + ms, run })
        return id
      },
      clearTimer(id) {
        timers.delete(id as number)
      },
    },
  })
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

describe('ponte de canvas com o motor do pygame-ce', () => {
  test('o descritor e a aparência são do pygame-ce: imagem e outro motor são recusados', () => {
    const base = {
      target: target([], new Set()),
      definitions: PGZERO_DEFINITIONS,
      shapes: pythonPygameShapes(rules),
      palette: PGZERO_PALETTE,
      controls,
    }
    // A camada do pygame-ce nunca recebe as imagens do jogo.
    expect(() =>
      createPythonPygameRuntimeBridge({
        ...base,
        appearance: PGZERO_APPEARANCE,
        descriptor: PYTHON_PYGAME_PRESENTATION,
      }),
    ).toThrow(/não usa imagem/)
    // O descritor de um motor nunca vale no outro.
    expect(() =>
      createPythonPygameRuntimeBridge({
        ...base,
        appearance: PYGAME_APPEARANCE,
        descriptor: PYTHON_PGZERO_PRESENTATION,
      }),
    ).toThrow(PresentationError)
    expect(() =>
      createPythonPgzeroRuntimeBridge({
        ...base,
        appearance: PYGAME_APPEARANCE,
        descriptor: PYTHON_PYGAME_PRESENTATION,
      }),
    ).toThrow(PresentationError)
    expect(() =>
      createPythonCanvasRuntimeBridge('python-turtle' as 'python-pygame', {
        ...base,
        appearance: PYGAME_APPEARANCE,
        descriptor: PYTHON_PYGAME_PRESENTATION,
      }),
    ).toThrow(PresentationError)
  })

  test('o handle de um motor nunca vale no outro, e o descarte de uma ponte não toca na outra', async () => {
    const pgzeroBatches: PgzeroPresentationBatch[] = []
    const pgzero = createPythonPgzeroRuntimeBridge({
      target: target(pgzeroBatches, new Set()),
      definitions: PGZERO_DEFINITIONS,
      appearance: PGZERO_APPEARANCE,
      shapes: pythonPygameShapes(rules),
      palette: PGZERO_PALETTE,
      descriptor: PYTHON_PGZERO_PRESENTATION,
      controls,
    })
    const { bridge, batches } = setup()
    try {
      expect(bridge.engineId).toBe('python-pygame')
      const own = bridge.createReplica(view(1))
      const foreign = pgzero.createReplica(view(1))
      expect(own.engineId).toBe('python-pygame')
      expect(() => bridge.applyReplica(foreign, view(1))).toThrow(/outro motor/)
      expect(() => pgzero.applyReplica(own, view(1))).toThrow(/outro motor/)
      pgzero.dispose()
      bridge.applyReplica(own, view(1))
      await bridge.flush()
      const actor = batches
        .flatMap((batch) => batch.operations)
        .filter((operation) => operation.op === 'actor')
        .at(-1)
      // Sem imagem: a nave é o formato do collider, com o nome da vaga.
      expect(actor).toMatchObject({ op: 'actor', image: null, label: 'Jogador 1' })
    } finally {
      bridge.dispose()
      pgzero.dispose()
    }
  })

  test('o adaptador fino do pygame-ce usa a base comum com o descritor dele', () => {
    const { bridge } = setup(false)
    try {
      expect(createPythonPygameAdapter(bridge).descriptor).toEqual({
        engineId: 'python-pygame',
        dimension: '2d',
        unitsPerKernelUnit: 32,
        verticalAxis: 'y-down',
        origin: 'stage-center',
      })
    } finally {
      bridge.dispose()
    }
  })
})

describe('controles nativos do dono do pygame-ce', () => {
  test('começa sem controles e recusa o controle de outro jogador', () => {
    const { bridge, inputs, key, pointer } = setup()
    try {
      const own = bridge.createReplica(view(1))
      const other = bridge.createReplica(view(2, false))
      key('ArrowRight')
      key(' ')
      pointer(200, 0)
      expect(bridge.press('turbo')).toBe(false)
      expect(inputs).toHaveLength(0)
      expect(() => bridge.acquirePlayerControls(other)).toThrow()
      expect(() => bridge.followPlayer(other)).toThrow()
      expect(() => bridge.acquirePlayerControls({ ...own })).toThrow()
      const release = bridge.acquirePlayerControls(own)
      key('ArrowRight')
      expect(inputs.at(-1)?.values).toEqual([1, 0])
      release()
      expect(inputs.at(-1)?.values).toEqual([0, 0])
      const count = inputs.length
      key('ArrowLeft')
      key(' ')
      expect(bridge.press('turbo')).toBe(false)
      expect(inputs).toHaveLength(count)
    } finally {
      bridge.dispose()
    }
  })

  test('pausa solta as teclas; parar e descartar não revivem a concessão', () => {
    const { bridge, inputs, key } = setup()
    try {
      const own = bridge.createReplica(view(1))
      bridge.acquirePlayerControls(own)
      key('ArrowRight')
      bridge.stop()
      expect(inputs.at(-1)?.values).toEqual([0, 0])
      const count = inputs.length
      key('ArrowLeft')
      bridge.resume()
      expect(inputs).toHaveLength(count)
      bridge.restart()
      expect(() => bridge.acquirePlayerControls(own)).toThrow()
    } finally {
      bridge.dispose()
    }
    expect(() => bridge.createReplica(view(1))).toThrow(/pygame-ce já foi descartada/)
  })
})
