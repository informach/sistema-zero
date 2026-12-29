import { expect, test } from 'bun:test'
import { casas, comparacaoDeTamanho, medidasEmCasas } from './tamanhoComparado'

const caixa = (w: number, h: number, d: number) => ({
  min: [0, 0, 0] as [number, number, number],
  max: [w, h, d] as [number, number, number],
})

test('as medidas saem em casas, de meia em meia', () => {
  expect(medidasEmCasas(caixa(6.1, 0.9, 3.3))).toEqual({ largura: 6, altura: 1, fundo: 3.5 })
  expect(casas(0.5)).toBe('meia casa')
  expect(casas(1)).toBe('1 casa')
  expect(casas(2.5)).toBe('2 casas e meia')
})

test('a comparação diz quantas vezes, com "quase" quando não bate', () => {
  const drone = { nome: 'drone', bounds: caixa(5.7, 1, 3) }
  const robo = { nome: 'robô', bounds: caixa(2, 3, 1) }
  expect(comparacaoDeTamanho(drone, robo, 'largura')).toBe(
    'A peça drone tem quase 3 vezes a largura da peça robô.',
  )
  expect(comparacaoDeTamanho(drone, robo, 'altura')).toBe(
    'A peça robô tem 3 vezes a altura da peça drone.',
  )
  expect(comparacaoDeTamanho(robo, { nome: 'caixa', bounds: caixa(2.1, 1, 1) }, 'largura')).toBe(
    'A peça robô tem a mesma largura da peça caixa.',
  )
})
