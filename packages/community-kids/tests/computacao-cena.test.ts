import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { runInNewContext } from 'node:vm'
import type { ActivityPlayerView } from '@sistemazero/core/activity-attempts'
import { evaluateActivityInteraction } from '@sistemazero/core/activity-interactions/evaluate'
import { diagnoseActivityDraft, toLearnerActivityContent } from '@sistemazero/core/activity-library'
import {
  materializeActivityManifestContent,
  parseActivityManifestJson,
} from '@sistemazero/core/activity-manifests'
import { createActivityPlayerApi } from '@sistemazero/member-shell/components/activity-library/activity-player-api'
import roteiro from '../public/computacao-construtor/avancado/roteiro.json'
import { cena, mapaDeComputacao, ordemDosJogos } from '../src/components/kids/computacao/catalogo'
import { conectar, resposta } from '../src/components/kids/computacao/tentativas'
import { PLAYER_IDS as ids, playerView } from './fixtures/activity-player-view'
import { abrirRodada, abrirTela, trechoDaResposta } from './support/computacao-tela'

const dir = resolve(
  import.meta.dirname,
  '../../../docs/aulas-interativas/construtor/bibliotecas/computacao',
)
const library = parseActivityManifestJson(readFileSync(resolve(dir, 'avancado.json'), 'utf8'))
if (library.kind !== 'library') throw Error()
const games = library.activities.map((a) => {
  const draft = materializeActivityManifestContent(a.content, () => crypto.randomUUID())
  const { issues, content } = diagnoseActivityDraft(draft, library.library)
  if (!content || issues.length) throw Error(JSON.stringify(issues))
  return content
})
const items = games.map((g) => ({
  title: g.title,
  activityId: crypto.randomUUID(),
  revisionId: ids.revision,
  variants: g.variants.map((v) => ({ id: v.id, title: v.title })).reverse(),
  number: 1,
  levels: null,
  ageBand: 'construtor' as const,
  learningArea: 'computacao',
  publishedAt: new Date().toISOString(),
}))
test('a Feira em Cena exige todas as missões, a área, a faixa e as variantes do avançado', () => {
  expect(mapaDeComputacao(items)).toBe('construtor-avancado')
  expect(ordemDosJogos([...items].reverse())).toEqual(items)
  expect(ordemDosJogos(items.slice(1))).toBeNull()
  expect(ordemDosJogos(items.map((a) => ({ ...a, ageBand: 'faisca' })))).toBeNull()
  expect(ordemDosJogos(items.map((a) => ({ ...a, variants: [] })))).toBeNull()
  expect(ordemDosJogos(items.map((a) => ({ ...a, learningArea: 'matematica' })))).toBeNull()
})
test('as rodadas e suas evidências correspondem ao roteiro e às habilidades do nível', () => {
  const map = JSON.parse(readFileSync(resolve(dir, 'mapa-avancado.json'), 'utf8'))
  expect(map.biblioteca).toBe('computacao-construtor-avancado')
  expect(map.paradas).toHaveLength(13)
  expect(games.map((g) => g.title)).toEqual([...cena])
  for (const [i, g] of games.entries()) {
    const game = roteiro.games[i]!
    expect(game.title).toBe(g.title)
    expect(g.record?.pedagogicalClassifications?.[0]?.difficulty.from).toBe('advanced')
    expect(g.record?.ageBand).toBe('construtor')
    expect(g.curricularReferences.map((ref) => ref.code)).toEqual(game.bncc.split(' · '))
    expect(map.paradas[i].bncc).toEqual(game.bncc.split(' · '))
    expect(map.paradas[i].evidencias).toEqual(roteiro.evidence[i])
    expect(g.criteria.map((c) => c.statement)).toEqual(roteiro.evidence[i]!)
    for (const v of g.variants) {
      expect(v.steps).toHaveLength(3)
      expect(v.steps.map((step) => step.title)).toEqual(map.paradas[i].rodadas)
      expect(v.steps.map((step) => step.title)).toEqual(game.rounds.map((r) => r[0]!))
    }
  }
  expect([...new Set(roteiro.games.flatMap((g) => g.bncc.split(' · ')))].sort()).toEqual([
    'EF04CO03',
    'EF04CO06',
    'EF05CO011',
    'EF05CO08',
    'EF05CO10',
    'EF15CO01',
    'EF15CO02',
    'EF15CO04',
    'EF15CO05',
    'EF15CO08',
    'EF15CO09',
  ])
})
const js = readFileSync(
  resolve(import.meta.dirname, '../public/computacao-construtor/avancado/jogos.js'),
  'utf8',
)
const encode = runInNewContext(trechoDaResposta(js) + ';answer') as (
  i: number,
  j: number,
  state: object,
) => string | string[]
function verify(i: number, j: number, state: object, variant = 0) {
  const g = games[i]!,
    v = g.variants[variant]!
  const home = toLearnerActivityContent(g, v.id)!
  const ws = v.steps[j]!.workspace
  if (ws.kind !== 'interactive') throw Error()
  return evaluateActivityInteraction(
    ws.interaction,
    resposta(home.steps[j]!, encode(i, j, { picks: [], ...state })),
  ).result
}

const seen = [0, 1]
const plays = [
  [{ cols: 3 }, { rows: 2, cols: 3, picks: [1] }, { rows: 3, picks: [0] }],
  [{ picks: [2, 1, 0] }, { list: [1, 2, 0] }, { focus: 3, picks: [0] }],
  [{ list: [1, 2, 0] }, { picks: [0, 1] }, { picks: [1, 0] }],
  [{ picks: [1, 2, 0] }, { sound: true, picks: [1, 1] }, { list: [2, 0, 1] }],
  [{ bits: '101000000' }, { list: [0, 1, 0, 1] }, { list: [3, 4, 7, 8] }],
  [
    { seen, picks: [1] },
    { seen, picks: [0] },
    { seen, picks: [1, 0] },
  ],
  [{ seen, picks: [0] }, { seen, picks: [1, 0] }, { picks: [1, 1] }],
  [
    { net: true, tests: [2, 1], picks: [0] },
    { net: false, current: true, tests: [0, 2], picks: [0] },
    { picks: [2, 0, 1] },
  ],
  [{ seen, picks: [1] }, { seen, picks: [0, 1] }, { picks: [1, 0, 1] }],
  [{ seen, picks: [1] }, { picks: [1, 0] }, { picks: [1, 0, 1] }],
  [{ list: [1, 0, 3, 2] }, { picks: [1, 2, 0] }, { picks: [1, 2], custom: 'Sede no pátio' }],
  [
    { seen, picks: [1, 1] },
    { seen, picks: [2, 0] },
    { seen, picks: [0, 2] },
  ],
  [{ seen, picks: [1, 2] }, { seen, picks: [0, 1] }, { picks: [1, 2, 0] }],
]
test('o Core reconhece as 39 soluções e distingue erros em cada atividade', () => {
  for (const [i, rounds] of plays.entries())
    for (const [j, state] of rounds.entries()) expect(verify(i, j, state)).toBe('passed')
  expect(verify(0, 2, { rows: 3, picks: [1] })).toBe('not_yet')
  expect(verify(1, 2, { focus: 3, picks: [1] })).toBe('not_yet')
  expect(verify(2, 2, { picks: [1, 1] })).toBe('not_yet')
  expect(verify(3, 1, { sound: false, picks: [1, 1] })).toBe('not_yet')
  expect(verify(4, 0, { bits: '100100000' })).toBe('not_yet')
  expect(verify(4, 1, { list: [1, 0, 0, 1] })).toBe('not_yet')
  expect(verify(5, 1, { seen: [0], picks: [0] })).toBe('not_yet')
  expect(verify(6, 2, { picks: [1, -1] })).toBe('not_yet')
  expect(verify(7, 1, { net: false, current: false, tests: [0, 1], picks: [0] })).toBe('not_yet')
  expect(verify(7, 2, { picks: [2, 1, 0] })).toBe('not_yet')
  expect(verify(8, 2, { picks: [1, 0, -1] })).toBe('not_yet')
  expect(verify(9, 2, { picks: [1, 1, 1] })).toBe('not_yet')
  expect(verify(10, 0, { list: [0, 1, 3, 2] })).toBe('not_yet')
  expect(verify(10, 2, { picks: [1, 2] })).toBe('not_yet')
  expect(verify(11, 0, { seen, picks: [0, 1] })).toBe('not_yet')
  expect(verify(11, 2, { seen: [0], picks: [0, 2] })).toBe('not_yet')
  expect(verify(12, 2, { picks: [0, 1, 2] })).toBe('not_yet')
})
test('a tela aceita avisar a turma depois do teste do som', () => {
  // Os rótulos estavam trocados: "Após o teste" era recusado e "Ao montar" passava.
  expect(js).toContain(
    "pergunta(1, 'Quando avisar?', ['Ao montar', 'Após o teste', 'Com a feira aberta'])",
  )
  expect(verify(3, 1, { sound: true, picks: [1, 0] })).toBe('not_yet')
})
test('aceita os dois formatos de guia e mantém o título autoral fora da tentativa', () => {
  expect(verify(8, 2, { picks: [1, 0, 0] })).toBe('passed')
  expect(verify(6, 2, { picks: [0, -1], custom: 'Minha foto' })).toBe('passed')
  expect(encode(6, 2, { picks: [0, -1], custom: 'Minha foto' })).toBe('story')
})
test('as estrelas das missões voltam pela tentativa mesmo sem rascunho local', async () => {
  for (const game of plays.keys())
    for (const count of [1, 2, 3]) {
      const item = items[game]!,
        g = games[game]!
      const home = toLearnerActivityContent(g, g.variants[0]!.id)!
      const template = playerView({ content: home })
      const state = count === 3 ? 'completed' : 'in_progress'
      const view: ActivityPlayerView = {
        ...template,
        attempt: {
          ...template.attempt,
          state,
          activityId: item.activityId,
          variantId: home.variantId,
        },
        interactions: home.steps
          .slice(0, count)
          .map((step, j) => ({
            stepId: step.id,
            state: resposta(step, encode(game, j, { picks: [], ...plays[game]![j]! })),
            result: 'passed' as const,
            feedback: 'Ok',
            summary: 'Ok',
            withSupport: false,
            recordedAt: new Date().toISOString(),
          }))
          .reverse(),
      }
      const session = await conectar(
        ids.library,
        items,
        new AbortController().signal,
        { ...createActivityPlayerApi('/api/bibliotecas'), get: async () => view },
        async (url) =>
          Response.json(
            String(url).includes('/acesso/')
              ? {
                  title: 'Computação',
                  description: '',
                  libraryId: ids.library,
                  libraryLicenseId: ids.license,
                }
              : [
                  {
                    attemptId: ids.attempt,
                    activityId: item.activityId,
                    activityTitle: item.title,
                    libraryId: ids.library,
                    sharedSessionId: null,
                    state,
                    updatedAt: new Date().toISOString(),
                  },
                ],
          ),
      )

      expect(session.stars[game]).toBe(count)
    }
})

test('a conferência da BNCC abre na faixa e no nível do mapa', async () => {
  // Na tela comum o painel dizia só a faixa: abria o Arquiteto e o Visionário no Explorador.
  for (const [faixa, nivel, mapa] of [
    ['construtor', 'intermediario', 'construtor'],
    ['construtor', 'avancado', 'construtor'],
    ['inventor', 'avancado', 'horta'],
    ['arquiteto', 'intermediario', 'estudio'],
  ] as const) {
    const tela = abrirTela(faixa, nivel, {})
    await tela.esperar()
    tela.responder({ type: 'janela', qual: 'matrix' })
    tela.responder({ type: 'bncc', html: '<html lang="pt-BR"><body></body></html>' })
    const quadro = tela.page.querySelector('dialog iframe')
    expect(quadro?.getAttribute('srcdoc')).toContain(`data-faixa="${mapa}" data-nivel="${nivel}"`)
  }
})

test('cada fonte comparada tem o seu Ouvir, e a que está tocando para', async () => {
  const tela = abrirTela('construtor', 'avancado', {})
  await abrirRodada(tela, 'construtor', 11)
  for (const comando of ['page:0', 'page:1', 'compare']) tela.botao(comando)?.click()
  const comandos = () =>
    [...tela.page.querySelectorAll<HTMLButtonElement>('dialog article button')].map(
      (b) => b.dataset.go,
    )
  const tocar = (comando: string) =>
    tela.page.querySelector<HTMLButtonElement>(`dialog [data-go="${comando}"]`)?.click()
  expect(comandos()).toEqual(['read:0', 'read:1'])
  tocar('read:1')
  expect(comandos()).toEqual(['read:0', 'calar'])
  expect(tela.enviadas.at(-1)?.texts).toEqual(roteiro.sources[11][0]!.at(1)!.slice(2))
  tocar('calar')
  expect(comandos()).toEqual(['read:0', 'read:1'])
})

test('o painel associa as evidências das habilidades ao avançado', () => {
  const panel = readFileSync(
    resolve(import.meta.dirname, '../public/computacao-explorador/bncc.html'),
    'utf8',
  )
  const lessons = runInNewContext(
    panel.slice(panel.indexOf('const rows ='), panel.indexOf('const ages =')) + ';lessons',
  ) as Record<string, unknown[][]>
  for (const [i, g] of games.entries())
    for (const ref of g.curricularReferences) {
      const lesson = lessons[ref.code]?.find((l) => l[0] === 'Avançado' && l[1] === g.title)
      expect(lesson?.[2]).toEqual(g.variants[0]!.steps.map((step) => step.title))
      expect(lesson?.[4]).toBe('Manifesto')
      expect(lesson?.[5]).toEqual(roteiro.evidence[i]!)
    }
})

/** Todas as ordens de n peças. */
const ordens = (n: number): number[][] =>
  n === 0
    ? [[]]
    : ordens(n - 1).flatMap((x) =>
        Array.from({ length: n }, (_, i) => [...x.slice(0, i), n - 1, ...x.slice(i)]),
      )

test('cada ordem errada diz o que ficou fora do lugar, com o nome do que está na tela', () => {
  const certas = { 1: [1, 2, 0], 2: [1, 2, 0], 3: [2, 0, 1], 10: [1, 0, 3, 2] } as const
  for (const [jogo, certa] of Object.entries(certas)) {
    const recados: string[][] = roteiro.msg.ordem[jogo as keyof typeof roteiro.msg.ordem]
    for (const ordem of ordens(certa.length)) {
      const n = ordem.findIndex((v, i) => v !== certa[i])
      if (n >= 0) expect(recados[n]?.[ordem[n]!], `${jogo}: ${ordem}`).toMatch(/\S.+[.]$/)
    }
  }
})
