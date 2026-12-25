// O BÁSICO dos jogos de finanças do Realizador depois da revisão de 22/12/2026 (registros em
// docs/aulas-interativas/realizador/educacao-financeira/producao-flat2d/, *_basico_20261222.ts). O básico era
// uma cópia do básico do Visionário de antes da revisão: as rodadas de bilhetes, fichas em linhas e relatórios
// ganharam casos próprios de adulto, os textos que davam a resposta saíram, o Ver exemplo ensina o gesto sem
// passar pela resposta e os laboratórios têm enunciado próprio e o dinheiro numa escala própria
// (realizador-laboratorios.ts), diferente da do Visionário no mesmo jogo.
import { expect, test } from 'bun:test'
import arquitetoAdvanced from '../src/activity-games/arquiteto-avancado-cenas.json'
import arquitetoBasic from '../src/activity-games/arquiteto-cenas.json'
import { realizadorGames } from '../src/activity-games/arquiteto-financas'
import arquitetoMid from '../src/activity-games/arquiteto-intermediario-cenas.json'
import { orientarArquiteto } from '../src/activity-games/arquiteto-retorno'
import constructorAdvanced from '../src/activity-games/construtor-avancado-cenas.json'
import constructorBasic from '../src/activity-games/construtor-cenas.json'
import constructorMid from '../src/activity-games/construtor-intermediario-cenas.json'
import inventorAdvanced from '../src/activity-games/inventor-avancado-cenas.json'
import inventorBasic from '../src/activity-games/inventor-cenas.json'
import inventorMid from '../src/activity-games/inventor-intermediario-cenas.json'
import realizadorAdvanced from '../src/activity-games/realizador-avancado-cenas.json'
import answers from '../src/activity-games/realizador-gabarito.json'
import realizadorMid from '../src/activity-games/realizador-intermediario-cenas.json'
import {
  escalaDoLaboratorioDoRealizador,
  SEM_ESCALA_DO_REALIZADOR,
} from '../src/activity-games/realizador-laboratorios'
import visionarioAdvanced from '../src/activity-games/visionario-avancado-cenas.json'
import visionarioBasic from '../src/activity-games/visionario-cenas.json'
import visionarioMid from '../src/activity-games/visionario-intermediario-cenas.json'
import {
  escalaDoLaboratorio,
  SEM_ESCALA as SEM_ESCALA_DO_VISIONARIO,
} from '../src/activity-games/visionario-laboratorios'

type Round = (typeof realizadorGames)[number]['rounds'][number]
type Other = { q: string; training?: { q?: string } }
const outras = [
  inventorBasic,
  inventorMid,
  inventorAdvanced,
  constructorBasic,
  constructorMid,
  constructorAdvanced,
  arquitetoBasic,
  arquitetoMid,
  arquitetoAdvanced,
  visionarioBasic,
  visionarioMid,
  visionarioAdvanced,
  realizadorMid,
  realizadorAdvanced,
].flatMap((games) => (games as { rounds: Other[] }[]).flatMap((g) => g.rounds))
const gabarito = answers as {
  rounds: { accepted: number[][]; reason: number; lesson: string; prediction?: string }[]
}[]

// As mesmas ações do player (arquiteto.js no modo Realizador): nos bilhetes, só o primeiro bilhete aparece.
function states(m: Round) {
  let s = m.kind === 'link' ? [-1] : [...m.init]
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

test('básico do Realizador · o Ver exemplo não passa pela resposta e devolve a vez', () => {
  const falhas: string[] = []
  let rodadas = 0
  for (const [g, game] of realizadorGames.entries())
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
        // O player do Realizador desenha o exemplo pelo treino: ele é a própria mesa, com as linhas na ordem.
        if (JSON.stringify(m.training?.rows) !== JSON.stringify(m.visual.rows))
          falhas.push(`${id}: o treino não é a mesa da rodada`)
        if (
          JSON.stringify(m.training && 'cards' in m.training ? m.training.cards : undefined) !==
          JSON.stringify(m.visual.cards)
        )
          falhas.push(`${id}: as fichas do treino não são as da rodada`)
        for (const c of (m.visual.cards ?? []) as string[][]) {
          if (m.lines?.some((l) => l.includes(`${c[1]} · ${c[2]}`)))
            falhas.push(`${id}: o exemplo liga ${c[1]}`)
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
        for (const o of [...outras, ...realizadorGames.flatMap((x) => x.rounds)])
          if (o.q === treino) falhas.push(`${id}: o treino é outra rodada`)
      }
      if (m.forecast && m.ask && m.forecast[0] === m.ask)
        falhas.push(`${id}: a previsão repete a pergunta da justificativa`)
    }
  expect(falhas).toEqual([])
  expect(rodadas).toBe(144)
})

test('básico do Realizador · bilhetes, fichas e relatórios não repetem o caso de outra faixa', () => {
  const qs = new Set(outras.map((r) => r.q))
  const repetidos: string[] = []
  let proprios = 0
  for (const [g, game] of realizadorGames.entries())
    for (const [r, m] of game.rounds.entries()) {
      if (m.kind === 'lab') continue
      proprios++
      if (qs.has(m.q)) repetidos.push(`${g + 1}.${r + 1}: ${m.q}`)
    }
  expect(repetidos).toEqual([])
  expect(proprios).toBe(100)
})

test('básico do Realizador · as dicas, as falas e o caderno não voltam a entregar a resposta', () => {
  const textos = JSON.stringify(realizadorGames)
  for (const velho of [
    'Escolhi a ficha',
    'Troquei B por C',
    'Corrigi a primeira para',
    'A primeira frase tem apoio nos dados.',
    'Treino. Lia enviou R$ 8 por Pix.',
    'Bilhete 1 · ',
    'Compare as duas pistas.',
    'Divida os R$ 120 pelo preço de cada peça.',
    'Com 13 canetas, duas caixas A já não bastam.',
    'A parte ficou fixa. Dividir a base por dois dobra a proporção.',
    'A taxa de 3% rende R$ 9 por mês sobre R$ 300.',
    'Dividir esse real pelo novo preço dá cerca de 0,91%.',
    'Subtraia 8% de 8,8%.',
    'R$ 115 menos R$ 6 deixam R$ 109.',
    'A diferença de R$ 1 se repete cinco vezes.',
    'O custo sobe de R$ 100 para R$ 108.',
    'Divida R$ 12 por 0,75 kg.',
    'Seis prestações de R$ 70 superam o preço de R$ 360 em quanto?',
    'Em dois meses a 5% compostos, quanto valerão R$ 200?',
    'Cinco cotas pagaram R$ 5 cada.',
    'qual a última carência possível?',
    'qual taxa corresponde a 110% da referência no modelo proporcional?',
    'Os dois saldos começam em mil reais.',
  ])
    expect(textos).not.toContain(velho)
})

test('básico do Realizador · os gabaritos seguem a regra da lição, da previsão e do caderno', () => {
  // A lição do acerto fecha o raciocínio com a conta inteira (24/12/2026). Onde a rodada ainda não foi
  // reescrita, ela repete a dica; nas outras, nunca termina em pergunta.
  for (const [g, game] of realizadorGames.entries())
    for (const [r, m] of game.rounds.entries()) {
      const s = gabarito[g]?.rounds[r]
      if (!s) throw Error('sem gabarito')
      if (m.kind === 'pair' && s.lesson !== m.cue) expect(s.lesson).not.toContain('?')
      if (m.kind === 'review') {
        expect(s.lesson).toStartWith(`${m.proof?.[s.reason]} `)
        if (s.lesson !== `${m.proof?.[s.reason]} ${m.h}`) expect(s.lesson).not.toContain('?')
        // A lâmpada da justificativa do relatório é o caderno words[3].
        expect(game.words[3]).toBe(m.h)
      }
      if (m.forecast && s.prediction) expect(m.forecast.slice(1)).toContain(s.prediction)
    }
})

// Os laboratórios usam as calculadoras do Arquiteto com o dinheiro na escala do jogo. O enunciado é próprio e
// os números só repetem os do Arquiteto nos jogos de SEM_ESCALA_BASICO; nunca repetem os do Visionário.
const numeros = (t: string) => [...t.matchAll(/\d[\d.]*(?:,\d+)?/g)].map((m) => m[0]).sort()
test('básico do Realizador · os laboratórios têm enunciado próprio e o dinheiro numa escala própria', () => {
  const falhas: string[] = []
  let laboratorios = 0
  for (const [g, game] of realizadorGames.entries())
    for (const [r, m] of game.rounds.entries()) {
      if (m.kind !== 'lab') continue
      laboratorios++
      const id = `#${g + 1}.${r + 1}`
      const arquiteto = (arquitetoBasic as { rounds: { q: string }[] }[])[g]?.rounds[r]?.q ?? ''
      const visionario = (visionarioBasic as { rounds: { q: string }[] }[])[g]?.rounds[r]?.q ?? ''
      const k = escalaDoLaboratorioDoRealizador('basico', g + 1)
      const sem = SEM_ESCALA_DO_REALIZADOR.basico[g + 1]
      if (m.q === arquiteto || m.q === visionario) falhas.push(`${id}: enunciado repetido`)
      if (!sem && numeros(m.q).join() === numeros(arquiteto).join())
        falhas.push(`${id}: números do Arquiteto`)
      if (numeros(m.q).length && numeros(m.q).join() === numeros(visionario).join() && !sem)
        falhas.push(`${id}: números do Visionário`)
      if (sem) {
        if (k !== 1) falhas.push(`${id}: escala num jogo sem escala`)
      } else {
        if (k <= 1) falhas.push(`${id}: sem escala e sem motivo`)
        if (k === escalaDoLaboratorio('basico', g + 1)) falhas.push(`${id}: a escala do Visionário`)
      }
      if (!/sua vez/.test(m.lines?.[3] ?? '')) falhas.push(`${id}: a última fala não devolve a vez`)
    }
  expect(falhas).toEqual([])
  expect(laboratorios).toBe(44)
  // Os mesmos jogos sem escala do Visionário: o número é a regra (FGC) ou não é dinheiro (meses).
  expect(Object.keys(SEM_ESCALA_DO_REALIZADOR.basico)).toEqual(
    Object.keys(SEM_ESCALA_DO_VISIONARIO.basico),
  )
})

test('O retorno do laboratório do básico do Realizador fala o dinheiro na escala dele', () => {
  // Jogo 4 (escala 10): o Arquiteto diz "A verba de material deve ser R$ 60."; o Realizador, R$ 600.
  const retorno = (mechanic: string) =>
    orientarArquiteto(
      { mechanic, game: 4, round: 1 } as never,
      { values: [0, 0] } as never,
      { accepted: [[2, 3]] } as never,
    )
  expect(retorno('fin_arquiteto')).toBe('A verba de material deve ser R$ 60.')
  expect(retorno('fin_realizador')).toBe('A verba de material deve ser R$ 600.')
})
