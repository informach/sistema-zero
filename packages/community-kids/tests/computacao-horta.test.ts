import { expect, spyOn, test } from 'bun:test'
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
import { resetVozDoZappyNaPlataformaForTests } from '@sistemazero/member-shell/components/voz-zappy-plataforma'
import icons from '../public/computacao-inventor/avancado/icons.json'
import roteiro from '../public/computacao-inventor/avancado/roteiro.json'
import { prepararBoletim } from '../src/components/kids/computacao/boletim'
import { horta, mapaDeComputacao, ordemDosJogos } from '../src/components/kids/computacao/catalogo'
import { conectar, resposta } from '../src/components/kids/computacao/tentativas'
import { PLAYER_IDS as ids, playerView } from './fixtures/activity-player-view'
import { abrirRodada, abrirTela } from './support/computacao-tela'

const dir = resolve(
  import.meta.dirname,
  '../../../docs/aulas-interativas/inventor/bibliotecas/computacao',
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
  ageBand: 'inventor' as const,
  learningArea: 'computacao',
  publishedAt: new Date().toISOString(),
}))
test('a Horta em Rede exige as nove atividades, a área, a faixa e as variantes do avançado', () => {
  expect(mapaDeComputacao(items)).toBe('inventor-avancado')
  expect(ordemDosJogos([...items].reverse())).toEqual(items)
  expect(ordemDosJogos(items.slice(1))).toBeNull()
  expect(ordemDosJogos(items.map((a) => ({ ...a, ageBand: 'faisca' })))).toBeNull()
  expect(ordemDosJogos(items.map((a) => ({ ...a, variants: [] })))).toBeNull()
  expect(ordemDosJogos(items.map((a) => ({ ...a, learningArea: 'matematica' })))).toBeNull()
})
test('as 27 rodadas e suas evidências correspondem ao roteiro e às dez habilidades do nível', () => {
  const map = JSON.parse(readFileSync(resolve(dir, 'mapa-avancado.json'), 'utf8'))
  expect(map.biblioteca).toBe('computacao-inventor-avancado')
  expect(map.paradas).toHaveLength(9)
  expect(games.map((g) => g.title)).toEqual([...horta])
  for (const [i, g] of games.entries()) {
    const game = roteiro.games[i]!
    expect(game.title).toBe(g.title)
    for (const icon of game.icons) expect(Object.hasOwn(icons, icon)).toBe(true)
    expect(g.record?.pedagogicalClassifications?.[0]?.difficulty.from).toBe('advanced')
    expect(g.record?.ageBand).toBe('inventor')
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
    'EF06CO04',
    'EF06CO06',
    'EF06CO10',
    'EF07CO01',
    'EF07CO03',
    'EF07CO05',
    'EF07CO06',
    'EF07CO07',
    'EF07CO10',
    'EF07CO11',
  ])
})
const js = readFileSync(
  resolve(import.meta.dirname, '../public/computacao-inventor/avancado/jogos.js'),
  'utf8',
)
const rodadas = readFileSync(
  resolve(import.meta.dirname, '../public/computacao-comum/rodadas.js'),
  'utf8',
)
const encode = runInNewContext(
  rodadas + js.slice(js.indexOf('function answer('), js.indexOf('let pending')) + ';answer',
  { games: roteiro.games },
) as (i: number, j: number, state: object) => string | string[]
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

const plays = [
  [{ list: [2, 0, 1] }, { intervals: [2, 4] }, { intervals: [2, 4, 3], picks: [1] }],
  [{ list: [2, 1] }, { list: [2, 0, 1] }, { picks: [0, 1] }],
  [{ list: [3, 0, 2] }, { picks: [2] }, { picks: [1, 1] }],
  [{ list: [1, 3, 0, 2] }, { seen: [1, 0], picks: [0, 1] }, { picks: [1, 0] }],
  [{ targets: [0, 1, 2] }, { picks: [1], seen: [2, 0, 1] }, { picks: [1, 0] }],
  [
    { picks: [1, 1, -1], custom: 'Meu título' },
    { picks: [0, 1], image: 1 },
    { picks: [0], tested: true },
  ],
  [{ list: [2, 3, 0] }, { picks: [0, 2] }, { picks: [1, 2] }],
  [{ picks: [1, 1] }, { list: [4, 1, 0, 2] }, { picks: [2, 1] }],
  [{ itens: [0, 0, 1, 0] }, { picks: [1, 2] }, { picks: [1, 0] }],
]
const mistakes = [
  [{ list: [2, 0, 3] }, { intervals: [3, 3] }, { intervals: [2, 4, 3], picks: [0] }],
  [{ list: [1, 0] }, { list: [2, 3, 1] }, { picks: [1, 3] }],
  [{ list: [1, 0, 2] }, { picks: [1] }, { picks: [1, 0] }],
  [{ list: [3, 1, 0, 2] }, { seen: [1, 0], picks: [0, 2] }, { picks: [0, 0] }],
  [{ targets: [0, 2, 1] }, { picks: [1], seen: [1] }, { picks: [0, 0] }],
  [{ picks: [0, 1, 0] }, { picks: [0, 0], image: 1 }, { picks: [1], tested: true }],
  [{ list: [2, 0, 3] }, { picks: [1, 2] }, { picks: [1, 1] }],
  [{ picks: [0, 1] }, { list: [4, 1, 2, 0] }, { picks: [0, 1] }],
  [{ itens: [0, 1, 1, 0] }, { picks: [0, 2] }, { picks: [0, 0] }],
]
test('o Core distingue as respostas e as alternativas válidas, sem enviar notas pessoais', () => {
  for (const [i, rounds] of plays.entries()) {
    for (const [j, state] of rounds.entries()) {
      expect(verify(i, j, state)).toBe('passed')
      expect(encode(i, j, { picks: [], ...state, notes: 'Texto local' })).toEqual(
        encode(i, j, { picks: [], ...state }),
      )
      expect(verify(i, j, mistakes[i]![j]!)).toBe('not_yet')
    }
  }
  expect(verify(5, 0, { picks: [0, 0, 1] })).toBe('passed')
  expect(verify(5, 1, { picks: [0, 0], image: 0 })).toBe('passed')
  expect(verify(5, 2, { picks: [0], tested: false })).toBe('not_yet')
  expect(encode(5, 0, { picks: [0, 0, -1], custom: 'Texto pessoal' })).toBe('cover')
})
test('as estrelas das nove atividades voltam pela tentativa mesmo sem rascunho local', async () => {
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

test('o painel associa as evidências das dez habilidades ao avançado', () => {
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

test('o boletim recusa temas externos e textos acima dos limites antes de buscar os recursos', async () => {
  const signal = new AbortController().signal
  const edition = { head: 'Minha horta', caption: '', topic: 0, number: 1 }
  for (const changes of [
    { topic: 2 },
    { head: 'a'.repeat(49) },
    { number: -1 },
    { caption: 'a'.repeat(181) },
  ]) {
    expect(await prepararBoletim({ ...edition, ...changes }, signal)).toBeUndefined()
  }
})
// As outras EF69CO repetem, palavra por palavra, uma habilidade do 6º ano.
test('os três níveis da faixa mapeiam as habilidades do 6º e do 7º ano e as duas só do 6º ao 9º', () => {
  const codes = ['basico', 'intermediario', 'avancado'].flatMap((level) => {
    const lib = parseActivityManifestJson(readFileSync(resolve(dir, level + '.json'), 'utf8'))
    if (lib.kind !== 'library') throw Error()
    return lib.activities.flatMap((a) => a.content.curricularReferences.map((ref) => ref.code))
  })
  expect([...new Set(codes)].sort()).toEqual([
    ...[6, 7].flatMap((ano) =>
      Array.from(
        { length: ano === 6 ? 10 : 11 },
        (_, i) => 'EF0' + ano + 'CO' + String(i + 1).padStart(2, '0'),
      ),
    ),
    'EF69CO09',
    'EF69CO10',
  ])
})

test('o boletim só sintetiza o artigo fixo e respeita a política de voz do Kids', async () => {
  const signal = new AbortController().signal
  const edicao = { head: '<Título>', caption: '<script>observação</script>', topic: 0, number: 1 }
  const textos: string[][] = []
  const mp3 = 'https://audio.example.invalid/zappy.mp3'
  const mock = spyOn(globalThis, 'fetch').mockImplementation(
    Object.assign(
      async (input: unknown, init?: RequestInit) => {
        const url = String(input)
        if (url.endsWith('.svg'))
          return new Response('<svg/>', { headers: { 'content-type': 'image/svg+xml' } })
        if (url === mp3) return new Response('ID3', { headers: { 'content-type': 'audio/mpeg' } })
        if (url.endsWith('/api/voz-zappy/falas')) {
          textos.push(JSON.parse(String(init?.body)).textos)
          return Response.json({ audios: [textos.length === 1 ? mp3 : null] })
        }
        throw Error('Recurso inesperado')
      },
      { preconnect: globalThis.fetch.preconnect },
    ),
  )
  resetVozDoZappyNaPlataformaForTests()
  try {
    const silencioso = await prepararBoletim(edicao, signal, 'desativada')
    expect(silencioso).not.toMatch(/<audio|<script/)
    expect(textos).toEqual([])
    const zappy = await prepararBoletim(edicao, signal, 'com-fallback')
    expect(zappy).toContain('data:audio/mpeg;base64,SUQz')
    expect(zappy).not.toContain('<script>')
    expect(zappy).toContain('&lt;Título&gt;')
    const outra = { ...edicao, topic: 1 }
    const semFallback = await prepararBoletim(outra, signal, 'zappy')
    expect(semFallback).not.toMatch(/<audio|<script/)
    const fallback = await prepararBoletim(outra, signal, 'com-fallback')
    expect(fallback).toContain("script-src 'sha256-")
    expect(fallback).toContain("getElementById('artigo').textContent")
    expect(fallback).not.toContain('<script>observação')
    expect(textos.every((t) => t.length === 1 && roteiro.articles.includes(t[0]!))).toBe(true)
    expect(textos.slice(0, 2)).toEqual(roteiro.articles.map((t) => [t]))
  } finally {
    mock.mockRestore()
    resetVozDoZappyNaPlataformaForTests()
  }
})

test('em "Um novo canteiro", Executar responde o que falta escolher, em vez de ficar apagado', async () => {
  const tela = abrirTela('inventor', 'avancado', { stars: 2 })
  await abrirRodada(tela, 'inventor', 0)
  const botao = tela.botao('check')!
  expect(botao.disabled).toBe(false)
  botao.click()
  await tela.esperar()
  expect(tela.page.querySelector('main [role="status"]')?.textContent).toBe(
    'Falta escolher o que limpar no fim.',
  )
})
