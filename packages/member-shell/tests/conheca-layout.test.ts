import { expect, test } from 'bun:test'
import { conhecaCardLayout } from '../src/lib/conheca-layout'

test('o cartão fica na janela e deixa o controle livre, inclusive com pouco espaço vertical', () => {
  for (const [width, height, target, contentHeight, actualHeight = contentHeight] of [
    [320, 568, { x: 200, y: 420, w: 104, h: 56 }, 490],
    [320, 900, { x: 190, y: 740, w: 114, h: 56 }, 450],
    [1280, 900, { x: 630, y: 0, w: 20, h: 900 }, 400],
    [390, 568, { x: 10, y: 10, w: 60, h: 60 }, 700],
    [320, 568, { x: 200, y: 420, w: 104, h: 56 }, 120, 600],
  ] as const) {
    const layout = conhecaCardLayout({ width, height }, target, contentHeight)
    const h = Math.min(actualHeight, layout.maxHeight)
    expect(layout.left >= 0 && layout.top >= 0).toBe(true)
    expect(layout.left + layout.width <= width && layout.top + h <= height).toBe(true)
    const intersects =
      layout.left < target.x + target.w &&
      layout.left + layout.width > target.x &&
      layout.top < target.y + target.h &&
      layout.top + h > target.y
    expect(intersects).toBe(false)
  }
})
