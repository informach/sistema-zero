import { expect, test } from 'bun:test'
import { bandVisual, jeitoPequeno } from '@/lib/band-visual'

test('as três faixas com proposta visual têm apresentação própria; as demais seguem as telas comuns', () => {
  expect(bandVisual('faisca')).toBe('faisca')
  expect(bandVisual('explorador')).toBe('explorador')
  expect(bandVisual('construtor')).toBe('construtor')
  expect(bandVisual('inventor')).toBeNull()
  expect(bandVisual(null)).toBeNull()
  expect(bandVisual(undefined)).toBeNull()
})

test('o jeito pequeno (caminho em curva, blocos de cor) é só da Faísca e do Explorador', () => {
  expect(jeitoPequeno('faisca')).toBe(true)
  expect(jeitoPequeno('explorador')).toBe(true)
  expect(jeitoPequeno('construtor')).toBe(false)
  expect(jeitoPequeno(null)).toBe(false)
})
