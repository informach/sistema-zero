// Os laboratórios do intermediário do Realizador usam as calculadoras do Arquiteto com o dinheiro na escala
// do jogo (`ESCALA_INTERMEDIARIO` de packages/core/src/activity-games/realizador-laboratorios.ts, revisão de
// 22/12/2026). Em toda posição dos controles de cada laboratório, a calculadora na escala do Realizador
// escreve exatamente o texto do Arquiteto com cada R$ multiplicado, e o Ouvir guardado no conteúdo é o que a
// tela lê na posição inicial. Também confere os testes do relatório dos casos próprios
// (realizador-intermediario-casos.js) e que o Visionário e o Arquiteto continuam com os testes deles.
import { expect, test } from 'bun:test'
import { realizadorIntermediateGames } from '@sistemazero/core/activity-games/arquiteto-financas'
import {
  escalaDoLaboratorioDoRealizador,
  SEM_ESCALA_DO_REALIZADOR,
} from '@sistemazero/core/activity-games/realizador-laboratorios'
import { reaisNaEscala } from '@sistemazero/core/activity-games/visionario-laboratorios'
import {
  readData as ler,
  model as montar,
} from '../src/components/activity-library/games/construtor-financeira/arquiteto-intermediario-calculos'
import { comEscala } from '../src/components/activity-library/games/construtor-financeira/escala-do-dinheiro'
import {
  ALVOS_RI,
  CASOS_DO_REALIZADOR,
  EXPERIMENTOS_RI,
  GRAFICOS_RI,
  OUTROS_TESTES_RI,
} from '../src/components/activity-library/games/construtor-financeira/realizador-intermediario-casos'
import {
  chartVi,
  experimentVI,
} from '../src/components/activity-library/games/construtor-financeira/visionario-intermediario'
import { EXPERIMENTOS_VI } from '../src/components/activity-library/games/construtor-financeira/visionario-intermediario-casos'

type Rodada = {
  kind: string
  init?: number[]
  speech?: string[]
  visual: { controls?: { values: unknown[] }[]; opening?: number }
}
const jogos = realizadorIntermediateGames as unknown as { rounds: Rodada[] }[]

const textos = (valor: unknown): string[] =>
  typeof valor === 'string'
    ? [valor]
    : Array.isArray(valor)
      ? valor.flatMap(textos)
      : valor && typeof valor === 'object'
        ? Object.values(valor).flatMap(textos)
        : []

// Mesmo texto, com cada R$ do Realizador igual ao do Arquiteto vezes k (o texto do Arquiteto já vem
// arredondado no centavo, então a diferença pode chegar a k/2 centavos).
const VALOR = /R\$\s?(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?/g
const valores = (t: string) =>
  [...t.matchAll(VALOR)].map((v) => Number(v[1]!.replace(/\./g, '')) + Number(`0.${v[2] ?? 0}`))
function mesmaConta(realizador: string, arquiteto: string, k: number) {
  if (realizador.replace(VALOR, 'R$') !== arquiteto.replace(VALOR, 'R$')) return false
  const a = valores(arquiteto),
    v = valores(realizador)
  return a.length === v.length && a.every((x, i) => Math.abs(v[i]! - x * k) <= 0.006 * k)
}

function posicoes(controles: { values: unknown[] }[]) {
  let todas: number[][] = [[]]
  for (const c of controles) todas = todas.flatMap((p) => c.values.map((_, j) => [...p, j]))
  return todas
}

test('A conta de cada laboratório escreve o dinheiro na escala do Realizador', () => {
  let conferidos = 0,
    laboratorios = 0
  const contas: string[] = [],
    falas: string[] = [],
    escalados = new Set<number>()
  jogos.forEach((jogo, i) => {
    const n = i + 1,
      k = escalaDoLaboratorioDoRealizador('intermediario', n)
    jogo.rounds.forEach((cena, r) => {
      if (cena.kind !== 'lab') return
      laboratorios++
      const m = montar(cena, n, r, undefined, true)
      for (const s of posicoes(cena.visual.controls ?? [])) {
        const arquiteto = comEscala(1, () => textos(m.read(s))),
          realizador = comEscala(k, () => textos(m.read(s)))
        const errado = realizador.findIndex((t, j) => !mesmaConta(t, arquiteto[j] ?? '', k))
        if (errado >= 0 || realizador.length !== arquiteto.length)
          contas.push(
            `${n}.${r + 1}: ${realizador[errado]} ≠ ${reaisNaEscala(arquiteto[errado] ?? '', k)}`,
          )
        if (k > 1 && arquiteto.some((t) => valores(t).some(Boolean))) escalados.add(n)
        conferidos++
      }
      const inicio = cena.init ?? (cena.visual.controls ?? []).map(() => 0)
      const lido = comEscala(k, () => ler(m, inicio))
      if (JSON.stringify(cena.speech) !== JSON.stringify(lido))
        falas.push(`${n}.${r + 1}: ${JSON.stringify(cena.speech)} ≠ ${JSON.stringify(lido)}`)
    })
  })
  expect([...new Set(contas)].slice(0, 40)).toEqual([])
  expect(falas).toEqual([])
  // 24 jogos tinham laboratório. Em 25/12/2026, o 31 ganhou e o 44, o 45 e o 47 deixaram de ter.
  expect(laboratorios).toBe(44)
  expect(conferidos).toBeGreaterThan(1000)
  // Todo jogo com escala mostra reais escalados em alguma posição; os de SEM_ESCALA ficam em 1.
  for (const n of Object.keys(SEM_ESCALA_DO_REALIZADOR.intermediario).map(Number))
    expect(escalaDoLaboratorioDoRealizador('intermediario', n)).toBe(1)
  expect(escalados.size).toBe(15)
})

test('Os testes do relatório usam os casos próprios do Realizador e os alvos cabem neles', () => {
  const comTeste = Object.keys(EXPERIMENTOS_RI).map(Number)
  expect(comTeste).toHaveLength(28)
  expect(Object.keys(ALVOS_RI).map(Number)).toEqual(comTeste)
  expect(Object.keys(GRAFICOS_RI).map(Number)).toEqual(comTeste)
  for (const n of comTeste) {
    const [, itens, inicial, formato, , resultado] = EXPERIMENTOS_RI[n]!
    const [alvo1, alvo2] = ALVOS_RI[n]!
    expect(alvo1, `${n}`).not.toBe(inicial)
    expect(itens[alvo1], `${n}`).toBeDefined()
    const outro = OUTROS_TESTES_RI[n]
    if (outro) expect(outro[1][alvo2], `${n}`).toBeDefined()
    else {
      expect(alvo2, `${n}`).not.toBe(inicial)
      expect(itens[alvo2], `${n}`).toBeDefined()
    }
    for (const v of itens) {
      expect(String(formato(v))).not.toContain('NaN')
      expect(String(resultado(v))).not.toContain('NaN')
      expect(chartVi(n, v, false, 270, CASOS_DO_REALIZADOR)).not.toContain('NaN')
    }
  }
  // O player do Realizador lê esta tabela; o bônus com outra grandeza troca o teste e esconde o gráfico.
  expect(experimentVI(5, {}, false, CASOS_DO_REALIZADOR)).toBe(EXPERIMENTOS_RI[5])
  expect(experimentVI(1, {}, true, CASOS_DO_REALIZADOR)).toBe(OUTROS_TESTES_RI[1])
  expect(chartVi(1, 'Só dinheiro', true, 770, CASOS_DO_REALIZADOR)).toBe('')
  // O jogo 47 tem um segundo teste próprio: no bônus, quem muda é o aluguel, e não a caução.
  const aluguel = experimentVI(47, {}, true, CASOS_DO_REALIZADOR)
  expect(aluguel).toBe(OUTROS_TESTES_RI[47])
  expect(aluguel).not.toBe(EXPERIMENTOS_RI[47])
  expect(chartVi(47, aluguel?.[1][0], true, 770, CASOS_DO_REALIZADOR)).toBe('')
  // Jogo de fontes: sem teste, o "Investigar o caso" usa as fontes.
  expect(experimentVI(2, {}, false, CASOS_DO_REALIZADOR)).toBeUndefined()
  expect(chartVi(2, 0, false, 770, CASOS_DO_REALIZADOR)).toBe('')
})

test('O Visionário e o Arquiteto seguem com os testes deles', () => {
  const antigos = { 5: ['Frete de A'] } as never
  expect(experimentVI(5, antigos, false, true)).toBe(EXPERIMENTOS_VI[5])
  expect(experimentVI(5, antigos, false, false)).toEqual(['Frete de A'])
  expect(chartVi(5, 10, false, 270, false)).toContain('R$ 50')
})
