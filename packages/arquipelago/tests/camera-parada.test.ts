import { expect, test } from 'bun:test'
import { teclado } from '../src/aventura/fisica/comandos'
import { controleAnalogico } from '../src/aventura/simulacao'

test('um keyup perdido não deixa a câmera girando para sempre nem corta a caminhada', () => {
  for (const tecla of ['q', 'r'] as const) {
    const entrada = teclado()
    entrada.receber('w', true)
    entrada.receber(tecla, true)
    expect(entrada.consumir()[tecla]).toBe(1)
    for (let i = 0; i < 90; i++) entrada.consumir()
    expect(entrada.consumir()).toEqual({ w: 1 })
    entrada.renovarGiro(tecla)
    expect(entrada.consumir()).toEqual({ w: 1 })
  }
})

test('girar com a tecla mantida não acumula comandos e soltar encerra no passo seguinte', () => {
  const entrada = teclado()
  entrada.receber('q', true)
  for (let i = 0; i < 600; i++) {
    if (i % 30 === 0) entrada.renovarGiro('q')
    expect(entrada.consumir().q).toBe(1)
    expect(entrada.pendente).toBe(false)
  }
  entrada.receber('q', false)
  expect(entrada.consumir().q).toBeUndefined()
  entrada.receber('r', true)
  entrada.receber('r', false)
  expect(entrada.consumir().r).toBe(1)
  expect(entrada.consumir().r).toBeUndefined()
  entrada.receber('r', true)
  entrada.limpar()
  entrada.renovarGiro('r')
  expect(entrada.consumir()).toEqual({})
})

test('a câmera só aceita o eixo direito depois do neutro, inclusive ao recuperar o foco', () => {
  const controle = controleAnalogico()
  const ler = (x: number) => {
    controle.atualizar({ axes: [0, 0, x, 0], buttons: [] })
    return controle.giro
  }
  expect(ler(-1)).toBe(0)
  expect(ler(0)).toBe(0)
  expect(ler(0.21)).toBe(0)
  expect(ler(-1)).toBe(1)
  expect(ler(-0.21)).toBe(0.21)
  expect(ler(-0.15)).toBe(0)
  expect(ler(1)).toBe(-1)
  controle.suspenderGiro()
  expect(ler(1)).toBe(0)
  ler(0)
  controle.atualizar(null)
  expect(ler(-1)).toBe(0)
  ler(0)
  expect(ler(Number.NaN)).toBe(0)
  expect(ler(Infinity)).toBe(0)
  expect(ler(2)).toBe(0)
})
