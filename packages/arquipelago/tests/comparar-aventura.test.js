import { expect, test } from 'bun:test'
import { comparar } from '../playground/comparar-aventura.mjs'

function amostra(inicio) {
  return {
    faixa: 'construtor',
    motor: { three: '184' },
    passo: 1 / 60,
    sementes: { ceu: 42 },
    referencia: { formas: [] },
    progresso: { selos: [1] },
    registros: Array.from({ length: 44 }, (_, i) => ({
      tick: inicio + i,
      p: [1, 2, 3],
      v: [0, 0, 0],
      teclas: ['w'],
      salto: false,
      apoio: true,
      joy: [0, 0],
      yaw: 0,
      contatos: [[0, 1, 0, 0, 1, 0]],
      formas: [1],
      modo: 'livre',
    })),
  }
}
test('a abertura varia, os comandos seguintes mantêm a cadência', () => {
  const b = amostra(170)
  b.registros[12].p[0] += 0.00009
  comparar(amostra(10), b)
  b.registros[23].tick++
  expect(() => comparar(amostra(10), b)).toThrow('Passo 24')
})
test('aponta a primeira divergência inclusive em contato, modo, progresso ou amostra inválida', () => {
  for (const campo of [
    { contatos: [[0, 1, 0, 0, 0, 0]] },
    { p: [1, 2, NaN] },
    { yaw: 0.0001 },
    { modo: 'nadar' },
    { formas: [2] },
    { teclas: [] },
    { apoio: false },
  ]) {
    const b = amostra(0)
    Object.assign(b.registros[8], campo)
    b.registros[15].salto = true
    expect(() => comparar(amostra(3), b)).toThrow('Passo 9')
  }
  const b = amostra(0)
  b.progresso.selos = []
  expect(() => comparar(amostra(0), b)).toThrow('progresso')
  b.registros.pop()
  expect(() => comparar(amostra(0), b)).toThrow()
})
