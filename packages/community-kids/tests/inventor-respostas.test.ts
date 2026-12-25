/**
 * Matemática do Inventor (11 e 12 anos): resposta certa passa, do jeito que a pessoa escrever, e a
 * errada recebe o recado do seu engano. O desenho do lado também não pode dizer a resposta pedida.
 */
import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { runInNewContext } from 'node:vm'
import {
  type ActivityInteractionDefinition,
  evaluateActivityInteraction,
} from '@sistemazero/core/activity-interactions/evaluate'
import { parseActivityManifestJson } from '@sistemazero/core/activity-manifests'
import advanced from '../src/components/kids/construtor/matematica/inventor-avancado.json'
import intermediate from '../src/components/kids/construtor/matematica/inventor-intermediario.json'

const telas = resolve(import.meta.dirname, '../public/mat-construtor')
const docs = resolve(
  import.meta.dirname,
  '../../../docs/aulas-interativas/inventor/bibliotecas/matematica-olimpica/importacao',
)

/** Os três roteiros do nível num navegador de mentira; `codigo` roda depois deles. */
function naTela<T>(nivel: string, codigo: string): T {
  const roteiros = ['mapa.js', 'desenhos.js', 'jogos.js'].map((nome) =>
    readFileSync(resolve(telas, nivel, nome), 'utf8'),
  )
  return JSON.parse(
    runInNewContext(`${roteiros.join('\n;\n')}\nJSON.stringify((() => {${codigo}})())`, {
      innerWidth: 1366,
      structuredClone,
      document: {
        getElementById: () => ({ insertAdjacentHTML() {} }),
        querySelector: () => ({ addEventListener() {} }),
      },
      window: { addEventListener() {} },
    }),
  )
}

function interacoes(nivel: string, partes: number, casos: { atividade: string; etapa: number }[]) {
  const atividades = new Map(
    Array.from({ length: partes }, (_, k) => {
      const manifesto = parseActivityManifestJson(
        readFileSync(resolve(docs, `matematica-inventor-${nivel}-0${k + 1}.json`), 'utf8'),
      )
      if (manifesto.kind !== 'library') throw Error('Manifesto incorreto')
      return manifesto.activities.map((a) => [a.content.title, a] as const)
    }).flat(),
  )
  return (caso: number): ActivityInteractionDefinition => {
    const alvo = casos[caso]
    const passo = alvo && atividades.get(alvo.atividade)?.content.variants[0]?.steps[alvo.etapa]
    if (passo?.workspace.kind !== 'interactive') throw new Error(`Caso ${caso} sem pergunta.`)
    return passo.workspace.interaction
  }
}
const doIntermediario = interacoes('intermediario', 6, intermediate)
const doAvancado = interacoes('avancado', 4, advanced)
const confere = (interacao: ActivityInteractionDefinition, estado: unknown) =>
  evaluateActivityInteraction(interacao, estado)

describe('a resposta certa passa com a unidade escrita', () => {
  for (const nivel of ['inventor', 'inventor-intermediario', 'inventor-avancado'])
    test(nivel, () => {
      const lidas = naTela<(number | null)[]>(
        nivel,
        `const ler = (q, x) => { D = { q }; return number(x) }
        return [
          ler('Quanto custa, em reais?', 'R$ 108'),
          ler('Qual é a área, em cm²?', '30 cm²'),
          ler('Quantos livros há?', '12 livros'),
          ler('Qual foi a redução em porcentagem?', '20%'),
          ler('Qual é a chance de sair azul?', '37,5%'),
          ler('Quantos passos?', '2 248'),
          ler('Que número é menor?', '−3'),
          ler('Quantos litros?', '1 1/2'),
          ler('Quantos centímetros?', '400 metros'),
          ler('Quantos livros há?', 'doze'),
        ]`,
      )
      expect(lidas).toEqual([108, 30, 12, 20, 0.375, 2248, -3, 1.5, null, null])
    })
})

test('passos que não dependem um do outro valem nas duas ordens', () => {
  for (const [interacao, trocados] of [
    [doIntermediario(254), ['understand', 'represent']],
    [doIntermediario(306), ['understand', 'represent']],
    [doIntermediario(397), ['understand', 'represent']],
    [doAvancado(259), ['represent', 'solve']],
  ] as const) {
    const [a, b] = trocados
    const certa = ['understand', 'represent', 'solve', 'verify']
    const outra = certa.map((id) => (id === a ? b : id === b ? a : id))
    for (const order of [certa, outra])
      expect(confere(interacao, { kind: 'ordering', order }).result, interacao.prompt).toBe(
        'passed',
      )
    const errada = confere(interacao, { kind: 'ordering', order: [...certa].reverse() })
    expect(errada.result).not.toBe('passed')
  }
})

test('os quatro quadrados mágicos do Básico existem e só têm uma casa possível', () => {
  const perguntas = naTela<string[]>(
    'inventor',
    `return data.filter((d) => d.t === 'quadrados-magicos' && d.kind === 'numeric').map((d) => d.q)`,
  )
  expect(perguntas).toHaveLength(4)
  for (const pergunta of perguntas) {
    const [soma = 0, a = 0, b = 0] = (pergunta.match(/\d+/g) ?? []).slice(-3).map(Number)
    const centro = soma / 3
    const c = soma - a - b
    const linhas = [
      a,
      b,
      c,
      centro + c - a,
      centro,
      centro + a - c,
      2 * centro - c,
      2 * centro - b,
      2 * centro - a,
    ]
    expect(new Set(linhas).size, pergunta).toBe(9)
    expect(
      linhas.every((n) => Number.isInteger(n) && n > 0),
      pergunta,
    ).toBe(true)
    for (const trio of [
      [0, 1, 2],
      [3, 4, 5],
      [6, 7, 8],
      [0, 3, 6],
      [1, 4, 7],
      [2, 5, 8],
      [0, 4, 8],
      [2, 4, 6],
    ])
      expect(
        trio.reduce((s, k) => s + (linhas[k] ?? 0), 0),
        pergunta,
      ).toBe(soma)
  }
})

test('o calendário do Básico mostra só as duas primeiras semanas, e a resposta sai da conta', () => {
  const semana = [
    'Segunda-feira',
    'Terça-feira',
    'Quarta-feira',
    'Quinta-feira',
    'Sexta-feira',
    'Sábado',
    'Domingo',
  ]
  const casos = naTela<{ q: string; o: string[] }[]>(
    'inventor',
    `return data.filter((d) => d.t === 'calendario' && d.kind === 'choice').map(({ q, o }) => ({ q, o }))`,
  )
  expect(casos).toHaveLength(4)
  for (const { q, o } of casos) {
    const inicio = semana.findIndex((dia) =>
      q.toLowerCase().includes(`hoje é ${dia.toLowerCase()}`),
    )
    const dias = Number(q.match(/(\d+) dias/)?.[1])
    expect(o, q).toContain(semana[(inicio + dias) % 7] ?? '')
    expect(o, q).toHaveLength(5)
    // As alternativas seguem a ordem da semana.
    const ordem = o.map((dia) => semana.indexOf(dia))
    expect(ordem, q).toEqual([...ordem].sort((x, y) => x - y))
  }
})

test('cada engano previsto recebe um recado que não é o genérico', () => {
  for (const [ler, casos] of [
    [doIntermediario, [385, 386, 387, 388, 408, 409, 410, 411]],
    [doAvancado, [178, 181, 186, 189, 204, 207, 211, 224, 227, 277, 279, 281, 283]],
  ] as const)
    for (const caso of casos) {
      const interacao = ler(caso)
      if (interacao.kind !== 'numeric') throw new Error(`Caso ${caso} deveria pedir um número.`)
      const { value, misreads } = interacao.solution
      expect(confere(interacao, { kind: 'numeric', answer: String(value) }).result).toBe('passed')
      expect(misreads.length, interacao.prompt).toBeGreaterThan(0)
      for (const engano of misreads) {
        const devolvido = confere(interacao, { kind: 'numeric', answer: String(engano.value) })
        expect(devolvido.result, `${caso}: ${engano.value}`).not.toBe('passed')
        expect(devolvido.feedback).toBe(engano.feedback)
      }
    }
})

test('no Avançado, o desenho não escreve o número pedido antes do acerto', () => {
  const paineis = naTela<{ q: string; antes: string; depois: string }[]>(
    'inventor-avancado',
    `const casos = [
      ...[178, 179, 180, 181].map((c) => [c, { v: 2 }]),
      ...[224, 225, 226, 227].map((c) => [c, {}]),
      ...[277, 278, 279].map((c) => [c, { v: 1, showStats: true }]),
      ...[281, 282, 283].map((c) => [c, { v: 3, showOut: true }]),
    ]
    return casos.map(([c, estado]) => {
      D = data[c]; options = D.o; ans = ''; S = estado
      win = false
      const antes = tool()
      win = true
      return { q: D.q, antes, depois: tool() }
    })`,
  )
  for (const { q, antes, depois } of paineis) {
    expect(antes, q).toContain('?')
    expect(antes, q).not.toBe(depois)
    expect(antes + depois, q).not.toMatch(/NaN|Infinity|undefined/)
  }
})

test('as bolinhas das urnas do Intermediário usam a cor do texto', () => {
  const paineis = naTela<{ q: string; html: string }[]>(
    'inventor-intermediario',
    `return [375, 376, 385, 389, 400, 401].map((c) => {
      D = data[c]; options = D.o; ans = ''; S = {}
      return { q: D.q, html: tool() }
    })`,
  )
  const cores = {
    azu: '#2563c9',
    vermelha: '#c9362e',
    amarela: '#ffd04d',
    verde: '#1f7f45',
    branca: '#fff',
  }
  for (const { q, html } of paineis)
    for (const [nome, cor] of Object.entries(cores))
      expect(html.includes(`background:${cor}`), `${q} · ${nome}`).toBe(q.includes(nome))
})
