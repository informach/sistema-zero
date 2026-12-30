import { expect, test } from 'bun:test'
import { AventuraDasIlhasSchema } from '@sistemazero/arquipelago-contracts'
import { type Faixa, propostas } from '../src/aventura/faixas'
import {
  abrirLivro,
  animais,
  convidar,
  convites,
  cultivar,
  esconderijos,
  filaDeConvidados,
  paginas,
  percurso,
  plantas,
  tarefa,
} from '../src/aventura/jornada'
import { MUNDO } from '../src/aventura/motor'

const schema = AventuraDasIlhasSchema.pick({ farm: true, livro: true })
test('horta antiga preserva brotos e colheitas ao abrir e ao voltar', () => {
  for (const farm of [0, 1, 2]) {
    const livro = abrirLivro(schema.parse({ farm }))
    expect(livro.canteiros[0]?.etapa ?? 0).toBe(farm)
    expect(abrirLivro(schema.parse({ farm, livro }))).toEqual(livro)
  }
})
test('canteiros independentes, sem duplicar colheita nem trocar espécie em crescimento', () => {
  const livro = abrirLivro({ farm: 0 })
  for (const [i, p] of plantas.entries()) {
    expect(cultivar(livro, i, 'regar')).toBe('')
    expect(cultivar(livro, i, p)).toBeTruthy()
    expect(cultivar(livro, i, 'cenoura')).toBe('')
    expect(cultivar(livro, i, 'colher')).toBe('')
    expect(cultivar(livro, i, 'regar')).toBeTruthy()
    expect(cultivar(livro, i, 'colher')).toBeTruthy()
    expect(cultivar(livro, i, 'colher')).toBe('')
  }
  expect(livro.colheitas).toEqual([1, 1, 1])
  expect(livro.canteiros).toEqual([null, null, null])
  for (const dados of [
    { paginas: [0, 0] },
    { paginas: [6] },
    { saltos: [3, 7] },
    { colheitas: [2, 100, 1] },
    { canteiros: [null] },
  ])
    expect(schema.safeParse({ farm: 0, livro: { ...livro, ...dados } }).success).toBe(false)
})
for (const faixa of Object.keys(propostas) as Faixa[]) {
  test('da ponte à festa com retomada, sem pular etapas em ' + faixa, () => {
    let l = abrirLivro({ farm: 0 })
    const g = { phase: 4, pets: [] as number[] }
    expect(tarefa(g, l, faixa)).toBe('ponte')
    g.phase = 6
    expect(tarefa(g, l, faixa)).toBe('horta')
    for (const acao of ['couve', 'regar', 'colher']) cultivar(l, 1, acao)
    expect(tarefa(g, l, faixa)).toBe('foto')
    g.pets.push(3)
    expect(tarefa(g, l, faixa)).toBe('convites')
    const ordem = convites[faixa].ordem
    expect(new Set(ordem).size).toBe(ordem.length)
    for (const [j, bicho] of ordem.entries()) {
      expect(convidar(l, faixa, (bicho + 1) % animais.length)).toBe(false)
      expect(filaDeConvidados(l, faixa)).toEqual(ordem.slice(0, j))
      expect(convidar(l, faixa, bicho)).toBe(true)
      l = abrirLivro(schema.parse({ farm: 0, livro: l }))
      expect(filaDeConvidados(l, faixa === 'faisca' ? 'inventor' : 'faisca')).toEqual([])
    }
    expect(tarefa(g, l, faixa)).toBe('mesa')
    l.piquenique = true
    expect(tarefa(g, l, 'realizador')).toBe('festa')
  })
}
test('as seis páginas são distintas e cada salto cabe no alcance da corrida', () => {
  expect(new Set([0, 3, ...esconderijos.map(([n]) => n)]).size).toBe(paginas.length)
  for (const i of [0, 1]) {
    const pista = percurso(i)
    expect(pista).toHaveLength(7)
    for (const [j, origem] of pista.slice(0, -1).entries()) {
      const fim = pista[j + 1]
      if (!fim) throw Error('Falta a plataforma de destino')
      const tempo =
        (MUNDO.pulo + Math.sqrt(MUNDO.pulo ** 2 - 2 * MUNDO.gravidade * (fim.h - origem.h))) /
        MUNDO.gravidade
      const distancia = Math.hypot(fim.x - origem.x, fim.z - origem.z)
      expect(distancia).toBeLessThan(MUNDO.correr * 1.68 * tempo + fim.largura / 2)
      expect(distancia).toBeGreaterThan(fim.largura)
    }
  }
})
test('refazer a trilha preserva a ponte e os registros válidos', () => {
  const livro = abrirLivro({ farm: 1 })
  livro.ponte = true
  livro.primeiraRota = [1, 1]
  livro.rotaFinal = [-1, 1]
  const salvo = schema.parse({ livro, farm: 0 })
  expect(salvo.livro).toEqual(livro)
  expect(tarefa({ ...salvo, phase: 0, pets: [] }, livro, 'faisca')).toBe('horta')
  expect(schema.safeParse({ farm: 0, livro: { ...livro, rotaFinal: [-1, 2] } }).success).toBe(false)
})
