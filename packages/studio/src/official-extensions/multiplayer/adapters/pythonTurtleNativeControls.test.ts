import { describe, expect, test } from 'bun:test'
import { type PlayerInput, validateRules } from '@sistemazero/core/multiplayer'
import type { AuthorizedEntityView } from '../adapter-runtime-contract'
import { simulatorControls } from '../simulator/rulesControls'
import { TURTLE_APPEARANCE, TURTLE_DEFINITIONS } from './__fixtures__/turtle/appearance'
import { TURTLE_DRAWING_BUDGET, TURTLE_PALETTE, turtleRules } from './__fixtures__/turtle/rules'
import { PYTHON_TURTLE_PRESENTATION } from './pythonTurtlePresentation'
import { createPythonTurtleRuntimeBridge } from './pythonTurtleRuntimeBridge'

const checked = validateRules(turtleRules('cooperative'))
if (!checked.ok) throw new Error(JSON.stringify(checked.diagnostics))
const controls = simulatorControls(checked.value)
function view(entityId: number, own = true): AuthorizedEntityView {
  return {
    entityId,
    ownerSlot: own ? 1 : 2,
    position: [2, 3, 0],
    rotation: [0, 0, 0, 1],
    presentation: { kind: 0, owned: own, 'field.cor': 0, 'field.linha': 0 },
  }
}
function setup(authoringControls = true) {
  let listener: ((key: string, down: boolean) => void) | null = null
  const bridge = createPythonTurtleRuntimeBridge({
    target: {
      apply() {},
      subscribeKeys(next) {
        listener = next
        return () => {
          listener = null
        }
      },
    },
    definitions: TURTLE_DEFINITIONS,
    appearance: TURTLE_APPEARANCE,
    palette: TURTLE_PALETTE,
    descriptor: PYTHON_TURTLE_PRESENTATION,
    controls,
    drawingBudget: TURTLE_DRAWING_BUDGET,
    authoringControls,
  })
  const inputs: PlayerInput[] = []
  bridge.subscribeInput((input) => inputs.push(input))
  return { bridge, inputs, key: (key: string, down = true) => listener?.(key, down) }
}

describe('controles nativos do dono do Turtle', () => {
  test('começa sem controles e só aceita uma referência real própria', () => {
    const { bridge, inputs, key } = setup()
    try {
      const own = bridge.createReplica(view(1))
      const other = bridge.createReplica(view(2, false))
      key('ArrowRight')
      key(' ')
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
      expect(inputs).toHaveLength(count)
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
      key('ArrowLeft')
      expect(inputs).toHaveLength(restarted)
    } finally {
      bridge.dispose()
    }
  })
  test('câmera independente restaura a escolha pessoal e ignora limpeza antiga', async () => {
    const { bridge, key } = setup()
    try {
      const own = bridge.createReplica(view(1))
      const old = bridge.followPlayer(own)
      const current = bridge.followPlayer(own)
      old()
      expect(bridge.personal().camera).toBe('seguir')
      current()
      expect(bridge.personal().camera).toBe('quadro')
      const follow = bridge.followPlayer(own)
      key('c')
      follow()
      expect(bridge.personal().camera).toBe('seguir')
      await bridge.flush()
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
