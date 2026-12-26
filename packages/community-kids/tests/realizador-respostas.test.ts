/**
 * Matemática do Realizador (adultos que recomeçam): cada engano previsto recebe o seu recado, a
 * dica do formulário é a mesma do jogo e "Ver exemplo" resolve um caso com outros números.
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
import advanced from '../src/components/kids/construtor/matematica/realizador-avancado.json'
import basic from '../src/components/kids/construtor/matematica/realizador-basico.json'
import intermediate from '../src/components/kids/construtor/matematica/realizador-intermediario.json'

const telas = resolve(import.meta.dirname, '../public/mat-construtor')
const docs = resolve(
  import.meta.dirname,
  '../../../docs/aulas-interativas/realizador/bibliotecas/matematica-olimpica/importacao',
)

type Caso = {
  q: string
  dicas: string[]
  erros: string[]
  exemplo: string[]
}

/** Os três roteiros do nível num navegador de mentira; `codigo` roda depois deles. */
function naTela<T>(nivel: string, codigo: string): T {
  const roteiros = ['mapa.js', 'desenhos.js', 'jogos.js'].map((nome) =>
    readFileSync(resolve(telas, `realizador-${nivel}`, nome), 'utf8'),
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

/** Todas as variantes da pergunta de cada caso, na ordem dos casos do jogo. */
function interacoes(nivel: string, partes: number, casos: { atividade: string; etapa: number }[]) {
  const atividades = new Map(
    Array.from({ length: partes }, (_, k) => {
      const manifesto = parseActivityManifestJson(
        readFileSync(resolve(docs, `matematica-realizador-${nivel}-0${k + 1}.json`), 'utf8'),
      )
      if (manifesto.kind !== 'library') throw Error('Manifesto incorreto')
      return manifesto.activities.map((a) => [a.content.title, a] as const)
    }).flat(),
  )
  return casos.map(({ atividade, etapa }): ActivityInteractionDefinition[] => {
    const variantes = atividades.get(atividade)?.content.variants ?? []
    return variantes.flatMap(({ steps }) => {
      const passo = steps[etapa]
      return passo?.workspace.kind === 'interactive' ? [passo.workspace.interaction] : []
    })
  })
}

for (const [nivel, nome, partes, casos, numericas] of [
  ['basico', 'Básico', 6, basic, 192],
  ['intermediario', 'Intermediário', 6, intermediate, 184],
  ['avancado', 'Avançado', 4, advanced, 1],
] as const)
  describe(`Realizador ${nome}`, () => {
    const perguntas = interacoes(nivel, partes, casos)
    const naPagina = naTela<Caso[]>(
      nivel,
      `port = { postMessage() {} }
      return data.map((d, k) => {
        id = k
        game = games.findIndex((g) => g.slice(1, 4).flat().includes(k))
        D = d; options = D.o; ans = ''; S = {}; win = review = false
        if (d.t === 'oficina-pecas') workshop(d.j)
        if (openQ()) S = { feitas: itens().length, valores: itens().map((x) => String(x.r)) }
        const dicas = guidance()
        S = {}
        const erros = openQ() || d.kind === 'pieces' ? [] : [1, 2, 3].map(() => recado('Um engano.'))
        return { q: D.q, dicas, erros, exemplo: workedData() }
      })`,
    )

    test('o formulário da trilha usa as duas dicas do jogo', () => {
      expect(naPagina).toHaveLength(perguntas.length)
      for (const [k, { q, dicas }] of naPagina.entries()) {
        expect(perguntas[k]?.length, q).toBeGreaterThan(0)
        for (const { prompt, hints } of perguntas[k] ?? []) {
          expect(prompt).toBe(q)
          expect(hints, q).toEqual(dicas)
        }
      }
    })

    test('toda pergunta de número tem enganos previstos, cada um com o seu recado', () => {
      let conferidas = 0
      for (const [k, variantes] of perguntas.entries())
        for (const interacao of variantes) {
          if (interacao.kind !== 'numeric') continue
          if (interacao === variantes[0]) conferidas++
          const { value, misreads } = interacao.solution
          const responder = (answer: string) =>
            evaluateActivityInteraction(interacao, { kind: 'numeric', answer })
          expect(responder(String(value)).result, interacao.prompt).toBe('passed')
          expect(misreads.length, interacao.prompt).toBeGreaterThan(0)
          expect(new Set(misreads.map((x) => x.value)).size).toBe(misreads.length)
          for (const engano of misreads) {
            const { result, feedback } = responder(String(engano.value))
            expect(result, `${k} · ${interacao.prompt} · ${engano.value}`).not.toBe('passed')
            expect(feedback).toBe(engano.feedback)
          }
        }
      expect(conferidas).toBe(numericas)
    })

    test('o primeiro erro diz o engano, o segundo dá o próximo passo e o terceiro aponta o exemplo', () => {
      for (const { q, dicas, erros } of naPagina) {
        if (!erros.length) continue
        expect(erros[0], q).toBe('Um engano.')
        expect(erros[1], q).toContain(dicas[1] ?? '')
        expect(erros[2], q).toContain('Ver exemplo')
      }
    })

    test('“Ver exemplo” pergunta outra coisa e traz a conta e a explicação', () => {
      const enunciados = new Set(naPagina.map(({ q }) => q))
      for (const { q, exemplo } of naPagina) {
        const [titulo, pergunta = '', conta, porque] = exemplo
        for (const parte of [titulo, conta, porque]) expect(parte?.trim(), q).toBeTruthy()
        expect(enunciados.has(pergunta), pergunta).toBe(false)
        expect(pergunta, q).toContain('?')
      }
    })
  })

test('no Básico, a lista de “Qual é o maior número” nunca vem na ordem da resposta', () => {
  const casos = naTela<string[]>(
    'basico',
    `return data.filter((d) => d.t === 'extremos').map((d) => d.q)`,
  )
  expect(casos).toHaveLength(4)
  // Os casos com três algarismos soltos no enunciado; o do milhão não tem lista.
  const listas = casos.flatMap((q) => {
    const lista = q.match(/com (\d), (\d) e (\d), sem repetir/i)
    return lista ? [{ q, lista: lista.slice(1).map(Number) }] : []
  })
  expect(listas).toHaveLength(3)
  for (const { q, lista } of listas) expect(Math.max(...lista), q).toBe(lista.at(-1) ?? -1)
})

test('milhar com ponto, fração equivalente e decimal com vírgula ou ponto também acertam', () => {
  const conferir = (interacao: ActivityInteractionDefinition | undefined, answer: string) => {
    if (!interacao) throw new Error('Caso sem pergunta.')
    return evaluateActivityInteraction(interacao, { kind: 'numeric', answer }).result
  }
  const basico = interacoes('basico', 6, basic)
  const milhar = basico.flat().find((x) => x.prompt.startsWith('Calcule 1257+2368'))
  for (const resposta of ['3625', '3.625']) expect(conferir(milhar, resposta)).toBe('passed')
  const chance = interacoes('intermediario', 6, intermediate)
    .flat()
    .find((x) => x.prompt.startsWith('Uma moeda comum é lançada duas vezes'))
  for (const resposta of ['3/4', '6/8', '0,75', '0.75'])
    expect(conferir(chance, resposta)).toBe('passed')
})

// Em 25/12/2026 "Calculadora" aparecia cortada em cima do botão de som, nos três níveis: a tela
// comum dá largura de ícone a esse botão, que aqui tem texto. O estilo do básico vale para os três.
test('o botão da calculadora cresce com o texto', () => {
  const css = readFileSync(resolve(telas, 'realizador-basico/tela.css'), 'utf8')
  const regra = css.match(/\nbody #play #adultButton \{([^}]+)\}/)?.[1]
  expect(regra).toContain('width: auto;')
  for (const nivel of ['basico', 'intermediario', 'avancado'])
    expect(readFileSync(resolve(telas, `realizador-${nivel}/jogos.js`), 'utf8')).toContain(
      "calc.innerHTML = ui.calculator + '<span>Calculadora</span>'",
    )
})
