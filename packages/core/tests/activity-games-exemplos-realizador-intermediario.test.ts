// O "Ver exemplo", as dicas, os casos e o dinheiro dos laboratórios do INTERMEDIÁRIO dos jogos de finanças do
// Realizador (revisão de 22/12/2026, registros em
// docs/aulas-interativas/realizador/educacao-financeira/producao-flat2d/). O exemplo ensina o gesto, nunca a
// resposta: nenhum passo deixa a mesa numa combinação aceita, nem de passagem, e a última fala devolve a
// vez. As rodadas de bilhetes, fichas em linhas e relatórios têm caso próprio de adulto, sem repetir as
// outras faixas; os laboratórios têm enunciado próprio e o dinheiro numa escala própria por jogo.
import { expect, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { CASOS_I1 } from '../../../docs/aulas-interativas/realizador/educacao-financeira/producao-flat2d/jogos_casos_intermediario'
import { CASOS_I2 } from '../../../docs/aulas-interativas/realizador/educacao-financeira/producao-flat2d/jogos_casos_intermediario_2'
import { CASOS_I3 } from '../../../docs/aulas-interativas/realizador/educacao-financeira/producao-flat2d/jogos_casos_intermediario_3'
import { CASOS_I4 } from '../../../docs/aulas-interativas/realizador/educacao-financeira/producao-flat2d/jogos_casos_intermediario_4'
import { realizadorIntermediateGames } from '../src/activity-games/arquiteto-financas'
import arquitetoMid from '../src/activity-games/arquiteto-intermediario-cenas.json'
import answers from '../src/activity-games/realizador-intermediario-gabarito.json'
import {
  ESCALA_DOS_LABORATORIOS_DO_REALIZADOR,
  escalaDoLaboratorioDoRealizador,
  SEM_ESCALA_DO_REALIZADOR,
} from '../src/activity-games/realizador-laboratorios'
import visionarioMid from '../src/activity-games/visionario-intermediario-cenas.json'
import { escalaDoLaboratorio } from '../src/activity-games/visionario-laboratorios'

type Round = (typeof realizadorIntermediateGames)[number]['rounds'][number]
type Answer = { accepted: number[][]; reason: number; lesson: string; prediction?: string }
const games = realizadorIntermediateGames
const gabarito = answers as unknown as { rounds: Answer[] }[]
const dir = resolve(import.meta.dirname, '../src/activity-games')
// Todas as rodadas de todas as outras faixas de finanças (e dos outros níveis do Realizador).
const outras = readdirSync(dir)
  .filter((f) => f.endsWith('-cenas.json') && f !== 'realizador-intermediario-cenas.json')
  .flatMap((f) => {
    const doc = JSON.parse(readFileSync(resolve(dir, f), 'utf8'))
    return Array.isArray(doc)
      ? (doc as { rounds?: { q?: string; visual?: { items?: string[] } }[] }[]).flatMap(
          (g) => g.rounds ?? [],
        )
      : []
  })
const casos = [...CASOS_I1, ...CASOS_I2, ...CASOS_I3, ...CASOS_I4]

// As mesmas ações do player (arquiteto-intermediario.js no modo Realizador): o exemplo começa do treino quando
// ele traz outra mesa; nos bilhetes, só o primeiro bilhete aparece.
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

test('O Ver exemplo das 144 rodadas não passa pela resposta e devolve a vez', () => {
  const falhas: string[] = []
  let rodadas = 0
  for (const [g, game] of games.entries())
    for (const [r, m] of game.rounds.entries()) {
      rodadas++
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
        const treino = m.training?.q?.replace(/^Exemplo de treino · /, '') ?? ''
        if (!m.training?.q?.startsWith('Exemplo de treino · '))
          falhas.push(`${id}: treino fora do modelo`)
        if (/Troquei B por C|combina com o caso/.test(m.lines?.join(' ') ?? ''))
          falhas.push(`${id}: fala antiga do relatório`)
        if (m.training?.items?.some((item) => (m.visual.items as string[]).includes(item)))
          falhas.push(`${id}: o treino repete uma frase da rodada`)
        if ([...outras, ...games.flatMap((x) => x.rounds)].some((o) => o.q === treino))
          falhas.push(`${id}: o treino é outra rodada`)
      }
    }
  expect(rodadas).toBe(144)
  expect(falhas).toEqual([])
})

test('Bilhetes, fichas em linhas e relatórios têm caso próprio, sem repetir outra faixa', () => {
  const qs = new Set(outras.map((r) => r.q))
  const frases = new Set(outras.flatMap((r) => r.visual?.items ?? []))
  const repetidos: string[] = []
  let texto = 0
  for (const [g, game] of games.entries())
    for (const [r, m] of game.rounds.entries()) {
      if (m.kind === 'lab') continue
      texto++
      if (qs.has(m.q)) repetidos.push(`${g + 1}.${r + 1}: ${m.q}`)
      for (const item of (m.visual.items ?? []) as string[])
        if (frases.has(item)) repetidos.push(`${g + 1}.${r + 1}: ${item}`)
    }
  expect(texto).toBe(96)
  expect(repetidos).toEqual([])
  // Os casos de antes (o Visionário de antes da revisão) não voltam.
  expect(casos).toHaveLength(96)
  for (const c of casos) expect(games[c.g - 1]?.rounds[c.r - 1]?.q, `${c.g}.${c.r}`).toBe(c.q)
})

test('As dicas, as falas e o caderno não voltam a entregar a resposta', () => {
  const textos = JSON.stringify(games)
  for (const velho of [
    'Escolhi a ficha',
    'Troquei B por C',
    'A primeira escolha não combina com o caso.',
    'A primeira frase tem apoio nos dados.',
    'Bilhete 1 · ',
    'Compare as duas pistas.',
    'Somando R$ 13 a R$ 40',
    'O último aporte pode cobrir apenas a distância',
    'Divida 109 por 106',
    'Para voltar um período, divida por 1,10.',
    'Para recuar só uma data',
    'Seis depósitos de R$ 166,66',
    'Cada R$ 100 a mais no início',
    'Se a base ficar fixa, cada um dos seis meses acrescenta',
    'Divida o fator do saldo pelo fator dos preços.',
    'Três forneceriam 2.025 g.',
    'Apenas 10 g além da capacidade',
    'O ganho necessário é de R$ 300 sobre R$ 1.200.',
    'acima de 8,5% vale o adicional de 0,5% ao mês',
    'Multiplique a nova referência por 1,10.',
  ])
    expect(textos).not.toContain(velho)
  // A lâmpada da montagem do jogo 45 dava a conta inteira (o caderno define o fator real de propósito).
  for (const m of games[44]?.rounds.slice(0, 2) ?? [])
    expect(m.h).not.toContain('Subtraia 1 e converta para porcentagem')
})

test('Os gabaritos seguem a regra da lição e da previsão', () => {
  for (const [g, game] of games.entries())
    for (const [r, m] of game.rounds.entries()) {
      const s = gabarito[g]?.rounds[r] as Answer
      if (m.kind === 'pair') expect(s.lesson).toBe(m.cue as string)
      if (m.kind === 'review') expect(s.lesson).toBe(`${m.proof?.[s.reason]} ${m.cue}`)
      if (m.forecast && s.prediction) expect(m.forecast.slice(1)).toContain(s.prediction)
    }
})

// Os laboratórios usam as calculadoras do Arquiteto com o dinheiro na escala do jogo
// (realizador-laboratorios.ts; registro jogos_laboratorios_intermediario_20261222.ts). O enunciado é sempre
// próprio e os números só repetem os do Arquiteto nos jogos de SEM_ESCALA (FGC, percentuais, meses e peças).
const numeros = (t: string) => [...t.matchAll(/\d[\d.]*(?:,\d+)?/g)].map((m) => m[0]).sort()
test('Os laboratórios têm enunciado próprio e o dinheiro numa escala própria', () => {
  const repetidos: string[] = [],
    mesmosNumeros: string[] = []
  let laboratorios = 0
  const sem = SEM_ESCALA_DO_REALIZADOR.intermediario
  games.forEach((game, g) => {
    game.rounds.forEach((m, r) => {
      if (m.kind !== 'lab') return
      laboratorios++
      const id = `#${g + 1}.${r + 1}`
      const deles = [
        (arquitetoMid as { rounds: { q: string }[] }[])[g]!.rounds[r]!.q,
        (visionarioMid as { rounds: { q: string }[] }[])[g]!.rounds[r]!.q,
      ]
      if (deles.includes(m.q)) repetidos.push(id)
      if (!sem[g + 1] && deles.some((q) => numeros(q).join() === numeros(m.q).join()))
        mesmosNumeros.push(id)
      const k = escalaDoLaboratorioDoRealizador('intermediario', g + 1)
      if (sem[g + 1]) expect(k, id).toBe(1)
      else {
        expect(k, id).toBeGreaterThan(1)
        // Fora o jogo 4 (que já partia de outra base), a escala nunca é a do Visionário no mesmo jogo.
        if (g + 1 !== 4) expect(k, id).not.toBe(escalaDoLaboratorio('intermediario', g + 1))
      }
    })
  })
  expect(laboratorios).toBe(48)
  expect(repetidos).toEqual([])
  expect(mesmosNumeros).toEqual([])
  // Só jogos de laboratório na tabela, e nenhum jogo nas duas listas.
  const labs = games.flatMap((game, g) =>
    game.rounds.some((m) => m.kind === 'lab') ? [g + 1] : [],
  )
  for (const n of Object.keys(ESCALA_DOS_LABORATORIOS_DO_REALIZADOR.intermediario).map(Number)) {
    expect(labs).toContain(n)
    expect(sem[n]).toBeUndefined()
  }
  expect(
    labs.filter((n) => !sem[n] && escalaDoLaboratorioDoRealizador('intermediario', n) === 1),
  ).toEqual([])
})
