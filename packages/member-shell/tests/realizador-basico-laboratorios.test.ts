// Os laboratórios do básico do Realizador usam as calculadoras do Arquiteto com o dinheiro na escala do jogo
// (`ESCALA_BASICO` de realizador-laboratorios.ts, revisão de 22/12/2026). Em toda posição dos controles de
// cada laboratório, a calculadora na escala do Realizador escreve o texto do Arquiteto com cada R$
// multiplicado (e, só no Realizador, os números da conta escrita sem R$, a fração do jogo 7); o Ouvir guardado
// no conteúdo é o que a tela lê na posição inicial. E a prova da 3ª rodada (realizador-casos.js) mantém o
// índice que o gabarito avalia.
import { expect, test } from 'bun:test'
import { realizadorGames } from '@sistemazero/core/activity-games/arquiteto-financas'
import {
  escalaDoLaboratorioDoRealizador,
  SEM_ESCALA_DO_REALIZADOR,
} from '@sistemazero/core/activity-games/realizador-laboratorios'
import { reaisNaEscala } from '@sistemazero/core/activity-games/visionario-laboratorios'
import {
  readData as lerBasico,
  model as modelBasico,
} from '../src/components/activity-library/games/construtor-financeira/arquiteto-calculos'
import {
  comEscala,
  escalaDaConta,
  usarEscalaDoJogo,
} from '../src/components/activity-library/games/construtor-financeira/escala-do-dinheiro'
import {
  FONTES_R,
  PRATICA_R,
  TESTES_R,
} from '../src/components/activity-library/games/construtor-financeira/realizador-casos'
import {
  refsV,
  testsV,
} from '../src/components/activity-library/games/construtor-financeira/visionario'

type Rodada = {
  kind: string
  init?: number[]
  speech?: string[]
  testLimit?: number
  visual: { controls?: { values: unknown[] }[] }
}
const jogos = realizadorGames as unknown as { rounds: Rodada[] }[]

const textos = (valor: unknown): string[] =>
  typeof valor === 'string'
    ? [valor]
    : Array.isArray(valor)
      ? valor.flatMap(textos)
      : valor && typeof valor === 'object'
        ? Object.values(valor).flatMap(textos)
        : []

const VALOR = /R\$\s?(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?/g
const valores = (t: string) =>
  [...t.matchAll(VALOR)].map((v) => Number(v[1]!.replace(/\./g, '')) + Number(`0.${v[2] ?? 0}`))
// A conta sem R$ ("40 ÷ 160") também segue a escala no Realizador.
const CONTA = /^([\d.]+) ÷ ([\d.]+)$/
const numero = (t: string) => Number(t.replace(/\./g, ''))
function mesmaConta(realizador: string, arquiteto: string, k: number) {
  const conta = CONTA.exec(arquiteto)
  if (conta) {
    const nova = CONTA.exec(realizador)
    return (
      !!nova &&
      numero(nova[1] as string) === numero(conta[1] as string) * k &&
      numero(nova[2] as string) === numero(conta[2] as string) * k
    )
  }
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

test('básico · a conta do laboratório escreve o dinheiro na escala do Realizador', () => {
  let conferidos = 0
  const contas: string[] = [],
    falas: string[] = []
  jogos.forEach((jogo, i) => {
    const n = i + 1,
      k = escalaDoLaboratorioDoRealizador('basico', n)
    if (k === 1 && jogo.rounds.some((c) => c.kind === 'lab'))
      expect(SEM_ESCALA_DO_REALIZADOR.basico[n]).toBeTruthy()
    jogo.rounds.forEach((cena, r) => {
      if (cena.kind !== 'lab') return
      const m = modelBasico(cena, n, r)
      for (const s of posicoes(cena.visual.controls ?? [])) {
        const arquiteto = comEscala(1, () => textos(m.read(s)))
        const realizador = comEscala(k, () => textos(m.read(s)), true)
        const errado = realizador.findIndex((t, j) => !mesmaConta(t, arquiteto[j] ?? '', k))
        if (errado >= 0 || realizador.length !== arquiteto.length)
          contas.push(
            `${n}.${r + 1}: ${realizador[errado]} ≠ ${reaisNaEscala(arquiteto[errado] ?? '', k)}`,
          )
        conferidos++
      }
      const inicio = cena.init ?? (cena.visual.controls ?? []).map(() => 0)
      const lido = comEscala(k, () => lerBasico(m, inicio), true)
      if (JSON.stringify(cena.speech) !== JSON.stringify(lido))
        falas.push(`jogo ${n}.${r + 1}: ${JSON.stringify(cena.speech)} ≠ ${JSON.stringify(lido)}`)
    })
  })
  expect([...new Set(contas)].slice(0, 40)).toEqual([])
  expect(falas).toEqual([])
  expect(conferidos).toBeGreaterThan(100)
})

test('A conta sem R$ só segue a escala no laboratório do Realizador', () => {
  usarEscalaDoJogo('realizador', 'lab', 7)
  expect(escalaDaConta()).toBe(20)
  usarEscalaDoJogo('visionario', 'lab', 7)
  expect(escalaDaConta()).toBe(1)
  usarEscalaDoJogo('arquiteto', 'lab', 7)
  expect(escalaDaConta()).toBe(1)
  usarEscalaDoJogo('realizador', 'review', 7)
  expect(escalaDaConta()).toBe(1)
  // O Visionário continua escrevendo a fração com os números do Arquiteto.
  const cena = jogos[6]?.rounds[0] as Rodada
  const m = modelBasico(cena, 7, 0)
  const fracao = (k: number, conta: boolean) =>
    textos(comEscala(k, () => m.read([2]), conta)).find((t) => t.includes('÷'))
  expect(fracao(10, false)).toBe('20 ÷ 160')
  expect(fracao(20, true)).toBe('400 ÷ 3.200')
})

// A investigação do relatório (3ª estrela) é AVALIADA pelo índice: (prática − mínimo) ÷ passo nos testes e
// a posição do documento certo nas fontes. Os casos próprios mantêm os índices do gabarito.
test('básico · a prova da 3ª rodada tem caso próprio e o índice que o gabarito guarda', async () => {
  const gabarito = (await import('../../core/src/activity-games/realizador-gabarito.json'))
    .default as { rounds: { investigation?: number }[] }[]
  const reverse = (j: number) => [13, 20, 22, 29, 32, 35, 36, 39, 47, 48].includes(j)
  const testes = TESTES_R as Record<number, unknown[]>
  const praticas = PRATICA_R as Record<number, [number, string]>
  const fontes = FONTES_R as Record<number, string[]>
  const visTestes = testsV as Record<number, unknown[]>
  const visFontes = refsV as Record<number, string[]>
  const errados: string[] = []
  for (let n = 1; n <= 48; n++) {
    const guardado = gabarito[n - 1]?.rounds[2]?.investigation
    const limite = jogos[n - 1]?.rounds[2]?.testLimit
    const teste = testes[n]
    if (teste) {
      const [, min, max, passo, inicial, , contexto, ler] = teste as [
        string,
        number,
        number,
        number,
        number,
        unknown,
        string,
        (x: number) => string[],
      ]
      const pratica = praticas[n]
      if (!pratica) errados.push(`jogo ${n}: sem prática`)
      else if (Math.abs((pratica[0] - min) / passo - (guardado ?? -1)) > 1e-9)
        errados.push(`jogo ${n}: prática fora do índice ${guardado}`)
      if (Math.abs((max - min) / passo - (limite ?? -1)) > 1e-9)
        errados.push(`jogo ${n}: posições ≠ testLimit`)
      if (inicial < min || inicial > max) errados.push(`jogo ${n}: inicial fora`)
      if (contexto === visTestes[n]?.[6]) errados.push(`jogo ${n}: contexto do Visionário`)
      for (let x = min; x <= max + 1e-9; x += passo)
        if (ler(x).length !== 4 || ler(x).some((t) => /NaN|undefined/.test(t)))
          errados.push(`jogo ${n}: leitura em ${x}`)
    } else if (fontes[n]) {
      if (fontes[n]?.length !== 6) errados.push(`jogo ${n}: fontes`)
      if (fontes[n]?.[2] === visFontes[n]?.[2]) errados.push(`jogo ${n}: fonte do Visionário`)
      if (Number(reverse(n)) !== guardado) errados.push(`jogo ${n}: posição da fonte`)
    } else errados.push(`jogo ${n}: sem prova`)
    // O 47 virou o boleto falso (25/12/2026), que se confere por documento.
    if (n !== 47 && !!testes[n] !== !!visTestes[n]) errados.push(`jogo ${n}: tipo de prova mudou`)
  }
  expect(errados).toEqual([])
})
