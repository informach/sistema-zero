// O "Ver exemplo", as dicas, os casos e os laboratórios do AVANÇADO dos jogos de finanças do Realizador (revisão
// de 22/12/2026, registros em docs/aulas-interativas/realizador/educacao-financeira/producao-flat2d/). O exemplo
// ensina o gesto, nunca a resposta: nenhum passo deixa a mesa numa combinação aceita, nem de passagem, e a
// última fala devolve a vez. As rodadas de bilhetes, fichas em linhas e relatórios têm caso próprio de adulto,
// sem repetir nenhuma outra faixa nem o avançado do Visionário. Cada laboratório tem enunciado próprio e o
// dinheiro numa escala própria, diferente da do Visionário no mesmo jogo.
import { expect, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import arquitetoAdvanced from '../src/activity-games/arquiteto-avancado-cenas.json'
import { realizadorAdvancedGames } from '../src/activity-games/arquiteto-financas'
import { orientarArquiteto } from '../src/activity-games/arquiteto-retorno'
import answers from '../src/activity-games/realizador-avancado-gabarito.json'
import {
  ESCALA_DOS_LABORATORIOS_DO_REALIZADOR,
  escalaDoLaboratorioDoRealizador,
  SEM_ESCALA_DO_REALIZADOR,
} from '../src/activity-games/realizador-laboratorios'
import visionarioAdvanced from '../src/activity-games/visionario-avancado-cenas.json'
import {
  ESCALA_DOS_LABORATORIOS,
  reaisNaEscala,
  SEM_ESCALA,
} from '../src/activity-games/visionario-laboratorios'

type Round = (typeof realizadorAdvancedGames)[number]['rounds'][number]
type Answer = { accepted: number[][]; reason: number; lesson: string; prediction?: string }
const games = realizadorAdvancedGames
const gabarito = answers as unknown as { rounds: Answer[] }[]
const dir = resolve(import.meta.dirname, '../src/activity-games')

// Todas as rodadas de todas as outras faixas de finanças (o próprio avançado do Realizador fica de fora).
const outras = readdirSync(dir)
  .filter((f) => f.endsWith('-cenas.json') && f !== 'realizador-avancado-cenas.json')
  .flatMap((f) => {
    const jogos = JSON.parse(readFileSync(resolve(dir, f), 'utf8')) as unknown
    return Array.isArray(jogos)
      ? (jogos as { rounds?: { q?: string; training?: { q?: string } }[] }[]).flatMap(
          (g) => g.rounds ?? [],
        )
      : []
  })

// As mesmas ações do player (arquiteto-intermediario.js no modo do Realizador): o exemplo começa do treino
// quando ele traz outra mesa; nos bilhetes, só o primeiro bilhete aparece.
function states(m: Round) {
  let s =
    m.kind === 'link'
      ? [-1]
      : m.training?.init && m.kind !== 'review'
        ? [...m.training.init]
        : [...m.init]
  let chosen = -1
  const out: number[][] = []
  for (const [a, i = 0, j = 0] of (m.example ?? []) as [string, number, number][]) {
    s = [...s]
    if (a === 'pick') chosen = chosen === i ? -1 : i
    if (a === 'place' && (chosen >= 0 || (s[i] ?? -1) >= 0)) {
      if (chosen >= 0 && s.includes(chosen)) s[s.indexOf(chosen)] = s[i] ?? -1
      s[i] = chosen
      chosen = -1
    }
    if (a === 'inc') s[i] = (s[i] ?? 0) + j
    if (a === 'set') s[i] = j
    if (a === 'flip') s[i] = s[i] ? 0 : 1
    out.push(s)
  }
  return out
}

test('O Ver exemplo não passa pela resposta e devolve a vez', () => {
  const falhas: string[] = []
  for (const [g, game] of games.entries())
    for (const [r, m] of game.rounds.entries()) {
      const id = `${g + 1}.${r + 1} ${m.kind}`
      const accepted = gabarito[g]?.rounds[r]?.accepted ?? []
      if (m.example?.length !== 3 || m.lines?.length !== 4) falhas.push(`${id}: passos e falas`)
      if (!/sua vez|decida você/.test(m.lines?.[3] ?? ''))
        falhas.push(`${id}: a última fala não devolve a vez`)
      const passos = states(m)
      if (m.kind !== 'review')
        for (const s of passos)
          if (accepted.some((a) => a.join() === s.join()))
            falhas.push(`${id}: o exemplo passa por ${s.join(',')}`)
      if (m.kind === 'link') {
        const ficha = passos[1]?.[0]
        if (ficha === undefined || ficha < 0 || ficha === accepted[0]?.[0])
          falhas.push(`${id}: o exemplo encaixa a ficha certa do primeiro bilhete`)
        for (const row of m.rows ?? [])
          if (m.h.includes(row[2] as string))
            falhas.push(`${id}: a dica diz a descrição de uma ficha`)
      }
      if (m.kind === 'pair') {
        if (passos.some((s) => !s.includes(-1)))
          falhas.push(`${id}: o exemplo preenche as duas linhas`)
        if (m.training?.rows) falhas.push(`${id}: o treino repete a rodada com as linhas trocadas`)
        for (const c of (m.visual.cards ?? []) as string[][]) {
          if (m.lines?.some((l) => l.includes(`${c[1]} · ${c[2]}`)))
            falhas.push(`${id}: o exemplo liga a ficha`)
          if (m.h.includes(c[2] as string)) falhas.push(`${id}: a dica lista as fichas`)
        }
      }
      if (m.kind === 'review') {
        // O treino é um caso separado: não é rodada de faixa nenhuma, nem treino do Visionário.
        const treino = m.training?.q?.replace(/^Exemplo de treino · /, '') ?? ''
        if (!m.training?.q?.startsWith('Exemplo de treino · '))
          falhas.push(`${id}: treino fora do modelo`)
        if (/Troquei B por C|combina com o caso/.test(m.lines?.join(' ') ?? ''))
          falhas.push(`${id}: fala antiga do relatório`)
        if (m.training?.items?.some((item) => (m.visual.items as string[]).includes(item)))
          falhas.push(`${id}: o treino repete uma frase da rodada`)
        for (const o of [...outras, ...games.flatMap((x) => x.rounds)])
          if (o.q === treino) falhas.push(`${id}: o treino é outra rodada`)
        for (const o of outras)
          if (o.training?.q === m.training?.q) falhas.push(`${id}: treino de outra faixa`)
      }
      if (m.forecast && m.ask && m.forecast[0] === m.ask)
        falhas.push(`${id}: a previsão repete a pergunta da justificativa`)
    }
  expect(falhas).toEqual([])
})

test('Bilhetes, fichas em linhas e relatórios têm caso próprio, sem repetir outra faixa', () => {
  const qs = new Set(outras.map((r) => r.q))
  let rodadas = 0
  const repetidos = games.flatMap((g, i) =>
    g.rounds.flatMap((r, j) => {
      if (r.kind === 'lab') return []
      rodadas++
      return qs.has(r.q) || /^(Ligue cada bilhete|Qual critério combina)/.test(r.q)
        ? [`${i + 1}.${j + 1}: ${r.q}`]
        : []
    }),
  )
  expect(rodadas).toBe(98)
  expect(repetidos).toEqual([])
})

test('As dicas, as falas e o caderno não voltam a entregar a resposta', () => {
  const textos = JSON.stringify(games)
  const voltaram = [
    'Escolhi a ficha',
    'Troquei B por C',
    'A primeira escolha não combina com o caso.',
    'A primeira frase tem apoio nos dados.',
    'Bilhete 1 · ',
    'Compare as duas pistas.',
    'Procure nas fichas estes critérios.',
    'Depois do compromisso restam 760.',
    'O pacote custa 69, que é maior que 35.',
    'Três juros de 10% da mesma base dão fator 1,30.',
    'Divida o saldo por 1,10',
    'Eleve 1,005 à potência 12',
    'Divida o saldo final pelo preço da cesta. Subtraia 1 e multiplique por 100.',
    'O quinto leva a R$ 145, com R$ 10 de sobra.',
    'R$ 1.000.000 − R$ 900.000 = R$ 100.000.',
    'A soma de lazer e aporte não pode exceder',
    'Multiplique 1,15 por 0,90. O resultado é 1,035.',
    'Separados custam R$ 110. Juntos custam R$ 105.',
    'conserve os R$ 20 iniciais',
  ].filter((velho) => textos.includes(velho))
  expect(voltaram).toEqual([])
})

test('O gabarito segue a regra da lição e da previsão', () => {
  // A lição do acerto fecha o raciocínio com a conta inteira e nunca traz pergunta (25/12/2026).
  for (const [g, game] of games.entries())
    for (const [r, m] of game.rounds.entries()) {
      const s = gabarito[g]?.rounds[r] as Answer
      expect(s.lesson).not.toContain('?')
      if (m.kind === 'review') {
        expect(s.lesson).toStartWith(`${m.proof?.[s.reason]} `)
      }
      if (m.forecast && s.prediction) expect(m.forecast.slice(1)).toContain(s.prediction)
    }
})

// Os laboratórios usam as calculadoras do Arquiteto com o dinheiro na escala do jogo
// (realizador-laboratorios.ts; registro jogos_laboratorios_avancado_20261222.ts).
const numeros = (t: string) => [...t.matchAll(/\d[\d.]*(?:,\d+)?/g)].map((m) => m[0]).sort()
test('Os laboratórios têm enunciado próprio e o dinheiro numa escala diferente da do Visionário', () => {
  const arquiteto = arquitetoAdvanced as { rounds: { q: string }[] }[]
  const visionario = visionarioAdvanced as {
    rounds: { q: string; kind: string; visual: { conta?: string } }[]
  }[]
  const repetidos: string[] = [],
    mesmosNumeros: string[] = [],
    escalas: string[] = []
  let laboratorios = 0
  games.forEach((game, g) => {
    const n = g + 1,
      k = escalaDoLaboratorioDoRealizador('avancado', n),
      sem = SEM_ESCALA_DO_REALIZADOR.avancado[n]
    game.rounds.forEach((m, r) => {
      if (m.kind !== 'lab') return
      laboratorios++
      const id = `#${n}.${r + 1}`
      for (const [quem, outro] of [
        ['Arquiteto', arquiteto[g]?.rounds[r]?.q ?? ''],
        ['Visionário', visionario[g]?.rounds[r]?.q ?? ''],
      ] as const) {
        if (m.q === outro) repetidos.push(`${id} ${quem}`)
        if (!sem && numeros(m.q).join() === numeros(outro).join())
          mesmosNumeros.push(`${id} ${quem}`)
      }
    })
    if (!game.rounds.some((m) => m.kind === 'lab')) return
    if (sem) {
      if (k !== 1) escalas.push(`#${n}: sem escala com escala ${k}`)
      // Onde o Visionário trocou o jogo (25/12/2026), não há mais laboratório dele para comparar.
      const mesmo = visionario[g]?.rounds.some((m) => m.kind === 'lab' && !m.visual.conta)
      if (mesmo && !SEM_ESCALA.avancado[n]) escalas.push(`#${n}: sem escala só no Realizador`)
    } else {
      if (k <= 1) escalas.push(`#${n}: sem escala e fora de SEM_ESCALA`)
      if (k === (ESCALA_DOS_LABORATORIOS.avancado[n] ?? 1))
        escalas.push(`#${n}: a escala do Visionário`)
    }
  })
  // Em 25/12/2026, o 30, o 42, o 44, o 47 e o 48 deixaram de ter laboratório (jogos próprios).
  expect(laboratorios).toBe(46)
  expect(repetidos).toEqual([])
  expect(mesmosNumeros).toEqual([])
  expect(escalas).toEqual([])
  // Só jogos com laboratório na tabela.
  for (const n of Object.keys(ESCALA_DOS_LABORATORIOS_DO_REALIZADOR.avancado))
    expect(games[Number(n) - 1]?.rounds.some((m) => m.kind === 'lab')).toBe(true)
})

test('O retorno do laboratório do avançado do Realizador fala o dinheiro na escala dele', () => {
  expect(reaisNaEscala('Faltam R$ 20 e sobram R$ 10.', 5)).toBe('Faltam R$ 100 e sobram R$ 50.')
  // Avançado #1 (notas): o retorno do Arquiteto diz "nota de R$ 20"; o do Realizador, R$ 100 (escala 5).
  const config = { mechanic: 'fin_realizador', tier: 'avancado', game: 1, round: 1 } as never
  const texto = orientarArquiteto(
    config,
    { values: [5, 0] } as never,
    { accepted: [[1, 2]] } as never,
  )
  expect(texto).toContain('R$ 100')
  expect(texto).not.toContain('R$ 20,')
  expect(texto).not.toContain('R$ 20 ')
})
