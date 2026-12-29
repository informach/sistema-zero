import { expect, test } from 'bun:test'
import { createLessonAsset } from '@sistemazero/pinta/assets'
import { resumoDoDesenho } from '../e2e-art-slots/fixtures/pinta-delivery-summary'

test('resumo da entrega nativa mantém pixels, quadros e camadas da animação', () => {
  const sprite = createLessonAsset('pixel-sprite', 16)
  if (sprite?.kind !== 'pixel-sprite') throw new Error('Sprite nativo esperado.')
  const animation = sprite.animations[0],
    first = animation?.frames[0]?.[0]
  if (!animation || !first) throw new Error('Quadro inicial ausente.')
  first.data[0] = 7
  first.data[1] = 3
  animation.frames.push([{ ...first, data: new Uint8Array(first.data.length) }])
  const summary = resumoDoDesenho(sprite)
  expect(summary.kind).toBe('pixel-sprite')
  expect(summary.frameWidth).toBe(16)
  expect(summary.animations[0]?.frames).toHaveLength(2)
  expect(summary.animations[0]?.frames[0]?.startsWith('7,3,')).toBe(true)
  expect(summary.animations[0]?.frames[1]?.split(',').every((pixel) => pixel === '0')).toBe(true)
})

test('outro tipo de raiz não finge ser uma animação entregue', () => {
  const background = createLessonAsset('pixel-background', 16)
  if (!background) throw new Error('Fundo nativo esperado.')
  expect(() => resumoDoDesenho(background)).toThrow('animação de pixels')
})
