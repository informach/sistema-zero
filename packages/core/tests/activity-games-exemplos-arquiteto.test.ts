// O "Ver exemplo" e as dicas dos jogos de finanças do Arquiteto (revisão de 22/12/2026, registros em
// docs/aulas-interativas/arquiteto/educacao-financeira/producao-flat2d/). O exemplo ensina o gesto, nunca a
// resposta: nenhum passo deixa a mesa numa combinação aceita, nem de passagem, e a última fala devolve a vez.
import { expect, test } from 'bun:test'
import advancedAnswers from '../src/activity-games/arquiteto-avancado-gabarito.json'
import {
  arquitetoAdvancedGames,
  arquitetoGames,
  arquitetoIntermediateGames,
} from '../src/activity-games/arquiteto-financas'
import basicAnswers from '../src/activity-games/arquiteto-gabarito.json'
import midAnswers from '../src/activity-games/arquiteto-intermediario-gabarito.json'
import constructorAdvanced from '../src/activity-games/construtor-avancado-cenas.json'
import constructorBasic from '../src/activity-games/construtor-cenas.json'
import constructorMid from '../src/activity-games/construtor-intermediario-cenas.json'
import inventorAdvanced from '../src/activity-games/inventor-avancado-cenas.json'
import inventorBasic from '../src/activity-games/inventor-cenas.json'
import inventorMid from '../src/activity-games/inventor-intermediario-cenas.json'

type Round = (typeof arquitetoGames)[number]['rounds'][number]
const tiers = [
  ['básico', arquitetoGames, basicAnswers],
  ['intermediário', arquitetoIntermediateGames, midAnswers],
  ['avançado', arquitetoAdvancedGames, advancedAnswers],
] as const

// As mesmas ações do player (arquiteto.js e arquiteto-intermediario.js). No intermediário e no avançado, o
// exemplo começa do treino quando ele traz outra mesa; nos bilhetes, só o primeiro bilhete aparece.
function states(m: Round, basic: boolean) {
  let s =
    m.kind === 'link'
      ? [-1]
      : !basic && m.training?.init && m.kind !== 'review'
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

// Indexe uma vez as rodadas dos três níveis. A serialização preserva vírgulas dentro das frases.
const perguntas = new Set<string>()
const frases = new Set<string>()
for (const [, games] of tiers)
  for (const game of games)
    for (const { q, visual } of game.rounds) {
      perguntas.add(q)
      if (Array.isArray(visual.items)) frases.add(JSON.stringify(visual.items))
    }

for (const [tier, games, answers] of tiers)
  test(`${tier} · o Ver exemplo não passa pela resposta e devolve a vez`, () => {
    const falhas: string[] = []
    for (const [g, game] of games.entries())
      for (const [r, m] of game.rounds.entries()) {
        const id = `${g + 1}.${r + 1} ${m.kind}`
        const accepted = (answers[g]?.rounds[r]?.accepted ?? []) as number[][]
        if (m.example?.length !== 3 || m.lines?.length !== 4) falhas.push(`${id}: passos e falas`)
        if (!/sua vez|decida você|Minha vez|Agora é a sua/.test(m.lines?.[3] ?? ''))
          falhas.push(`${id}: a última fala não devolve a vez`)
        const passos = states(m, tier === 'básico')
        if (m.kind !== 'review')
          for (const s of passos)
            if (accepted.some((a) => a.join() === s.join()))
              falhas.push(`${id}: o exemplo passa por ${s.join(',')}`)
        if (m.kind === 'link') {
          const ficha = passos[1]?.[0]
          if (ficha === undefined || ficha < 0 || ficha === accepted[0]?.[0])
            falhas.push(`${id}: o exemplo encaixa a ficha certa do primeiro bilhete`)
          const certa = m.rows?.[accepted[0]?.[0] ?? 0]
          if (certa && m.h.includes(certa[2] as string))
            falhas.push(`${id}: a dica diz a ficha certa`)
        }
        if (m.kind === 'pair') {
          if (passos.some((s) => !s.includes(-1)))
            falhas.push(`${id}: o exemplo preenche as duas linhas`)
          const cards = (m.visual.cards ?? []) as string[][]
          for (const c of cards) {
            const par = `${c[1]} · ${c[2]}`
            if (m.lines?.some((l) => l.includes(par))) falhas.push(`${id}: o exemplo liga ${par}`)
            if (m.h.includes(c[2] as string)) falhas.push(`${id}: a dica lista as fichas`)
          }
        }
        if (m.kind === 'review' && tier !== 'avançado') {
          const treino = m.training?.q?.replace(/^Exemplo de treino · /, '') ?? ''
          if (/combina|conflito/.test(m.lines?.join(' ') ?? ''))
            falhas.push(`${id}: o exemplo julga as frases do treino`)
          if (perguntas.has(treino)) falhas.push(`${id}: o treino é outra rodada`)
          if (m.training?.items && frases.has(JSON.stringify(m.training.items)))
            falhas.push(`${id}: as frases do treino são de outra rodada`)
        }
      }
    expect(falhas).toEqual([])
  })

test('Básico · nenhuma rodada repete o caso de outra faixa', () => {
  const outros = new Set(
    [
      inventorBasic,
      inventorMid,
      inventorAdvanced,
      constructorBasic,
      constructorMid,
      constructorAdvanced,
    ]
      .flat()
      .flatMap((g) => (g.rounds as { q: string }[]).map((r) => r.q)),
  )
  const repetidos = arquitetoGames.flatMap((g, i) =>
    g.rounds.flatMap((r, j) => (outros.has(r.q) ? [`${i + 1}.${j + 1}: ${r.q}`] : [])),
  )
  expect(repetidos).toEqual([])
})

test('As dicas e as previsões não voltam a entregar a resposta', () => {
  const textos = JSON.stringify([
    arquitetoGames,
    arquitetoIntermediateGames,
    arquitetoAdvancedGames,
  ])
  for (const velho of [
    'Um ponto percentual de R$ 200 corresponde a R$ 2.',
    'Dividir esse real pelo novo preço dá cerca de 0,91%.',
    'O ganho de R$ 9 cai para R$ 4.',
    'Somando R$ 13 a R$ 40, A chega a R$ 53.',
    'Para recuar só uma data, divida R$ 242 por 1,10.',
    'Uma cobrança leva A a R$ 54.',
    'Três forneceriam 2.025 g.',
    'R$ 79 menos R$ 40 deixam R$ 39 disponíveis.',
    'O quinto leva a R$ 145, com R$ 10 de sobra.',
    'O ganho real é 5,66%.',
    'R$ 300 mil menos o limite de R$ 250 mil.',
    'R$ 1.000.000 − R$ 900.000 = R$ 100.000.',
    'Escolhi a ficha',
    'A primeira escolha não combina com o caso.',
    'A primeira evidência combina com o caso.',
  ])
    expect(textos).not.toContain(velho)
  // A previsão é sobre a montagem: ela não repete a pergunta da justificativa da mesma rodada.
  for (const games of [arquitetoGames, arquitetoIntermediateGames, arquitetoAdvancedGames])
    for (const game of games)
      for (const r of game.rounds) if (r.forecast && r.ask) expect(r.forecast[0]).not.toBe(r.ask)
})
