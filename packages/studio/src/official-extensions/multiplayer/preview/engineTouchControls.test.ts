import { expect, test } from 'bun:test'
import { type EngineTouchEvent, engineTouchButtons } from '../adapters/engineTouchInput'
import { createEngineTouchControls } from './engineTouchControls'

function withTouchPoints<T>(points: number, run: () => T): T {
  const original = Object.getOwnPropertyDescriptor(navigator, 'maxTouchPoints')
  Object.defineProperty(navigator, 'maxTouchPoints', { value: points, configurable: true })
  try {
    return run()
  } finally {
    if (original) Object.defineProperty(navigator, 'maxTouchPoints', original)
    else Reflect.deleteProperty(navigator, 'maxTouchPoints')
  }
}

test('MP-36 a 38: o toque dos motores 3D tem alvos grandes, aparece só sob controle e sai limpo', () => {
  withTouchPoints(1, () => {
    const control = createEngineTouchControls(window)
    const events: EngineTouchEvent[] = []
    control.subscribeControls(
      { movement: true, jump: true, buttons: engineTouchButtons(2) },
      (event) => events.push(event),
    )
    try {
      // Sem o personagem da vaga sob controle, nada na tela.
      expect(document.querySelector('[data-multiplayer-touch]') === null).toBe(true)
      control.setEnabled(true)
      const surface = document.querySelector('[data-multiplayer-touch]')
      expect(surface?.getAttribute('aria-label')).toBe('Controles do jogador')
      const buttons = [
        ...document.querySelectorAll<HTMLButtonElement>('[data-multiplayer-touch] button'),
      ]
      expect(buttons.map((button) => button.getAttribute('aria-label'))).toEqual([
        'Andar para a frente',
        'Andar para a esquerda',
        'Andar para trás',
        'Andar para a direita',
        'Pular',
        'Ação A',
        'Ação B',
      ])
      // Alvos grandes para a mão da criança (o 2D usa 48 px).
      for (const button of buttons) {
        expect(Number.parseInt(button.style.minWidth, 10)).toBeGreaterThanOrEqual(56)
        expect(Number.parseInt(button.style.minHeight, 10)).toBeGreaterThanOrEqual(56)
        expect(button.style.touchAction).toBe('none')
      }
      const byLabel = (label: string) =>
        buttons.find((b) => b.getAttribute('aria-label') === label)!
      byLabel('Andar para a direita').click()
      byLabel('Pular').click()
      byLabel('Ação B').click()
      expect(events).toEqual([
        { control: 'right', index: 0, pressed: true },
        { control: 'right', index: 0, pressed: false },
        { control: 'jump', index: 0, pressed: true },
        { control: 'jump', index: 0, pressed: false },
        { control: 'button', index: 1, pressed: true },
        { control: 'button', index: 1, pressed: false },
      ])
      // Pausa ou personagem solto: a superfície sai e não manda nada.
      control.setEnabled(false)
      byLabel('Pular').click()
      expect(events).toHaveLength(6)
      expect(surface?.isConnected).toBe(false)
      control.dispose()
      control.setEnabled(true)
      expect(document.querySelector('[data-multiplayer-touch]') === null).toBe(true)
      expect(() =>
        control.subscribeControls({ movement: true, jump: false, buttons: [] }, () => {}),
      ).toThrow()
    } finally {
      control.dispose()
    }
  })
})

test('sem tela de toque (teclado e mouse), a superfície não aparece', () => {
  withTouchPoints(0, () => {
    const control = createEngineTouchControls(window)
    control.subscribeControls({ movement: true, jump: true, buttons: [] }, () => {})
    try {
      control.setEnabled(true)
      expect(document.querySelector('[data-multiplayer-touch]') === null).toBe(true)
    } finally {
      control.dispose()
    }
  })
})
