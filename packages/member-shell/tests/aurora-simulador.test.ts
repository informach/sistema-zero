import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { isInteractiveBlock } from '@sistemazero/core/learning'
import {
  atualizar,
  calcular,
  ciclos,
  mover,
  pontuar,
  simular,
} from '../src/components/activity-library/games/explorador/aurora-simulador'

function cena(aula: number, parte: number) {
  const arquivo =
    import.meta.dir +
    '/../../../docs/aulas-interativas/inventor/computacao/nativo/aula-' +
    aula +
    '.manifesto.json'
  const bloco = JSON.parse(readFileSync(arquivo, 'utf8')).blocks.at(-1).content
  if (!isInteractiveBlock(bloco) || bloco.activity.type !== 'faisca-game') throw Error(arquivo)
  const c = bloco.activity.momentos[parte]?.interaction.config
  if (c?.mechanic !== 'aula_iv_computacao') throw Error(arquivo)
  return c
}
test('O veículo para na primeira colisão e admite os dois trajetos sem cratera', () => {
  const caminhos: number[][] = []
  for (let k = 0; k < 16; k++) {
    const p = k.toString(2).padStart(4, '0').split('').map(Number)
    if (mover(p, 4).estado === 'Na antena') caminhos.push(p)
  }
  expect(caminhos).toEqual([
    [0, 0, 1, 1],
    [1, 1, 0, 0],
  ])
  expect(mover([0, 1, 1, 0], 4).visitados).toEqual([6, 7, 4])
  expect(mover([0, 0, 0, 1], 4).estado).toBe('Fora da pista')
})
test('A execução revela o caso de fronteira e distingue contar de somar', () => {
  const c = cena(3, 1)
  expect(simular(c, [2, 0], 2)).toBe('Contador • 0')
  expect(simular(c, [1, 0], 2)).toBe('Contador • 1')
  expect(simular(c, [1, 0], 3)).toBe('Contador • 2')
  expect(simular(c, [1, 1], 3)).toBe('Contador • 9')
  expect(simular(c, [-1, 1], 3)).toBe('')
})
test('Parâmetro, transformação da lista e consumo de energia dependem dos blocos', () => {
  expect(calcular(cena(4, 0), [1, 1], 7)).toBe(14)
  expect(calcular(cena(4, 1), [2, 0], 3)).toBe(3)
  expect(atualizar(cena(5, 0), [1, 1], 3)).toEqual([1, 5, 2])
  const v = cena(5, 1)
  expect(atualizar(v, [0, 1], 1)).toEqual([3, 4, 2])
  expect(atualizar(v, [0, 1], 3)).toEqual([3, 4, 4])
  expect(atualizar(v, [1, 1], 3)).toEqual([3, 4, 2])
  const luz = cena(13, 0)
  expect(simular(luz, [1, 1], ciclos(luz, [1, 1]))).toBe('Energia • 6 unidades')
})
test('Falha da ligação, ordem dos pacotes e duplicação mudam o resultado visível', () => {
  const rede = cena(7, 0)
  expect(simular(rede, [0, 0], 2)).toBe('A → B → D')
  expect(simular(rede, [2, 1], 2)).toBe('A → C → D')
  expect(simular(rede, [2, 0], 2)).toContain('Sem ligação')
  const pacotes = cena(8, 0)
  expect(simular(pacotes, [1, 2, 0], 2)).toBe('Recebido • AURO')
  expect(simular(pacotes, [1, 2, 0], 3)).toBe('Recebido • AURORA')
  expect(simular(cena(8, 1), [0, 1, 1], 3)).toContain('Falha')
})
test('O jogo para ao atingir a meta ou esgotar a pista, mesmo com mais movimentos', () => {
  const jogadas = [0, 1, 1, 0, 1, 0]
  expect(pontuar([0, 0, 1], jogadas)).toMatchObject({ soma: 2, turno: 2, terminou: true })
  expect(pontuar([0, 0, 2], jogadas)).toMatchObject({ soma: 3, turno: 3, terminou: true })
  expect(pontuar([0, 0, 2], [0, 1])).toMatchObject({ soma: 2, turno: 2, terminou: false })
  expect(pontuar([0, 0, 2], [1, 0, 0, 1, 0, 1])).toMatchObject({
    soma: 0,
    turno: 5,
    terminou: true,
  })
})

test('A demonstração encerra ao atingir a meta e distingue duas bases da repetição da mesma', () => {
  const jogo = cena(14, 0)
  expect(ciclos(jogo, [0, 0, 1])).toBe(4)
  expect(ciclos(jogo, [1, 0, 1])).toBe(1)
  expect(ciclos(jogo, [0, 0, 2])).toBe(5)
  const modulo = cena(6, 1)
  expect(simular(modulo, [1, 0], 2)).toContain('5 viagens')
  expect(simular(modulo, [1, 2], 2)).toContain('Base repetida')
  expect(simular(modulo, [0, 2], 2)).toContain('Norte • 2/3')
})
