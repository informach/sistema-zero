// Os laboratórios do Visionário usam as calculadoras do Arquiteto com o dinheiro na escala do jogo
// (`ESCALA_DOS_LABORATORIOS` do core, revisão de 22/12/2026). Este teste confere, em toda posição dos
// controles de cada laboratório, que a calculadora na escala do Visionário escreve exatamente o texto do
// Arquiteto com cada R$ multiplicado (nenhum valor em reais ficou escrito fixo na conta), e que o Ouvir
// guardado no conteúdo (`speech`) é o que a tela lê na posição inicial.
import { expect, test } from 'bun:test'
import {
  visionarioAdvancedGames,
  visionarioGames,
  visionarioIntermediateGames,
} from '@sistemazero/core/activity-games/arquiteto-financas'
import {
  escalaDoLaboratorio,
  type NivelDoVisionario,
  reaisNaEscala,
} from '@sistemazero/core/activity-games/visionario-laboratorios'
import { calculateAdvanced } from '../src/components/activity-library/games/construtor-financeira/arquiteto-avancado-calculos'
import {
  readData as lerBasico,
  model as modelBasico,
} from '../src/components/activity-library/games/construtor-financeira/arquiteto-calculos'
import {
  readData as lerIntermediario,
  model as modelIntermediario,
} from '../src/components/activity-library/games/construtor-financeira/arquiteto-intermediario-calculos'
import { comEscala } from '../src/components/activity-library/games/construtor-financeira/escala-do-dinheiro'

type Rodada = {
  kind: string
  init?: number[]
  speech?: string[]
  visual: { controls?: { values: unknown[] }[]; opening?: number }
}
type Jogo = { rounds: Rodada[] }

const niveis: [NivelDoVisionario, Jogo[]][] = [
  ['basico', visionarioGames as unknown as Jogo[]],
  ['intermediario', visionarioIntermediateGames as unknown as Jogo[]],
  ['avancado', visionarioAdvancedGames as unknown as Jogo[]],
]

// Monta o laboratório como o player do Visionário monta (arquiteto.js e arquiteto-intermediario.js).
function montar(nivel: NivelDoVisionario, jogos: Jogo[], n: number, r: number) {
  const cena = jogos[n - 1]!.rounds[r]!
  if (nivel === 'basico') return { m: modelBasico(cena, n, r), ler: lerBasico }
  if (nivel === 'intermediario')
    return { m: modelIntermediario(cena, n, r, undefined, true), ler: lerIntermediario }
  return {
    m: modelIntermediario(
      cena,
      n,
      r,
      (id: number, level: number, x: number, y: number) =>
        calculateAdvanced(id, level, x, y, true, jogos[id - 1]!.rounds[level]!.visual.opening),
      false,
    ),
    ler: lerIntermediario,
  }
}

const textos = (valor: unknown): string[] =>
  typeof valor === 'string'
    ? [valor]
    : Array.isArray(valor)
      ? valor.flatMap(textos)
      : valor && typeof valor === 'object'
        ? Object.values(valor).flatMap(textos)
        : []

// Mesmo texto, com cada R$ do Visionário igual ao do Arquiteto vezes k (a conta na escala é exata; o
// texto do Arquiteto já vem arredondado no centavo, então a diferença pode chegar a k/2 centavos).
const VALOR = /R\$\s?(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?/g
const valores = (t: string) =>
  [...t.matchAll(VALOR)].map((v) => Number(v[1]!.replace(/\./g, '')) + Number(`0.${v[2] ?? 0}`))
function mesmaConta(visionario: string, arquiteto: string, k: number) {
  if (visionario.replace(VALOR, 'R$') !== arquiteto.replace(VALOR, 'R$')) return false
  const a = valores(arquiteto),
    v = valores(visionario)
  return a.length === v.length && a.every((x, i) => Math.abs(v[i]! - x * k) <= 0.006 * k)
}

function posicoes(controles: { values: unknown[] }[]) {
  let todas: number[][] = [[]]
  for (const c of controles) todas = todas.flatMap((p) => c.values.map((_, j) => [...p, j]))
  return todas
}

for (const [nivel, jogos] of niveis)
  test(`${nivel} · a conta do laboratório escreve o dinheiro na escala do Visionário`, () => {
    let conferidos = 0
    const contas: string[] = [],
      falas: string[] = []
    jogos.forEach((jogo, i) => {
      const n = i + 1,
        k = escalaDoLaboratorio(nivel, n)
      jogo.rounds.forEach((cena, r) => {
        if (cena.kind !== 'lab') return
        const { m, ler } = montar(nivel, jogos, n, r)
        for (const s of posicoes(cena.visual.controls ?? [])) {
          const arquiteto = comEscala(1, () => textos(m.read(s))),
            visionario = comEscala(k, () => textos(m.read(s)))
          const esperado = arquiteto.map((t) => reaisNaEscala(t, k))
          const errado = visionario.findIndex((t, j) => !mesmaConta(t, arquiteto[j] ?? '', k))
          if (errado >= 0 || visionario.length !== esperado.length)
            contas.push(
              `${nivel} ${n}.${r + 1} [${s}]: ${visionario[errado]} ≠ ${esperado[errado]}`,
            )
          conferidos++
        }
        const inicio = cena.init ?? (cena.visual.controls ?? []).map(() => 0)
        const lido = comEscala(k, () => ler(m, inicio))
        if (JSON.stringify(cena.speech) !== JSON.stringify(lido))
          falas.push(`jogo ${n}.${r + 1}: ${JSON.stringify(cena.speech)} ≠ ${JSON.stringify(lido)}`)
      })
    })
    expect([...new Set(contas.map((c) => c.replace(/ \[.*?\]/, '')))].slice(0, 40)).toEqual([])
    expect(falas).toEqual([])
    expect(conferidos).toBeGreaterThan(100)
  })

// A investigação do relatório do avançado é AVALIADA pelo índice do valor nos testes do jogo: os testes
// próprios do Visionário (visionario-avancado-casos.js) põem a meta no índice que o gabarito guarda.
test('avançado · a meta de cada investigação está no índice que o gabarito guarda', async () => {
  const { EXPERIMENTOS_VA, METAS_VA } = await import(
    '../src/components/activity-library/games/construtor-financeira/visionario-avancado-casos'
  )
  const gabarito = (await import('../../core/src/activity-games/visionario-avancado-gabarito.json'))
    .default as { rounds: { investigation?: number }[] }[]
  const errados: string[] = []
  gabarito.forEach((jogo, i) => {
    const n = i + 1,
      guardado = jogo.rounds.find((r) => typeof r.investigation === 'number')?.investigation
    if (guardado === undefined) return
    const valores = EXPERIMENTOS_VA[n as keyof typeof EXPERIMENTOS_VA]?.[1]
    const meta = (METAS_VA as Record<number, unknown>)[n]
    if (meta === undefined) return
    if (typeof meta !== 'number') throw new Error(`Meta inválida no jogo ${n}`)
    if (!Array.isArray(valores) || valores.indexOf(meta) !== guardado)
      errados.push(
        `jogo ${n}: meta ${String(meta)} no índice ${Array.isArray(valores) ? valores.indexOf(meta) : 'ausente'}, gabarito ${guardado}`,
      )
  })
  expect(errados).toEqual([])
  expect(Object.keys(METAS_VA).length).toBeGreaterThan(20)
})
