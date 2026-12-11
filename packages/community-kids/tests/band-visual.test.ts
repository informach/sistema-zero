import { expect, test } from 'bun:test'
import { bandVisual, jeitoDeProjeto, jeitoPequeno, tamanhoFx } from '@/lib/band-visual'

test('as quatro faixas com proposta visual têm apresentação própria; as demais seguem as telas comuns', () => {
  expect(bandVisual('faisca')).toBe('faisca')
  expect(bandVisual('explorador')).toBe('explorador')
  expect(bandVisual('construtor')).toBe('construtor')
  expect(bandVisual('inventor')).toBe('inventor')
  expect(bandVisual('arquiteto')).toBeNull()
  expect(bandVisual(null)).toBeNull()
  expect(bandVisual(undefined)).toBeNull()
})

test('o jeito pequeno (caminho em curva, blocos de cor) é só da Faísca e do Explorador', () => {
  expect(jeitoPequeno('faisca')).toBe(true)
  expect(jeitoPequeno('explorador')).toBe(true)
  expect(jeitoPequeno('construtor')).toBe(false)
  expect(jeitoPequeno('inventor')).toBe(false)
  expect(jeitoPequeno(null)).toBe(false)
})

test('o jeito de projeto é do Construtor e do Inventor', () => {
  expect(jeitoDeProjeto('construtor')).toBe(true)
  expect(jeitoDeProjeto('inventor')).toBe(true)
  expect(jeitoDeProjeto('explorador')).toBe(false)
  expect(jeitoDeProjeto('faisca')).toBe(false)
  expect(jeitoDeProjeto(null)).toBe(false)
})

test('cada faixa tem o seu tamanho de peça', () => {
  expect(tamanhoFx('faisca')).toBeNull()
  expect(tamanhoFx('explorador')).toBe('ex')
  expect(tamanhoFx('construtor')).toBe('co')
  expect(tamanhoFx('inventor')).toBe('in')
  expect(tamanhoFx(null)).toBeNull()
})
