import { expect, test } from 'bun:test'
import { falaNaPausa } from './emenda'

test('Uma fala isolada da voz guia não pode sobreviver na troca para o Dedé', () => {
  const pcm = Buffer.alloc(96000)
  pcm.fill(22, 24000, 88000)
  expect(falaNaPausa(pcm, 'antes', 1)).toBe(true)
  expect(falaNaPausa(Buffer.from(pcm).reverse(), 'depois', 1)).toBe(true)
})

test('O começo de Ah, Dedé! chega antes do alinhamento e pertence à palavra vizinha', () => {
  const pcm = Buffer.alloc(96000)
  pcm.fill(22, 67000)
  expect(falaNaPausa(pcm, 'depois', 1)).toBe(false)
  expect(falaNaPausa(Buffer.from(pcm).reverse(), 'antes', 1)).toBe(false)
})
