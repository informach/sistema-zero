import { describe, expect, test } from 'bun:test'
import {
  editarFluxo,
  lerRede,
  type NoFluxo,
  percorrer,
  registrarTeste,
} from '../src/activity-games/explorador/simulador'

describe('Fluxograma executável', () => {
  test('observa as duas saídas, inclusive no zero', () => {
    const rede: NoFluxo[] = [
      ['par', 0, 2, 3],
      ['definir', 1, 0, 0],
      ['definir', 0, 0, 0],
    ]
    for (const n of [-2, 0, 2, 7]) {
      const { passos, valor } = percorrer(rede, n)
      expect(valor).toBe(n % 2 ? 0 : 1)
      expect(passos.map((p) => p.bloco)).toEqual([1, n % 2 ? 3 : 2])
    }
  })
  test('permite repetir com progresso e detecta ciclos, excesso, divisores e destinos inválidos', () => {
    expect(
      percorrer(
        [
          ['maior', 4, 2, 0],
          ['subtrair', 4, 1, 0],
        ],
        15,
      ).valor,
    ).toBe(3)
    expect(percorrer([['somar', 0, 1, 0]], 1).erro).toContain('mesmo valor')
    expect(percorrer([['somar', 1, 1, 0]], 0).passos).toHaveLength(80)
    expect(percorrer([['multiplicar', 99, 1, 0]], 99).erro).toContain('limite')
    for (const dado of [
      'x',
      '[["dividir",0,0,0]]',
      '[["resto",0,0,0]]',
      '[["somar",1,2,0]]',
      '[["eval",1,0,0]]',
    ])
      expect(lerRede(dado)).toBeNull()
  })
  test('a execução deriva do código enviado e cada edição invalida os resultados', () => {
    const cfg = { entradas: [3, 5], inicial: [] }
    const v: Record<string, string> = {}
    expect(editarFluxo(cfg, v, 'fluxo', '[["somar",2,0,0]]')).toBe('')
    expect(editarFluxo(cfg, v, 'rodar', '7')).not.toBe('')
    expect(editarFluxo(cfg, v, 'rodar', '0')).toBe('')
    expect(v['resultado:0']).toBe('5')
    editarFluxo(cfg, v, 'fluxo', '[["somar",3,0,0]]')
    expect(v['resultado:0']).toBeUndefined()
  })
  test('os ensaios rejeitam controles inexistentes e publicação sem prévia correspondente', () => {
    const v: Record<string, string> = {}
    expect(registrarTeste('regua', v, '2,900')).not.toBe('')
    const frase = 'Pegue três estrelas.'
    const publicar = () => registrarTeste('mural', v, `3,1,1,1|${frase}`)
    expect(publicar()).not.toBe('')
    expect(registrarTeste('mural', v, `3,1,1,0|${frase}`)).toBe('')
    expect(registrarTeste('mural', v, `3,1,1,1|${frase} Mudei.`)).not.toBe('')
    expect(publicar()).toBe('')
    expect(v.publicado).toBe('sim')
  })
})
