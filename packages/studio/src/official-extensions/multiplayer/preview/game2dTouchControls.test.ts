import { expect, test } from 'bun:test'
import type { Game2dControlEvent } from '../adapters/game2dRuntimeBridge'
import { createGame2dTouchControls } from './game2dTouchControls'

test('touch surface belongs to the selected execution and releases its DOM and intent listener', () => {
  const original = Object.getOwnPropertyDescriptor(navigator, 'maxTouchPoints')
  Object.defineProperty(navigator, 'maxTouchPoints', { value: 1, configurable: true })
  const control = createGame2dTouchControls(window, { movement: {}, buttons: ['fire', 'jump'] })
  const events: Game2dControlEvent[] = []
  control.subscribeControls((event) => events.push(event))
  try {
    expect(document.querySelector('[aria-label="Controles do jogador"]') === null).toBe(true)
    control.setEnabled(true)
    const right = document.querySelector('[aria-label="Mover para a direita"]')
    if (!(right instanceof HTMLButtonElement)) throw new Error('Direcional ausente')
    expect(right.style.minWidth).toBe('48px')
    right.click() // Native assistive/keyboard activation, not a claim of hardware touch.
    expect(events).toEqual([
      { control: 'right', pressed: true },
      { control: 'right', pressed: false },
    ])
    control.setEnabled(false)
    right.click()
    expect(events).toHaveLength(2)
    expect(right.isConnected).toBe(false)
    control.setEnabled(true)
    right.click()
    expect(events).toHaveLength(4)
    control.dispose()
    control.setEnabled(true)
    right.click()
    expect(right.isConnected).toBe(false)
    expect(events).toHaveLength(4)
    expect(() => control.subscribeControls(() => {})).toThrow()
  } finally {
    control.dispose()
    if (original) Object.defineProperty(navigator, 'maxTouchPoints', original)
    else Reflect.deleteProperty(navigator, 'maxTouchPoints')
  }
})
