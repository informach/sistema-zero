import { describe, expect, test } from 'bun:test'
import { validateRules } from '@sistemazero/core/multiplayer'
import type { TurtlePresentationBatch } from '../../../runtime/python/turtle/presentationProtocol'
import { simulatorControls } from '../simulator/rulesControls'
import { TURTLE_APPEARANCE, TURTLE_DEFINITIONS } from './__fixtures__/turtle/appearance'
import { TURTLE_DRAWING_BUDGET, TURTLE_PALETTE, turtleRules } from './__fixtures__/turtle/rules'
import { createPythonTurtleAdapter, PYTHON_TURTLE_PRESENTATION } from './pythonTurtle'
import { createPythonTurtleRuntimeBridge } from './pythonTurtleRuntimeBridge'

const checked = validateRules(turtleRules('cooperative'))
if (!checked.ok) throw new Error(JSON.stringify(checked.diagnostics))
const rules = checked.value

function attached() {
  const keys = new Set<(key: string, down: boolean) => void>()
  const batches: TurtlePresentationBatch[] = []
  const bridge = createPythonTurtleRuntimeBridge({
    target: {
      apply: (batch) => batches.push(batch),
      subscribeKeys(listener) {
        keys.add(listener)
        return () => keys.delete(listener)
      },
    },
    definitions: TURTLE_DEFINITIONS,
    appearance: TURTLE_APPEARANCE,
    palette: TURTLE_PALETTE,
    descriptor: PYTHON_TURTLE_PRESENTATION,
    controls: simulatorControls(rules),
    drawingBudget: TURTLE_DRAWING_BUDGET,
  })
  const adapter = createPythonTurtleAdapter(bridge)
  const press = (key: string, down = true) => {
    for (const listener of keys) listener(key, down)
  }
  return { adapter, bridge, press, batches }
}

describe('adaptador fino do Turtle', () => {
  test('o descritor é o do Turtle: 2D, 20 pixels por unidade, y para cima, centro da tela', () => {
    expect(createPythonTurtleAdapter(attached().bridge).descriptor).toEqual({
      engineId: 'python-turtle',
      dimension: '2d',
      unitsPerKernelUnit: 20,
      verticalAxis: 'y-up',
      origin: 'stage-center',
    })
  })

  test('recusa regras 3D na ligação', async () => {
    const { adapter } = attached()
    await expect(
      adapter.attach({ playerSlot: 1, rules: { ...rules, dimension: '3d' } }),
    ).rejects.toThrow(expect.objectContaining({ code: 'ENGINE_MISMATCH' }))
  })

  test('pausar cancela a marca ainda não enviada e não a usa ao retomar', async () => {
    const { adapter, bridge, press } = attached()
    await adapter.attach({ playerSlot: 1, rules })
    try {
      press(' ')
      bridge.stop()
      expect(adapter.collectInput(1).some((input) => input.action === 'marcar')).toBe(false)
      bridge.resume()
      expect(adapter.collectInput(2).some((input) => input.action === 'marcar')).toBe(false)
      press(' ', false)
      press(' ')
      expect(adapter.collectInput(3).some((input) => input.action === 'marcar')).toBe(true)
    } finally {
      adapter.detach()
      bridge.dispose()
    }
  })
})
