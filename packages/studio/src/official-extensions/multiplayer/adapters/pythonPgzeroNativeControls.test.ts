import { describe, expect, test } from 'bun:test'
import { type PlayerInput, validateRules } from '@sistemazero/core/multiplayer'
import {
  type PgzeroPresentationBatch,
  type PgzeroPresentationInput,
  readPgzeroPresentationBatch,
} from '../../../runtime/python/pgzero/presentationProtocol'
import type { AuthorizedEntityView } from '../adapter-runtime-contract'
import { simulatorControls } from '../simulator/rulesControls'
import { PGZERO_APPEARANCE, PGZERO_DEFINITIONS } from './__fixtures__/pgzero/appearance'
import { PGZERO_PALETTE, pgzeroRules } from './__fixtures__/pgzero/rules'
import { PYTHON_PGZERO_PRESENTATION } from './pythonPgzeroPresentation'
import {
  createPythonPgzeroRuntimeBridge,
  PGZERO_INTENT_INTERVAL_MS,
  pythonPgzeroShapes,
} from './pythonPgzeroRuntimeBridge'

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

/** Relógio manual: a fila de intenções (30 por segundo) sai só quando o teste avança. */
function setup(authoringControls = true) {
  let time = 10_000
  const timers = new Map<number, { at: number; run(): void }>()
  let nextTimer = 1
  const listeners = new Set<(input: PgzeroPresentationInput) => void>()
  const batches: PgzeroPresentationBatch[] = []
  const bridge = createPythonPgzeroRuntimeBridge({
    target: {
      apply(batch) {
        batches.push(readPgzeroPresentationBatch(JSON.parse(JSON.stringify(batch))))
      },
      subscribeInput(listener) {
        listeners.add(listener)
        return () => listeners.delete(listener)
      },
    },
    definitions: PGZERO_DEFINITIONS,
    appearance: PGZERO_APPEARANCE,
    shapes: pythonPgzeroShapes(rules),
    palette: PGZERO_PALETTE,
    descriptor: PYTHON_PGZERO_PRESENTATION,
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

describe('controles nativos do dono do Pygame Zero', () => {
  test('começa sem controles e só aceita uma referência real própria', () => {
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
      pointer(-200, 0)
      expect(bridge.press('turbo')).toBe(false)
      expect(inputs).toHaveLength(count)
    } finally {
      bridge.dispose()
    }
  })

  test('com a concessão, o toque e os botões saem pela mesma fila limitada', () => {
    const { bridge, inputs, key, pointer } = setup()
    try {
      const own = bridge.createReplica(view(1))
      bridge.acquirePlayerControls(own)
      pointer(200, 0)
      expect(inputs.at(-1)?.action).toBe('move')
      expect(inputs.at(-1)?.values[0]).toBeGreaterThan(0)
      pointer(200, 0, false)
      expect(inputs.at(-1)?.values).toEqual([0, 0])
      key(' ')
      expect(inputs.at(-1)).toMatchObject({ action: 'turbo', values: [] })
    } finally {
      bridge.dispose()
    }
  })

  test('limpeza anterior não revoga a concessão atual nem transfere teclas', () => {
    const { bridge, inputs, key } = setup()
    try {
      const own = bridge.createReplica(view(1))
      const previous = bridge.acquirePlayerControls(own)
      key('ArrowRight')
      const current = bridge.acquirePlayerControls(own)
      expect(inputs.at(-1)?.values).toEqual([0, 0])
      previous()
      key('ArrowLeft')
      expect(inputs.at(-1)?.values).toEqual([-1, 0])
      current()
      expect(inputs.at(-1)?.values).toEqual([0, 0])
    } finally {
      bridge.dispose()
    }
  })

  test('pausa solta teclas; retomar exige um novo pressionamento', () => {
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
      key('ArrowLeft', false)
      key('ArrowLeft')
      expect(inputs.at(-1)?.values).toEqual([-1, 0])
    } finally {
      bridge.dispose()
    }
  })

  test('perda de dono, remoção e recomeço revogam sem reviver', () => {
    const { bridge, inputs, key } = setup()
    try {
      let own = bridge.createReplica(view(1))
      bridge.acquirePlayerControls(own)
      bridge.followPlayer(own)
      key('ArrowRight')
      bridge.applyReplica(own, view(1, false))
      expect(inputs.at(-1)?.values).toEqual([0, 0])
      expect(bridge.personal().camera).toBe('quadro')
      bridge.applyReplica(own, view(1))
      const count = inputs.length
      key('ArrowLeft')
      expect(inputs).toHaveLength(count)
      bridge.acquirePlayerControls(own)
      bridge.followPlayer(own)
      bridge.removeReplica(own)
      expect(bridge.personal().camera).toBe('quadro')
      expect(() => bridge.acquirePlayerControls(own)).toThrow()
      own = bridge.createReplica(view(1))
      bridge.acquirePlayerControls(own)
      bridge.followPlayer(own)
      key('ArrowRight')
      bridge.restart()
      expect(inputs.at(-1)?.values).toEqual([0, 0])
      expect(bridge.personal().camera).toBe('quadro')
      expect(() => bridge.followPlayer(own)).toThrow()
      bridge.createReplica(view(1))
      const restarted = inputs.length
      key('ArrowLeft', false)
      key('ArrowLeft')
      expect(inputs).toHaveLength(restarted)
    } finally {
      bridge.dispose()
    }
  })

  test('câmera concedida segue o próprio ator e ignora limpeza antiga', async () => {
    const { bridge, batches } = setup()
    try {
      const own = bridge.createReplica(view(1))
      const old = bridge.followPlayer(own)
      const current = bridge.followPlayer(own)
      old()
      expect(bridge.personal().camera).toBe('seguir')
      await bridge.flush()
      const last = [...(batches.at(-1)?.operations ?? [])]
        .reverse()
        .find((operation) => operation.op === 'view')
      expect(last).toMatchObject({ op: 'view', zoom: 2 })
      current()
      expect(bridge.personal().camera).toBe('quadro')
      const follow = bridge.followPlayer(own)
      bridge.toggleCamera()
      follow()
      expect(bridge.personal().camera).toBe('seguir')
    } finally {
      bridge.dispose()
    }
  })

  test('ponte anterior mantém controles automáticos e recusa a concessão autoral', () => {
    const { bridge, inputs, key } = setup(false)
    try {
      const own = bridge.createReplica(view(1))
      key('ArrowRight')
      expect(inputs.at(-1)?.values).toEqual([1, 0])
      expect(() => bridge.acquirePlayerControls(own)).toThrow()
      expect(() => bridge.followPlayer(own)).toThrow()
    } finally {
      bridge.dispose()
    }
  })
})
