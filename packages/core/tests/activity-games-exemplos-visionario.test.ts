// O "Ver exemplo", as dicas e os casos dos jogos de finanças do Visionário (revisão de 22/12/2026, registros em
// docs/aulas-interativas/visionario/educacao-financeira/producao-flat2d/). O exemplo ensina o gesto, nunca a
// resposta: nenhum passo deixa a mesa numa combinação aceita, nem de passagem, e a última fala devolve a vez.
// As rodadas de bilhetes, fichas em linhas e relatórios têm caso próprio, sem repetir as faixas anteriores.
import { expect, test } from 'bun:test'
import arquitetoAdvanced from '../src/activity-games/arquiteto-avancado-cenas.json'
import arquitetoBasic from '../src/activity-games/arquiteto-cenas.json'
import {
  visionarioAdvancedGames,
  visionarioGames,
  visionarioIntermediateGames,
} from '../src/activity-games/arquiteto-financas'
import arquitetoMid from '../src/activity-games/arquiteto-intermediario-cenas.json'
import { orientarArquiteto } from '../src/activity-games/arquiteto-retorno'
import constructorAdvanced from '../src/activity-games/construtor-avancado-cenas.json'
import constructorBasic from '../src/activity-games/construtor-cenas.json'
import constructorMid from '../src/activity-games/construtor-intermediario-cenas.json'
import inventorAdvanced from '../src/activity-games/inventor-avancado-cenas.json'
import inventorBasic from '../src/activity-games/inventor-cenas.json'
import inventorMid from '../src/activity-games/inventor-intermediario-cenas.json'
import advancedAnswers from '../src/activity-games/visionario-avancado-gabarito.json'
import basicAnswers from '../src/activity-games/visionario-gabarito.json'
import midAnswers from '../src/activity-games/visionario-intermediario-gabarito.json'
import {
  escalaDoLaboratorio,
  reaisNaEscala,
  SEM_ESCALA,
} from '../src/activity-games/visionario-laboratorios'

type Round = (typeof visionarioGames)[number]['rounds'][number]
const tiers = [
  ['básico', visionarioGames, basicAnswers],
  ['intermediário', visionarioIntermediateGames, midAnswers],
  ['avançado', visionarioAdvancedGames, advancedAnswers],
] as const
const anteriores = [
  inventorBasic,
  inventorMid,
  inventorAdvanced,
  constructorBasic,
  constructorMid,
  constructorAdvanced,
  arquitetoBasic,
  arquitetoMid,
  arquitetoAdvanced,
].flatMap((games) =>
  (games as { rounds: { q: string; visual: { items?: string[] } }[] }[]).flatMap((g) => g.rounds),
)

// As mesmas ações do player (arquiteto.js e arquiteto-intermediario.js no modo Visionário). No intermediário e
// no avançado, o exemplo começa do treino quando ele traz outra mesa; nos bilhetes, só o primeiro bilhete aparece.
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

for (const [tier, games, answers] of tiers)
  test(`${tier} · o Ver exemplo não passa pela resposta e devolve a vez`, () => {
    const falhas: string[] = []
    for (const [g, game] of games.entries())
      for (const [r, m] of game.rounds.entries()) {
        const id = `${g + 1}.${r + 1} ${m.kind}`
        const accepted = (answers[g]?.rounds[r]?.accepted ?? []) as number[][]
        if (m.example?.length !== 3 || m.lines?.length !== 4) falhas.push(`${id}: passos e falas`)
        if (!/sua vez|decida você/.test(m.lines?.[3] ?? ''))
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
          for (const row of m.rows ?? [])
            if (m.h.includes(row[2] as string))
              falhas.push(`${id}: a dica diz a descrição de uma ficha`)
        }
        if (m.kind === 'pair') {
          if (passos.some((s) => !s.includes(-1)))
            falhas.push(`${id}: o exemplo preenche as duas linhas`)
          if (m.training?.rows)
            falhas.push(`${id}: o treino repete a rodada com as linhas trocadas`)
          const cards = (m.visual.cards ?? []) as string[][]
          for (const c of cards) {
            const par = `${c[1]} · ${c[2]}`
            if (m.lines?.some((l) => l.includes(par))) falhas.push(`${id}: o exemplo liga ${par}`)
            if (m.h.includes(c[2] as string)) falhas.push(`${id}: a dica lista as fichas`)
          }
        }
        if (m.kind === 'review') {
          // O treino é um caso separado: não é rodada nenhuma, de faixa nenhuma, nem repete as frases da mesa.
          const treino = m.training?.q?.replace(/^Exemplo de treino · /, '') ?? ''
          if (!m.training?.q?.startsWith('Exemplo de treino · '))
            falhas.push(`${id}: treino fora do modelo`)
          if (/Troquei B por C|combina com o caso/.test(m.lines?.join(' ') ?? ''))
            falhas.push(`${id}: fala antiga do relatório`)
          if (m.training?.items?.some((item) => (m.visual.items as string[]).includes(item)))
            falhas.push(`${id}: o treino repete uma frase da rodada`)
          for (const o of [
            ...anteriores,
            ...tiers.flatMap(([, gs]) => gs.flatMap((x) => x.rounds)),
          ])
            if (o.q === treino) falhas.push(`${id}: o treino é outra rodada`)
        }
        if (m.forecast && m.ask && m.forecast[0] === m.ask)
          falhas.push(`${id}: a previsão repete a pergunta da justificativa`)
      }
    expect(falhas).toEqual([])
  })

test('Bilhetes, fichas em linhas e relatórios não repetem o caso de outra faixa', () => {
  const qs = new Set(anteriores.map((r) => r.q))
  const repetidos = tiers.flatMap(([tier, games]) =>
    games.flatMap((g, i) =>
      g.rounds.flatMap((r, j) =>
        r.kind !== 'lab' && qs.has(r.q) ? [`${tier} ${i + 1}.${j + 1}: ${r.q}`] : [],
      ),
    ),
  )
  expect(repetidos).toEqual([])
})

test('As dicas, as falas e o caderno não voltam a entregar a resposta', () => {
  const textos = JSON.stringify([
    visionarioGames,
    visionarioIntermediateGames,
    visionarioAdvancedGames,
  ])
  for (const velho of [
    'Escolhi a ficha',
    'Troquei B por C',
    'A primeira escolha não combina com o caso.',
    'A primeira frase tem apoio nos dados.',
    'Bilhete 1 · ',
    'Compare as duas pistas.',
    'Procure nas fichas estes critérios.',
    'Compare os R$ 20 que faltam com a base de R$ 80.',
    'R$ 115 menos R$ 6 deixam R$ 109.',
    'Desconte R$ 242 por três meses',
    'Depois do compromisso restam 510.',
    'Somando R$ 13 a R$ 40, A chega a R$ 53.',
    'Três forneceriam 2.025 g.',
    'Um ponto percentual de R$ 200 corresponde a R$ 2.',
    'Dividir esse real pelo novo preço dá cerca de 0,91%.',
    'Eleve 1,005 à potência 12',
    'O quinto leva a R$ 145, com R$ 10 de sobra.',
    'R$ 1.000.000 − R$ 900.000 = R$ 100.000.',
    'Depois de três rodadas há R$ 95. Com R$ 10, o total fica em R$ 105.',
  ])
    expect(textos).not.toContain(velho)
})

test('Os gabaritos seguem a regra da lição e da previsão', () => {
  // A lição do acerto fecha o raciocínio com a conta inteira (24/12/2026). Onde a rodada ainda não foi
  // reescrita, ela repete a dica; nas outras, nunca termina em pergunta.
  for (const [tier, games, answers] of tiers)
    for (const [g, game] of games.entries())
      for (const [r, m] of game.rounds.entries()) {
        const s = answers[g]?.rounds[r] as { reason: number; lesson: string; prediction?: string }
        if (m.kind === 'pair' && s.lesson !== m.cue) expect(s.lesson).not.toContain('?')
        if (m.kind === 'review') {
          const dica = tier === 'intermediário' ? m.cue : m.h
          expect(s.lesson).toStartWith(`${m.proof?.[s.reason]} `)
          if (s.lesson !== `${m.proof?.[s.reason]} ${dica}`) expect(s.lesson).not.toContain('?')
        }
        if (m.forecast && s.prediction) expect(m.forecast.slice(1)).toContain(s.prediction)
      }
})

// Os laboratórios usam as calculadoras do Arquiteto com o dinheiro na escala do jogo
// (visionario-laboratorios.ts; registro jogos_laboratorios_20261222.ts). O enunciado é sempre próprio e os
// números só repetem os do Arquiteto nos jogos de SEM_ESCALA (limites do FGC, percentuais, meses e peças).
const numeros = (t: string) => [...t.matchAll(/\d[\d.]*(?:,\d+)?/g)].map((m) => m[0]).sort()
test('Os laboratórios têm enunciado próprio e o dinheiro na escala do Visionário', () => {
  const repetidos: string[] = [],
    mesmosNumeros: string[] = []
  let laboratorios = 0
  for (const [tier, games, , arquiteto, nivel] of [
    [...tiers[0], arquitetoBasic, 'basico'],
    [...tiers[1], arquitetoMid, 'intermediario'],
    [...tiers[2], arquitetoAdvanced, 'avancado'],
  ] as const)
    games.forEach((game, g) => {
      game.rounds.forEach((m, r) => {
        if (m.kind !== 'lab') return
        laboratorios++
        const deles = (arquiteto as { rounds: { q: string }[] }[])[g]!.rounds[r]!.q
        const id = `${tier} #${g + 1}.${r + 1}`
        if (m.q === deles) repetidos.push(id)
        if (!SEM_ESCALA[nivel][g + 1] && numeros(m.q).join() === numeros(deles).join())
          mesmosNumeros.push(id)
        if (SEM_ESCALA[nivel][g + 1]) expect(escalaDoLaboratorio(nivel, g + 1)).toBe(1)
        else expect(escalaDoLaboratorio(nivel, g + 1), id).toBeGreaterThan(1)
      })
    })
  expect(laboratorios).toBe(148)
  expect(repetidos).toEqual([])
  expect(mesmosNumeros).toEqual([])
})

test('O retorno do laboratório do Visionário fala o dinheiro na escala dele', () => {
  expect(reaisNaEscala('Faltam R$ 1.234,50 e sobram R$ 0,50 de R$ 250 mil.', 2)).toBe(
    'Faltam R$ 2.469 e sobram R$ 1 de R$ 500 mil.',
  )
  // Avançado #1 (notas): o retorno do Arquiteto diz "nota de R$ 20"; o do Visionário, R$ 200.
  const config = { mechanic: 'fin_visionario', tier: 'avancado', game: 1, round: 1 } as never
  const texto = orientarArquiteto(
    config,
    { values: [5, 0] } as never,
    {
      accepted: [[1, 2]],
    } as never,
  )
  expect(texto).toContain('R$ 200')
  expect(texto).not.toContain('R$ 20,')
})

// Achado na auditoria do básico do Realizador (22/12/2026): nestes laboratórios do básico, a previsão ou a
// lâmpada da justificativa dizia, antes da montagem, o valor que a montagem ou a justificativa pede.
test('Os laboratórios 18.2, 26.2, 40.2, 45.2, 46.2 e 47.1 não dizem o valor da montagem antes da hora', () => {
  const antes = (g: number, r: number) => {
    const rodada = visionarioGames[g - 1]?.rounds[r - 1] as Round & { cue?: string }
    return [rodada.q, rodada.goal, rodada.h, rodada.cue ?? '', ...(rodada.forecast ?? [])].join(
      ' | ',
    )
  }
  const proibidos: [number, number, RegExp][] = [
    [18, 2, /8,8%|110%|1,10|Subtraia/],
    [26, 2, /R\$ 2\.205/],
    [40, 2, /R\$ 50(?![\d.])|R\$ 10 a menos|R\$ 150(?![\d.])/],
    [45, 2, /R\$ 1\.080|8%[^.]*renda/],
    [46, 2, /última carência|4 meses/],
    [47, 1, /R\$ 80(?![\d.])|R\$ 60 por 0,75|dois pacotes custam/],
  ]
  for (const [g, r, padrao] of proibidos) expect(`${g}.${r} ${antes(g, r)}`).not.toMatch(padrao)
  // A previsão guardada no gabarito continua entre as opções que a tela mostra.
  for (const [g, r] of proibidos) {
    const forecast = visionarioGames[g - 1]?.rounds[r - 1]?.forecast
    const prediction = (basicAnswers[g - 1]?.rounds[r - 1] as { prediction?: string }).prediction
    if (forecast) expect(forecast.slice(1)).toContain(prediction as string)
  }
})
