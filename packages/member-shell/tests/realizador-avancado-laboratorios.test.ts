// Os laboratórios do AVANÇADO do Realizador usam as calculadoras do Arquiteto com o dinheiro na escala do jogo
// (`ESCALA_DOS_LABORATORIOS_DO_REALIZADOR.avancado` do core, revisão de 22/12/2026). Este teste confere, em
// toda posição dos controles de cada laboratório, que a calculadora na escala do Realizador escreve exatamente
// o texto do Arquiteto com cada R$ multiplicado, e que o Ouvir guardado no conteúdo (`speech`) é o que a tela
// lê na posição inicial. Confere também os testes da investigação do relatório (realizador-avancado-casos.js)
// contra os casos próprios e a prática do avançado (realizador-avancado-pratica.json).
import { expect, test } from 'bun:test'
import { realizadorAdvancedGames } from '@sistemazero/core/activity-games/arquiteto-financas'
import { escalaDoLaboratorioDoRealizador } from '@sistemazero/core/activity-games/realizador-laboratorios'
import { reaisNaEscala } from '@sistemazero/core/activity-games/visionario-laboratorios'
import { calculateAdvanced } from '../src/components/activity-library/games/construtor-financeira/arquiteto-avancado-calculos'
import {
  readData as lerIntermediario,
  model as modelIntermediario,
} from '../src/components/activity-library/games/construtor-financeira/arquiteto-intermediario-calculos'
import { comEscala } from '../src/components/activity-library/games/construtor-financeira/escala-do-dinheiro'
import {
  EXPERIMENTOS_RA,
  METAS_RA,
} from '../src/components/activity-library/games/construtor-financeira/realizador-avancado-casos'
import practice from '../src/components/activity-library/games/construtor-financeira/realizador-avancado-pratica.json'

type Rodada = {
  kind: string
  q: string
  init?: number[]
  speech?: string[]
  proof?: string[]
  visual: { controls?: { values: unknown[] }[]; opening?: number }
}
type Jogo = { rounds: Rodada[] }
const jogos = realizadorAdvancedGames as unknown as Jogo[]

// Monta o laboratório como o player do avançado monta (arquiteto-intermediario.js).
const montar = (n: number, r: number) =>
  modelIntermediario(
    jogos[n - 1]?.rounds[r],
    n,
    r,
    (id: number, level: number, x: number, y: number) =>
      calculateAdvanced(id, level, x, y, true, jogos[id - 1]?.rounds[level]?.visual.opening),
    false,
  )

const textos = (valor: unknown): string[] =>
  typeof valor === 'string'
    ? [valor]
    : Array.isArray(valor)
      ? valor.flatMap(textos)
      : valor && typeof valor === 'object'
        ? Object.values(valor).flatMap(textos)
        : []

// Mesmo texto, com cada R$ do Realizador igual ao do Arquiteto vezes k (a conta na escala é exata; o texto do
// Arquiteto já vem arredondado no centavo, então a diferença pode chegar a k/2 centavos).
const VALOR = /R\$\s?(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?/g
const valores = (t: string) =>
  [...t.matchAll(VALOR)].map((v) => Number(v[1]?.replace(/\./g, '')) + Number(`0.${v[2] ?? 0}`))
function mesmaConta(realizador: string, arquiteto: string, k: number) {
  if (realizador.replace(VALOR, 'R$') !== arquiteto.replace(VALOR, 'R$')) return false
  const a = valores(arquiteto),
    v = valores(realizador)
  return a.length === v.length && a.every((x, i) => Math.abs((v[i] ?? 0) - x * k) <= 0.006 * k)
}

function posicoes(controles: { values: unknown[] }[]) {
  let todas: number[][] = [[]]
  for (const c of controles) todas = todas.flatMap((p) => c.values.map((_, j) => [...p, j]))
  return todas
}

test('avançado · a conta do laboratório escreve o dinheiro na escala do Realizador', () => {
  let conferidos = 0
  const contas: string[] = [],
    falas: string[] = []
  jogos.forEach((jogo, i) => {
    const n = i + 1,
      k = escalaDoLaboratorioDoRealizador('avancado', n)
    jogo.rounds.forEach((cena, r) => {
      if (cena.kind !== 'lab') return
      const m = montar(n, r)
      for (const s of posicoes(cena.visual.controls ?? [])) {
        const arquiteto = comEscala(1, () => textos(m.read(s))),
          realizador = comEscala(k, () => textos(m.read(s)))
        const esperado = arquiteto.map((t) => reaisNaEscala(t, k))
        const errado = realizador.findIndex((t, j) => !mesmaConta(t, arquiteto[j] ?? '', k))
        if (errado >= 0 || realizador.length !== esperado.length)
          contas.push(`${n}.${r + 1} [${s}]: ${realizador[errado]} ≠ ${esperado[errado]}`)
        conferidos++
      }
      const inicio = cena.init ?? (cena.visual.controls ?? []).map(() => 0)
      const lido = comEscala(k, () => lerIntermediario(m, inicio))
      if (JSON.stringify(cena.speech) !== JSON.stringify(lido))
        falas.push(`jogo ${n}.${r + 1}: ${JSON.stringify(cena.speech)} ≠ ${JSON.stringify(lido)}`)
    })
  })
  expect([...new Set(contas.map((c) => c.replace(/ \[.*?\]/, '')))].slice(0, 40)).toEqual([])
  expect(falas).toEqual([])
  expect(conferidos).toBeGreaterThan(100)
})

// No Realizador a investigação do relatório não é avaliada pelo índice (o gabarito guarda a máscara 3, as duas
// condições registradas); a meta decide no player se a mudança registrada responde à pergunta.
test('avançado · cada teste da investigação explora o caso próprio do relatório', async () => {
  const gabarito = (await import('../../core/src/activity-games/realizador-avancado-gabarito.json'))
    .default as { rounds: { reason: number; investigation?: number }[] }[]
  type Teste = [string, unknown[], number, (x: unknown) => string, string, (x: unknown) => unknown]
  const testes = EXPERIMENTOS_RA as unknown as Record<number, Teste>
  const metas = METAS_RA as Record<number, unknown>
  // A alternativa certa é uma comparação ou uma frase, não o número do resultado.
  const porExtenso: Record<number, string> = {
    12: 'zero',
    42: 'janeiro de 2026',
    47: 'total pago',
  }
  const errados: string[] = []
  jogos.forEach((jogo, i) => {
    const n = i + 1
    expect(gabarito[i]?.rounds[2]?.investigation).toBe(3)
    const teste = testes[n],
      meta = metas[n]
    // Os jogos próprios de 25/12/2026 têm teste mesmo sem laboratório.
    if (meta === undefined && !jogo.rounds.some((m) => m.kind === 'lab')) return
    if (!teste || meta === undefined) {
      errados.push(`jogo ${n}: sem teste ou sem meta`)
      return
    }
    const [, valores, inicial, formato, , resultado] = teste
    const indice = valores.indexOf(meta)
    if (indice < 0) errados.push(`jogo ${n}: a meta ${String(meta)} não está nos valores`)
    if (indice === inicial) errados.push(`jogo ${n}: o teste já começa na meta`)
    const relatorio = jogo.rounds[2] as Rodada
    const certa = relatorio.proof?.[gabarito[i]?.rounds[2]?.reason ?? -1] ?? ''
    const numero = (t: string) => t.replace(/^[-−]/, '').match(/[\d.]+(?:,\d+)?/)?.[0] ?? '\u0000'
    const bate =
      porExtenso[n] !== undefined
        ? certa.includes(porExtenso[n])
        : certa.includes(numero(String(resultado(meta)))) || certa.includes(numero(formato(meta)))
    if (!bate) errados.push(`jogo ${n}: "${String(resultado(meta))}" não é a certa "${certa}"`)
  })
  expect(errados).toEqual([])
  expect(Object.keys(METAS_RA)).toHaveLength(28)
})

test('avançado · a prática extra não repete enunciado e tem a resposta certa no lugar', () => {
  const quiz = practice.quizVA as unknown as (string | number | null)[][]
  expect(quiz).toHaveLength(48)
  expect(new Set(quiz.map(([q]) => q)).size).toBe(48)
  // A lâmpada aparece antes de acertar: nunca traz a resposta.
  for (const [, certa, , , , dica] of quiz)
    if (typeof certa === 'string') expect(String(dica)).not.toContain(certa)
})
