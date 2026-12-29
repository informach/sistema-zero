// O "Ver exemplo" dos jogos de finanças do Construtor e do Inventor não pode entregar a rodada: nenhum passo
// do exemplo deixa a mesa numa combinação aceita pelo gabarito, nem de passagem. A simulação segue o
// `startDemo` e o `change` do board.js do member-shell (casos próprios e mesas trocadas incluídos).
import { describe, expect, test } from 'bun:test'
import construtorAvancadoGabarito from '../src/activity-games/construtor-avancado-gabarito.json'
import {
  advancedDemos,
  advancedGames,
  constructorDemos,
  constructorGames,
  intermediateDemos,
  intermediateGames,
} from '../src/activity-games/construtor-financas'
import construtorGabarito from '../src/activity-games/construtor-gabarito.json'
import construtorIntermediarioGabarito from '../src/activity-games/construtor-intermediario-gabarito.json'
import {
  CASO_DA_BASE,
  CASO_DAS_PARTES,
  CASO_DO_BILHETE,
  CASO_DO_MENOR_SALDO,
  CASO_DO_PRAZO,
  CASO_DOS_RECIBOS,
  estadosDoExemplo,
  type PassoDoExemplo,
} from '../src/activity-games/exemplos-financas'
import inventorAvancadoGabarito from '../src/activity-games/inventor-avancado-gabarito.json'
import {
  inventorAdvancedGames,
  inventorDemos,
  inventorGames,
  inventorIntermediateGames,
} from '../src/activity-games/inventor-financas'
import inventorGabarito from '../src/activity-games/inventor-gabarito.json'
import inventorIntermediarioGabarito from '../src/activity-games/inventor-intermediario-gabarito.json'

type Rodada = {
  kind: string
  init: number[]
  bounds: number[][]
  example?: (string | number)[][]
  lines?: string[]
  demoInit?: number[]
  visual?: unknown
  rows?: unknown[]
  facts?: string[]
}
type Jogo = { rounds: Rodada[] }
type Gabarito = { rounds: { accepted: number[][] }[] }[]
const colecoes: [string, Jogo[], Gabarito, Record<string, string[]>, boolean, boolean][] = [
  [
    'Construtor básico',
    constructorGames as Jogo[],
    construtorGabarito,
    constructorDemos,
    false,
    false,
  ],
  [
    'Construtor intermediário',
    intermediateGames as Jogo[],
    construtorIntermediarioGabarito,
    intermediateDemos,
    true,
    false,
  ],
  [
    'Construtor avançado',
    advancedGames as Jogo[],
    construtorAvancadoGabarito,
    advancedDemos,
    true,
    false,
  ],
  ['Inventor básico', inventorGames as Jogo[], inventorGabarito, inventorDemos, true, true],
  [
    'Inventor intermediário',
    inventorIntermediateGames as Jogo[],
    inventorIntermediarioGabarito,
    inventorDemos,
    true,
    true,
  ],
  [
    'Inventor avançado',
    inventorAdvancedGames as Jogo[],
    inventorAvancadoGabarito,
    inventorDemos,
    true,
    true,
  ],
]
const passos = (example: readonly (readonly (string | number)[])[]) =>
  example.map(([a, i, j]) => [
    String(a),
    Number(i),
    j === undefined ? undefined : Number(j),
  ]) as PassoDoExemplo[]

// O exemplo que o board.js roda para a rodada: a mesa (estado inicial) e os passos, ou um caso próprio.
function exemplo(m: Rodada, jogo: number, intermediario: boolean) {
  const own = (caso: string) => ({ caso, init: m.init, example: passos(m.example ?? []) })
  if (m.kind === 'link')
    return intermediario
      ? {
          caso: 'bilhete',
          init: [...CASO_DO_BILHETE.init],
          example: passos(CASO_DO_BILHETE.example),
        }
      : { caso: 'Debinha vai desenhar', init: [-1], example: passos(m.example ?? []) }
  if (m.kind === 'growth')
    return { caso: 'base', init: [...CASO_DA_BASE.init], example: passos(CASO_DA_BASE.example) }
  if (m.kind === 'time') return own('prazo')
  if (m.kind === 'minimum') return own('menor saldo')
  if (m.kind === 'fraction' && intermediario) return own('coleção')
  if (!intermediario) {
    if (m.kind === 'fraction')
      return { caso: 'partes', init: [...CASO_DAS_PARTES.init], example: passos(m.example ?? []) }
    if (m.kind === 'ledger')
      return { caso: 'recibos', init: [...CASO_DOS_RECIBOS.init], example: passos(m.example ?? []) }
    if (m.kind === 'pay' || m.kind === 'audit' || m.kind === 'chart')
      return own('próprio do básico')
    if (m.kind === 'pack' && jogo === 3)
      return {
        caso: '',
        init: m.init,
        example: passos([
          ['flip', 2],
          ['flip', 1],
          ['flip', 2],
        ]),
      }
    if (m.kind === 'race') return { caso: '', init: [2], example: passos(m.example ?? []) }
    if (m.kind === 'date' && jogo === 29)
      return { caso: '', init: [13], example: passos(m.example ?? []) }
  }
  return { caso: '', init: m.demoInit ?? m.init, example: passos(m.example ?? []) }
}

describe('Ver exemplo dos jogos de finanças', () => {
  for (const [nome, jogos, gabarito, demos, intermediario] of colecoes)
    test(nome + ' · nenhum exemplo passa por uma combinação aceita', () => {
      const falhas: string[] = []
      jogos.forEach((g, gi) => {
        g.rounds.forEach((m, ri) => {
          const id = nome + ' · jogo ' + (gi + 1) + ', rodada ' + (ri + 1) + ' (' + m.kind + ')'
          const accepted = gabarito[gi]?.rounds[ri]?.accepted ?? []
          const { caso, init, example } = exemplo(m, gi + 1, intermediario)
          if (!example.length) falhas.push(id + ': exemplo vazio')
          const lines = m.kind === 'link' && intermediario ? CASO_DO_BILHETE.lines : m.lines
          const falas = lines ?? demos[m.kind]
          if (falas?.length !== example.length + 1)
            falhas.push(
              id + ': ' + (falas?.length ?? 0) + ' falas para ' + example.length + ' passos',
            )
          const estados = estadosDoExemplo(m.kind, init, example, intermediario)
          let antes = init.join()
          estados.forEach((s, k) => {
            if (example[k]?.[0] !== 'pick' && s.join() === antes)
              falhas.push(id + ': o passo ' + (k + 1) + ' não muda a mesa')
            antes = s.join()
          })
          if (caso) return
          for (const [k, s] of estados.entries())
            if (accepted.some((a) => a.join() === s.join()))
              falhas.push(id + ': o passo ' + (k + 1) + ' mostra a resposta ' + s.join())
          for (const [k, s] of estados.entries())
            if (s.some((v, i) => v < (m.bounds[i]?.[0] ?? 0) || v > (m.bounds[i]?.[1] ?? 0)))
              falhas.push(id + ': o passo ' + (k + 1) + ' sai dos limites')
        })
      })
      expect(falhas).toEqual([])
    })

  test('os casos próprios não repetem a mesa de nenhuma rodada', () => {
    const iguais: string[] = []
    const fichas = new Set<string>(CASO_DO_BILHETE.rows.map((row) => row[1]))
    for (const [nome, jogos] of colecoes)
      jogos.forEach((g, gi) => {
        g.rounds.forEach((m, ri) => {
          const id = nome + ' · jogo ' + (gi + 1) + ', rodada ' + (ri + 1)
          const visual = (m.visual ?? {}) as Record<string, unknown>
          const igual = (caso: Record<string, unknown>) =>
            Object.entries(caso).every(([k, v]) => JSON.stringify(visual[k]) === JSON.stringify(v))
          if (
            m.kind === 'link' &&
            (m.rows ?? []).some((row) => fichas.has((row as string[])[1] ?? ''))
          )
            iguais.push(id + ': ficha do bilhete de treino')
          if (m.kind === 'link' && m.facts?.includes(CASO_DO_BILHETE.facts[0]))
            iguais.push(id + ': bilhete de treino')
          if (
            m.kind === 'growth' &&
            igual({ a: CASO_DA_BASE.visual.a, tax: CASO_DA_BASE.visual.tax })
          )
            iguais.push(id + ': bases')
          if (m.kind === 'time' && igual(CASO_DO_PRAZO.visual)) iguais.push(id + ': prazo')
          if (m.kind === 'fraction' && igual({ a: CASO_DAS_PARTES.visual.a, d: 4 }))
            iguais.push(id + ': partes')
          if (m.kind === 'ledger' && igual(CASO_DOS_RECIBOS.visual)) iguais.push(id + ': recibos')
          if (m.kind === 'minimum' && igual(CASO_DO_MENOR_SALDO.visual))
            iguais.push(id + ': menor saldo')
        })
      })
    expect(iguais).toEqual([])
  })
})
