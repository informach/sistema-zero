/**
 * O "Ver exemplo" dos mapas de Matemática. Cada nível que tem `exemplos.js` passa por aqui: um exemplo
 * por jogo do mapa (25; no Visionário · Intermediário, 35), três passos curtos, conta certa, pergunta
 * diferente das rodadas e desenho que muda.
 * Nível novo: o arquivo em `public/mat-construtor/<nível>/`, o nome em `exampleLevels` (`tela.ts`) e a
 * segunda conta das respostas em `tests/exemplos-matematica/<nível>.ts`.
 */
import { describe, expect, test } from 'bun:test'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { runInNewContext } from 'node:vm'
import {
  exampleLevels,
  levelNames,
  mathBand,
  mathDrawingLevel,
} from '../src/components/kids/construtor/matematica/tela'

const telas = resolve(import.meta.dirname, '../public/mat-construtor')
const niveis = Object.keys(levelNames) as (keyof typeof levelNames)[]
/** A pasta do nível: a do Construtor · Básico é a própria raiz. */
const pasta = (nivel: string) => (nivel === 'basico' ? '' : nivel)
const LIMITE = { pergunta: 180, fala: 120 }

interface Exemplo {
  como: number
  q: string
  r: string
  falas: string[]
  desenhos: string[]
}

/** Os roteiros do nível num navegador de mentira, com os exemplos já desenhados. */
function abrir(nivel: (typeof niveis)[number]): {
  exemplos: Exemplo[]
  rodadas: { caso: number; q: string }[][]
} {
  const roteiro = (nome: string, dono: string = nivel) =>
    readFileSync(resolve(telas, pasta(dono), nome), 'utf8')
  const codigo = [
    roteiro('mapa.js'),
    roteiro('desenhos.js', mathDrawingLevel(nivel)),
    roteiro('jogos.js'),
    roteiro('exemplos.js'),
  ].join('\n;\n')
  // No Construtor o desenho é escrito direto na tela; quem confere é o navegador de verdade.
  const desenhar =
    mathBand(nivel) === 'Construtor'
      ? "''"
      : `(() => {
          D = { ...data[e.como], ...e.dados, q: e.q }
          S = structuredClone(typeof initialBoard === 'function' ? initialBoard() : D.lab || {})
          Object.assign(S, structuredClone(p.tela ?? {}))
          win = !!p.fim
          ans = ''
          const quadro = typeof desk === 'function' ? desk
            : typeof revisedTool === 'function' ? revisedTool : tool
          return p.desenho ? p.desenho() : quadro()
        })()`
  return JSON.parse(
    runInNewContext(
      `${codigo}
      JSON.stringify({
        exemplos: exemplos.map((e, n) => {
          game = n
          return {
            como: e.como, q: e.q, r: e.r,
            falas: e.passos.map((p) => p.fala),
            desenhos: e.passos.map((p) => ${desenhar}),
          }
        }),
        rodadas: games.map((g) =>
          g.slice(1, 4).flat().map((caso) => ({ caso, q: data[caso].q ?? data[caso][0] }))),
      })`,
      {
        innerWidth: 1366,
        structuredClone,
        // Os roteiros do Construtor, ao abrir, também olham o tamanho da tela e somam uma folha de estilo.
        ResizeObserver: class {
          observe() {}
        },
        document: {
          getElementById: () => ({ insertAdjacentHTML() {} }),
          querySelector: () => ({ addEventListener() {} }),
          createElement: () => ({}),
          head: { append() {} },
          fonts: { ready: new Promise(() => {}) },
        },
        window: { addEventListener() {} },
      },
    ),
  )
}

const numeros = (texto: string) => texto.match(/\d+(?:,\d+)?/g)?.join(' ') ?? ''
/** O que a pergunta pede, sem os números: a última frase. */
const pedido = (texto: string) => (texto.split(/(?<=[.!?]) /).at(-1) ?? '').replace(/\d+/g, 'n')
const valor = (texto: string) => Number(texto.replace(',', '.').replace('−', '-'))
/** Só as quatro operações, com vezes e dividido antes de mais e menos. */
function calcular(conta: string): number {
  const [primeiro = '', ...resto] = conta.split(/ ([+−]) /)
  const produto = (termo: string) => {
    const [inicio = '', ...fatores] = termo.split(/ ([×÷]) /)
    let total = valor(inicio)
    for (let k = 0; k < fatores.length; k += 2) {
      const fator = valor(fatores[k + 1] ?? '')
      total = fatores[k] === '×' ? total * fator : total / fator
    }
    return total
  }
  let total = produto(primeiro)
  for (let k = 0; k < resto.length; k += 2)
    total += (resto[k] === '+' ? 1 : -1) * produto(resto[k + 1] ?? '')
  return total
}
const NUMERO = String.raw`\d+(?:,\d+)?`
const CONTA = String.raw`${NUMERO}(?: [×÷+−] ${NUMERO})+`
/** Toda conta escrita no passo, nos dois sentidos: "6 × 7 = 42" e "20 = 2 × 10". */
const igualdades = (fala: string) => [
  ...[...fala.matchAll(new RegExp(`(${CONTA}) = (−?${NUMERO})(?! [×÷+−])`, 'g'))].map((m) => ({
    escrita: m[0],
    conta: calcular(m[1] ?? ''),
    dito: valor(m[2] ?? ''),
  })),
  ...[...fala.matchAll(new RegExp(`(?<![×÷+−] )(?<![\\d,])(${NUMERO}) = (${CONTA})`, 'g'))].map(
    (m) => ({ escrita: m[0], conta: calcular(m[2] ?? ''), dito: valor(m[1] ?? '') }),
  ),
]

test('a lista de níveis com exemplo é a dos arquivos que existem', () => {
  const comArquivo = niveis.filter((n) => existsSync(resolve(telas, pasta(n), 'exemplos.js')))
  expect([...exampleLevels].sort()).toEqual(comArquivo.sort())
})

test('a leitura das contas pega o erro nos dois sentidos', () => {
  expect(igualdades('Teste: 3 × 4 + 8 = 21.')).toEqual([
    { escrita: '3 × 4 + 8 = 21', conta: 20, dito: 21 },
  ])
  expect(igualdades('Assim 20 = 2 × 11 e 1 ÷ 4 = 0,25.').map((i) => i.conta === i.dito)).toEqual([
    true,
    false,
  ])
})

for (const nivel of exampleLevels)
  describe(`Ver exemplo · ${nivel}`, () => {
    const { exemplos, rodadas } = abrir(nivel)

    test('cada jogo do mapa tem três passos curtos', () => {
      expect(exemplos).toHaveLength(rodadas.length)
      const compridos = exemplos.flatMap(({ q, falas }, n) => [
        ...(falas.length === 3 ? [] : [`jogo ${n + 1}: ${falas.length} passos`]),
        ...(q.length <= LIMITE.pergunta ? [] : [`jogo ${n + 1}: pergunta com ${q.length}`]),
        ...falas.flatMap((f, p) =>
          f.length <= LIMITE.fala ? [] : [`jogo ${n + 1}, passo ${p + 1}: ${f.length} letras`],
        ),
      ])
      expect(compridos).toEqual([])
    })

    test('a conta está certa, e o último passo diz a resposta', async () => {
      const { contas } = (await import(`./exemplos-matematica/${nivel}`)) as {
        contas: (() => number | string)[]
      }
      const texto = (v: number | string) =>
        typeof v === 'number' ? String(v).replace('.', ',').replace('-', '−') : v
      expect(exemplos.map((e) => e.r)).toEqual(contas.map((conta) => texto(conta())))
      const calados = exemplos.flatMap((e, n) => (e.falas[2]?.includes(e.r) ? [] : [n + 1]))
      expect(calados).toEqual([])
      const erradas = exemplos.flatMap((e, n) =>
        e.falas.flatMap((fala) =>
          igualdades(fala)
            .filter((i) => Math.abs(i.conta - i.dito) > 1e-9)
            .map((i) => `jogo ${n + 1}: ${i.escrita}`),
        ),
      )
      expect(erradas).toEqual([])
    })

    test('o caso do exemplo não é o de nenhuma rodada do jogo', () => {
      const repetidos = exemplos.flatMap((e, n) => {
        const doJogo = rodadas[n] ?? []
        const modelo = doJogo.some((r) => r.caso === e.como)
        const igual = doJogo.find(
          (r) => r.q === e.q || (pedido(r.q) === pedido(e.q) && numeros(r.q) === numeros(e.q)),
        )
        return [
          ...(modelo ? [] : [`jogo ${n + 1}: a etapa ${e.como} é de outro jogo`]),
          ...(igual ? [`jogo ${n + 1}: igual à etapa ${igual.caso}`] : []),
        ]
      })
      expect(repetidos).toEqual([])
    })

    test('o texto é o da criança, sem nome interno', () => {
      const estranho =
        /undefined|null|NaN|\[object|_|—|\b(?:familia|relação central|justification|lab|case)\b/i
      const achados = exemplos.flatMap((e, n) =>
        [e.q, ...e.falas].filter((t) => estranho.test(t)).map((t) => `jogo ${n + 1}: ${t}`),
      )
      expect(achados).toEqual([])
    })

    test('o desenho muda a cada passo', () => {
      if (mathBand(nivel) === 'Construtor') return
      const parados = exemplos.flatMap((e, n) => [
        ...(new Set(e.desenhos).size === 3 ? [] : [`jogo ${n + 1}: desenho repetido`]),
        ...(e.desenhos.some((d) => /undefined|NaN|\[object/.test(d))
          ? [`jogo ${n + 1}: desenho com buraco`]
          : []),
      ])
      expect(parados).toEqual([])
    })
  })
