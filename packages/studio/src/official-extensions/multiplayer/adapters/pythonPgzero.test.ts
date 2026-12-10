import { describe, expect, test } from 'bun:test'
import { validateRules } from '@sistemazero/core/multiplayer'
import type { PgzeroPresentationInput } from '../../../runtime/python/pgzero/presentationProtocol'
import { simulatorControls } from '../simulator/rulesControls'
import {
  PGZERO_APPEARANCE,
  PGZERO_DEFINITIONS,
  PGZERO_PRIVATE_FIELD,
  PGZERO_TEAMS,
} from './__fixtures__/pgzero/appearance'
import { PGZERO_PALETTE, pgzeroRules } from './__fixtures__/pgzero/rules'
import { createPythonPgzeroAdapter, PYTHON_PGZERO_PRESENTATION } from './pythonPgzero'
import { createPythonPgzeroRuntimeBridge, pythonPgzeroShapes } from './pythonPgzeroRuntimeBridge'

const checked = validateRules(pgzeroRules('cooperative'))
if (!checked.ok) throw new Error(JSON.stringify(checked.diagnostics))
const rules = checked.value

function attached() {
  const listeners = new Set<(input: PgzeroPresentationInput) => void>()
  const bridge = createPythonPgzeroRuntimeBridge({
    target: {
      apply: () => {},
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
    controls: simulatorControls(rules),
    teams: PGZERO_TEAMS,
    privateField: PGZERO_PRIVATE_FIELD,
  })
  const adapter = createPythonPgzeroAdapter(bridge)
  const press = (key: string, down = true) => {
    for (const listener of listeners) listener({ kind: 'key', key, down })
  }
  return { adapter, bridge, press }
}

describe('adaptador fino do Pygame Zero', () => {
  test('o descritor é o do Pygame Zero: 2D, 32 pixels por unidade, y para baixo, centro da tela', () => {
    expect(createPythonPgzeroAdapter(attached().bridge).descriptor).toEqual({
      engineId: 'python-pgzero',
      dimension: '2d',
      unitsPerKernelUnit: 32,
      verticalAxis: 'y-down',
      origin: 'stage-center',
    })
  })

  test('recusa regras 3D na ligação', async () => {
    const { adapter } = attached()
    await expect(
      adapter.attach({ playerSlot: 1, rules: { ...rules, dimension: '3d' } }),
    ).rejects.toThrow(expect.objectContaining({ code: 'ENGINE_MISMATCH' }))
  })

  test('pausar cancela o botão ainda não enviado e não o usa ao retomar', async () => {
    const { adapter, bridge, press } = attached()
    await adapter.attach({ playerSlot: 1, rules })
    try {
      press(' ')
      bridge.stop()
      expect(adapter.collectInput(1).some((input) => input.action === 'turbo')).toBe(false)
      bridge.resume()
      expect(adapter.collectInput(2).some((input) => input.action === 'turbo')).toBe(false)
      press(' ', false)
      await new Promise((done) => setTimeout(done, 40))
      press(' ')
      expect(adapter.collectInput(3).some((input) => input.action === 'turbo')).toBe(true)
    } finally {
      adapter.detach()
      bridge.dispose()
    }
  })

  test('a direção segura vale por tick, e parar a zera', async () => {
    const { adapter, bridge, press } = attached()
    await adapter.attach({ playerSlot: 1, rules })
    try {
      press('ArrowRight')
      expect(adapter.collectInput(1)).toContainEqual(
        expect.objectContaining({ action: 'move', values: [1, 0] }),
      )
      expect(adapter.collectInput(2)).toContainEqual(
        expect.objectContaining({ action: 'move', values: [1, 0] }),
      )
      bridge.stop()
      bridge.resume()
      expect(
        adapter
          .collectInput(3)
          .some((input) => input.action === 'move' && input.values.some((value) => value !== 0)),
      ).toBe(false)
    } finally {
      adapter.detach()
      bridge.dispose()
    }
  })
})
