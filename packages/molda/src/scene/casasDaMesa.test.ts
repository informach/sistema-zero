import { describe, expect, test } from 'bun:test'
import {
  casaDaCoordenada,
  centroDaCasa,
  colunaDaMesa,
  letraDaLinha,
  linhaDaMesa,
  MESA_CASAS,
  nomeDaCasa,
  ondeEstaNaMesa,
} from './casasDaMesa'

describe('as casas da mesa', () => {
  test('as linhas em letra, como numa tabela', () => {
    expect(letraDaLinha(0)).toBe('A')
    expect(letraDaLinha(25)).toBe('Z')
    expect(letraDaLinha(26)).toBe('AA')
  })

  test('a casa é o quadrado entre duas linhas da grade, de uma ponta a outra da mesa', () => {
    expect(MESA_CASAS).toBe(32)
    expect(colunaDaMesa(-16)).toBe(1)
    expect(colunaDaMesa(-15.5)).toBe(1)
    expect(colunaDaMesa(0)).toBe(17)
    expect(colunaDaMesa(0.999_999_9)).toBe(18)
    expect(colunaDaMesa(16)).toBe(32)
    expect(linhaDaMesa(-16)).toBe('A')
    expect(linhaDaMesa(-13.8)).toBe('C')
    expect(nomeDaCasa(-15, -14)).toBe('C2')
    // Fora da mesa fica presa à borda, sem casa inventada.
    expect(casaDaCoordenada(99)).toBe(31)
    expect(casaDaCoordenada(-99)).toBe(0)
    expect(centroDaCasa(0)).toBe(-15.5)
    expect(colunaDaMesa(centroDaCasa(4))).toBe(5)
  })

  test('"Onde está" do Explorador: uma casa ou da primeira à última', () => {
    expect(ondeEstaNaMesa({ min: [-15, 0, -15], max: [-14, 1, -14] })).toBe('Na casa B2')
    expect(ondeEstaNaMesa({ min: [-15, 0, -15], max: [-12, 1, -12] })).toBe('Da casa B2 à D4')
    // A caixa nova (lado 2, centro no 0) ocupa as duas casas de cada lado do centro, não quatro.
    expect(ondeEstaNaMesa({ min: [-1, 0, -1], max: [1, 2, 1] })).toBe('Da casa P16 à Q17')
    expect(ondeEstaNaMesa(null, [-15.5, 0, -15.5])).toBe('Na casa A1')
    expect(ondeEstaNaMesa(null)).toBeNull()
  })
})
