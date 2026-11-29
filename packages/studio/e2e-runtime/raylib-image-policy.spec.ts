import { expect, test } from '@playwright/test'
import { compareRaylibImages } from '../scripts/raylib/tests/image-comparison'
import policy from '../scripts/raylib/tests/image-comparison-policy.json' with { type: 'json' }

test('o critério nativo aceita diferença pequena e recusa forma, posição, cor e tamanho errados', async ({
  page,
}) => {
  await page.goto('/provider')
  const pictures = await page.evaluate(() => {
    const draw = (variant: 'reference' | 'edge' | 'position' | 'shape' | 'color' | 'size') => {
      const canvas = document.createElement('canvas')
      canvas.width = variant === 'size' ? 181 : 180
      canvas.height = 100
      const context = canvas.getContext('2d')!
      context.fillStyle = '#101020'
      context.fillRect(0, 0, canvas.width, canvas.height)
      context.fillStyle = variant === 'color' ? '#22cc44' : '#ee6622'
      context.fillRect(variant === 'position' ? 30 : 20, 20, variant === 'shape' ? 20 : 60, 60)
      if (variant === 'edge') {
        context.fillStyle = '#ffffff'
        context.fillRect(0, 0, 1, 1)
      }
      return canvas.toDataURL('image/png')
    }
    return {
      reference: draw('reference'),
      edge: draw('edge'),
      position: draw('position'),
      shape: draw('shape'),
      color: draw('color'),
      size: draw('size'),
    }
  })
  const identical = await page.evaluate(compareRaylibImages, {
    reference: pictures.reference,
    actual: pictures.reference,
    policy,
  })
  expect(identical).toMatchObject({ count: 0, accepted: true })
  const edge = await page.evaluate(compareRaylibImages, {
    reference: pictures.reference,
    actual: pictures.edge,
    policy,
  })
  expect(edge.count).toBe(1)
  expect(edge.accepted).toBe(true)
  for (const variant of ['position', 'shape', 'color', 'size'] as const) {
    const result = await page.evaluate(compareRaylibImages, {
      reference: pictures.reference,
      actual: pictures[variant],
      policy,
    })
    expect(result.accepted, `${variant}: ${JSON.stringify(result)}`).toBe(false)
  }
})
