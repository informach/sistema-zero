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
import {
  casoDoInventor,
  PESSOAS_DA_FILA,
  paresDaLista,
  parseLista,
  pistaQueFalta,
} from '@sistemazero/core/activity-labs/client/inventor'
import { parseActivityManifestJson } from '@sistemazero/core/activity-manifests'
import basic from '../src/components/kids/construtor/matematica/inventor.json'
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
const doBasico = interacoes('basico', 5, basic)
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

test('os quatro quadrados mágicos do Básico existem e só deixam um número na casa pedida', () => {
  type Magico = { q: string; casas: (number | null)[]; estrela: number }
  const desenhados = naTela<(Magico & { i: number })[]>(
    'inventor',
    `return data.flatMap((d, i) => {
      if (d.t !== 'quadrados-magicos' || d.kind !== 'numeric') return []
      if (d.fig) return [{ i, q: d.q, casas: d.fig.casas, estrela: d.fig.estrela }]
      const [a, b] = d.q.match(/\\d+/g).slice(-2).map(Number)
      return [{ i, q: d.q, casas: [a, b, null, null, null, null, null, null, null], estrela: 2 }]
    })`,
  )
  expect(desenhados).toHaveLength(4)
  for (const { i, q, casas, estrela } of desenhados) {
    const soma = Number(q.match(/soma (\d+)/)?.[1] ?? 0)
    const achados = new Set<number>()
    for (let centro = 1; centro <= 15; centro++)
      for (let a = 1; a < 2 * centro; a++)
        for (let c = 1; c < 2 * centro; c++) {
          if (soma && soma !== 3 * centro) continue
          const b = 3 * centro - a - c
          const quadrado = [a, b, c, centro + c - a, centro, centro + a - c]
          quadrado.push(2 * centro - c, 2 * centro - b, 2 * centro - a)
          if (quadrado.some((n) => n < 1) || new Set(quadrado).size !== 9) continue
          if (casas.every((n, k) => n === null || n === quadrado[k]))
            achados.add(quadrado[estrela] ?? 0)
        }
    expect([...achados], q).toHaveLength(1)
    const [resposta] = achados
    expect(confere(doBasico(i), { kind: 'numeric', answer: String(resposta) }).result, q).toBe(
      'passed',
    )
  }
})

test('no calendário do Básico, a resposta sai da conta e as alternativas seguem a semana', () => {
  const semana = [
    'Segunda-feira',
    'Terça-feira',
    'Quarta-feira',
    'Quinta-feira',
    'Sexta-feira',
    'Sábado',
    'Domingo',
  ]
  const casos = naTela<{ i: number; q: string; o: string[] }[]>(
    'inventor',
    `return data.flatMap(({ t, kind, q, o }, i) =>
      t === 'calendario' && kind === 'choice' ? [{ i, q, o }] : [])`,
  )
  expect(casos).toHaveLength(3)
  for (const { i, q, o } of casos) {
    const inicio = semana.findIndex((dia) =>
      q.toLowerCase().includes(`hoje é ${dia.toLowerCase()}`),
    )
    const dias = Number(q.match(/(\d+) dias/)?.[1]) * (q.includes('foi há') ? -1 : 1)
    const certa = semana[(((inicio + dias) % 7) + 7) % 7] ?? ''
    const interacao = doBasico(i)
    if (interacao.kind !== 'choice') throw new Error(`${q}: deveria ser de escolha.`)
    const { choices } = interacao.config
    expect(
      choices.map(({ label }) => label),
      q,
    ).toEqual(o)
    expect(choices.find(({ id }) => id === interacao.solution.answerId)?.label, q).toBe(certa)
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
      [178, { v: 2 }],
      [224, {}],
      [277, { v: 1, showStats: true }],
      [281, { v: 3, showOut: true }],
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

test('todo desenho feito por medida, nos três níveis, abre sem conta quebrada, antes e depois do acerto', () => {
  for (const nivel of ['inventor', 'inventor-intermediario', 'inventor-avancado']) {
    const paineis = naTela<{ q: string; html: string }[]>(
      nivel,
      `return data.filter((d) => d.fig).map((d) => {
        D = d; options = D.o; ans = ''; S = {}
        win = false
        const antes = tool()
        win = true
        return { q: D.q, html: antes + tool() }
      })`,
    )
    expect(paineis.length).toBeGreaterThan(0)
    const quebradas = paineis.filter(({ html }) => /NaN|Infinity|undefined/.test(html))
    expect(
      quebradas.map(({ q }) => q),
      nivel,
    ).toEqual([])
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

const niveis = ['inventor', 'inventor-intermediario', 'inventor-avancado'] as const

test('“7 cm” vale mesmo quando a pergunta fala em área antes', () => {
  for (const nivel of niveis) {
    const lidas = naTela<(number | null)[]>(
      nivel,
      `const ler = (q, x) => { D = { q }; return number(x) }
      const q = 'Um retângulo tem área 84 cm² e largura 7 cm. Qual é o comprimento, em centímetros?'
      return [ler(q, '12 cm'), ler(q, '12 cm²'), ler('A base tem 7 cm. Qual é a área, em cm²?', '84 cm²')]`,
    )
    expect(lidas, nivel).toEqual([12, null, 84])
  }
})

test('o mesmo erro não repete a frase: primeiro o engano, depois o passo', () => {
  for (const nivel of niveis) {
    const falas = naTela<string[]>(
      nivel,
      `save = () => {}
      D = { q: 'Quanto é 6 × 7?', o: [], kind: 'numeric', hint: 'Comece por 5 × 7.', step: '5 × 7 = 35. Falta um 7.' }
      options = []; ans = '13'; win = false; S = {}
      return [mistake('13 é 6 + 7.'), mistake('13 é 6 + 7.'), mistake('13 é 6 + 7.')]`,
    )
    expect(falas[0], nivel).toBe('13 é 6 + 7.')
    expect(falas[1], nivel).toContain('5 × 7 = 35. Falta um 7.')
    expect(new Set(falas).size, nivel).toBe(3)
  }
})

test('“não sei” e uma palavra solta não contam como explicação', () => {
  for (const nivel of niveis) {
    const falta = naTela<boolean[]>(
      nivel,
      `return ['', 'não sei', 'Nao consegui', 'porque', 'Não sobra nenhum par, então é par.', 'Expliquei em voz alta'].map((t) => !!unready(t))`,
    )
    expect(falta, nivel).toEqual([true, true, true, true, false, false])
  }
})

test('toda pergunta aberta tem uma parte conferida, com recado para cada resposta errada', () => {
  for (const nivel of niveis) {
    const casos = naTela<
      {
        q: string
        ask: { q: string; o: string[]; a: string; h: string; e: string; r: Record<string, string> }
      }[]
    >(
      nivel,
      `return data.filter((d) => d.kind === 'justification').map(({ q, ask }) => ({ q, ask }))`,
    )
    expect(casos.length, nivel).toBeGreaterThan(0)
    for (const { q, ask } of casos) {
      expect(ask.o, q).toContain(ask.a)
      expect(new Set(ask.o).size, q).toBe(ask.o.length)
      expect(Object.keys(ask.r).sort(), q).toEqual(ask.o.filter((x) => x !== ask.a).sort())
      expect(ask.h && ask.e, q).toBeTruthy()
    }
  }
})

test('a ponte de cada jogo explica o erro e o acerto', () => {
  for (const nivel of niveis) {
    const pontes = naTela<string[][]>(nivel, 'return bridges')
    expect(pontes, nivel).toHaveLength(25)
    for (const [pergunta, certa, errada, acerto, erro] of pontes) {
      expect(certa && errada && acerto && erro, `${nivel}: ${pergunta}`).toBeTruthy()
      expect(certa, pergunta).not.toBe(errada)
      expect(acerto, pergunta).not.toBe(erro)
    }
  }
})

test('todo caso tem duas ajudas diferentes, sem nome interno nem recado vazio', () => {
  for (const nivel of niveis) {
    const casos = naTela<{ q: string; kind: string; hint: string; step: string }[]>(
      nivel,
      'return data.map(({ q, kind, hint, step }) => ({ q, kind, hint, step }))',
    )
    for (const { q, kind, hint, step } of casos) {
      if (kind === 'lab') continue
      expect(hint && step, q).toBeTruthy()
      expect(hint, q).not.toBe(step)
      expect(`${q} ${hint} ${step}`, q).not.toMatch(/relação central|relação pedida|—|undefined/)
    }
  }
})

describe('os laboratórios próprios conferem igual na tela e no servidor', () => {
  const laboratorio = (caso: number, novo: boolean) => {
    const interacao = doIntermediario(caso)
    if (interacao.kind !== 'lab') throw new Error('Laboratório ausente.')
    return novo ? interacao.config.transfer : interacao.config
  }
  type Pessoa = (typeof PESSOAS_DA_FILA)[number]
  const permutar = (nomes: readonly Pessoa[]): Pessoa[][] =>
    nomes.length < 2
      ? [[...nomes]]
      : nomes.flatMap((nome) =>
          permutar(nomes.filter((outro) => outro !== nome)).map((resto) => [nome, ...resto]),
        )

  for (const caso of [260, 261, 262, 263])
    test(`fila do caso ${caso}`, () => {
      const { launch } = laboratorio(caso, caso % 2 === 1)
      const fila = casoDoInventor(launch)
      if (fila?.kind !== 'order') throw new Error('Fila ausente.')
      const ordens = permutar(PESSOAS_DA_FILA)
      const tela = naTela<(string | null)[]>(
        'inventor-intermediario',
        `const { i, launch } = data[${caso}]
        return ${JSON.stringify(ordens)}.map((o) => queueBroken(i, launch.variant, o) ?? null)`,
      )
      expect(tela).toEqual(ordens.map((ordem) => pistaQueFalta(fila, ordem) ?? null))
    })

  for (const caso of [11, 12, 13, 14])
    test(`lista do caso ${caso}`, () => {
      const { launch, initialState } = laboratorio(caso, caso % 2 === 0)
      const estado = parseLista(launch, initialState)
      const pares = paresDaLista(launch, estado)
      const podem = pares.filter((par) => par.allowed).map((par) => par.id)
      const tela = naTela<{ podem: string[]; pronto: string; conta: string; launch: unknown }>(
        'inventor-intermediario',
        `D = data[${caso}]
        const olha = (selected) => { S = { ...D.lab, selected, touched: true }; ready = ''; lab(D.i); return ready }
        const podem = ${JSON.stringify(pares.map((par) => par.id))}.filter((id) => !olha([id]).startsWith('Desmarque'))
        return { podem, pronto: olha(podem), conta: talk.done, launch: D.launch }`,
      )
      expect(tela.podem).toEqual(podem)
      expect(tela.pronto).toBe('')
      expect(tela.conta).toEndWith(` = ${podem.length}.`)
      expect(tela.launch).toEqual(launch)
    })
})
