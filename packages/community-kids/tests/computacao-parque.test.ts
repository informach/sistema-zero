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
import roteiro from '../public/computacao-explorador/avancado/roteiro.json'
import { mapaDeComputacao, ordemDosJogos, parque } from '../src/components/kids/computacao/catalogo'
import { conectar, resposta } from '../src/components/kids/computacao/tentativas'
import { PLAYER_IDS as ids, playerView } from './fixtures/activity-player-view'
import { abrirRodada, abrirTela, trechoDaResposta } from './support/computacao-tela'

const dir = resolve(
  import.meta.dirname,
  '../../../docs/aulas-interativas/explorador/bibliotecas/computacao',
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
  ageBand: 'explorador' as const,
  learningArea: 'computacao',
  publishedAt: new Date().toISOString(),
}))
test('o Parque exige as sete missões, a área, a faixa e as variantes do avançado', () => {
  expect(mapaDeComputacao(items)).toBe('explorador-avancado')
  expect(ordemDosJogos([...items].reverse())).toEqual(items)
  expect(ordemDosJogos(items.slice(1))).toBeNull()
  expect(ordemDosJogos(items.map((a) => ({ ...a, ageBand: 'faisca' })))).toBeNull()
  expect(ordemDosJogos(items.map((a) => ({ ...a, variants: [] })))).toBeNull()
  expect(ordemDosJogos(items.map((a) => ({ ...a, learningArea: 'matematica' })))).toBeNull()
})
test('as 21 rodadas e suas evidências correspondem ao roteiro e às habilidades do nível', () => {
  const map = JSON.parse(readFileSync(resolve(dir, 'mapa-avancado.json'), 'utf8'))
  expect(map.biblioteca).toBe('computacao-explorador-avancado')
  expect(map.paradas).toHaveLength(7)
  expect(map.paradas[1].atividade).toBe('computacao-explorador-avancado-dupla')
  expect(map.paradas[1].titulo).toBe('Caminho e som')
  expect(games.map((g) => g.title)).toEqual([...parque])
  for (const [i, g] of games.entries()) {
    const game = roteiro.games[i]!
    expect(map.paradas[i].atividade).toBe(library.activities[i]!.key)
    expect(game.title).toBe(g.title)
    expect(g.record?.pedagogicalClassifications?.[0]?.difficulty.from).toBe('advanced')
    expect(g.record?.ageBand).toBe('explorador')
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
    // Retomada do intermediário em “O ajudante sugeriu”.
    'EF03CO01',
    'EF03CO02',
    'EF03CO03',
    'EF03CO05',
    'EF03CO07',
    'EF03CO09',
  ])
})
const js = readFileSync(
  resolve(import.meta.dirname, '../public/computacao-explorador/avancado/jogos.js'),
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
  return evaluateActivityInteraction(ws.interaction, resposta(home.steps[j]!, encode(i, j, state)))
    .result
}

const plays = [
  [{ target: 'bell' }, { target: 'bell' }, { step: 'look' }],
  [
    { order: ['turn', 'go', 'ring', 'home'] },
    { direction: 'right', when: 'last' },
    { direction: 'left', when: 'last' },
  ],
  [
    { file: 'sound' },
    { fruit: 'banana', files: ['sound', 'picture', 'text'] },
    { file: 'text', verb: 'saw' },
  ],
  [
    { animal: 'toucan', topic: 'food', choice: 'fruit' },
    { animal: 'toucan', topic: 'food', choice: 'fruit' },
    { animal: 'macaw', topic: 'nest', choice: 'hollow' },
  ],
  [
    { aud: 'classroom' },
    { covered: true, aud: 'classroom' },
    { covered: true, aud: 'family', choice: 'drawing' },
  ],
  [
    { order: ['toflag', 'bluelight', 'tostar', 'pinklight'] },
    { partes: ['path', 'lights', 'song'] },
    { target: 'star', when: 'last', som: 'songlast' },
  ],
  [
    { animal: 'avenao', topic: 'frutasim' },
    { choice: 'figb' },
    { animal: 'macaw', fruit: 'grape', choice: 'outrafruta' },
  ],
]
test('o Core confere as 21 jogadas do Parque, inclusive as escolhas livres e os casos de erro', () => {
  for (const [i, rows] of plays.entries())
    for (const [j, state] of rows.entries()) expect(verify(i, j, state)).toBe('passed')
  for (const fruit of ['banana', 'apple', 'grape']) {
    for (const first of ['sound', 'picture', 'text']) {
      const [a, b] = ['sound', 'picture', 'text'].filter((k) => k !== first)
      for (const files of [
        [first, a, b],
        [first, b, a],
      ])
        expect(verify(2, 1, { fruit, files })).toBe('passed')
    }
  }
  for (const verb of ['picked', 'saw']) expect(verify(2, 2, { file: 'text', verb })).toBe('passed')
  expect(verify(5, 0, { order: ['toflag', 'pinklight', 'tostar', 'bluelight'] })).toBe('not_yet')
  expect(verify(5, 1, { partes: ['path', 'lights'] })).toBe('not_yet')
  expect(verify(5, 2, { target: 'star', when: 'before', som: 'songlast' })).toBe('not_yet')
  expect(verify(0, 1, { target: 'two' })).toBe('not_yet')
  expect(verify(0, 2, { step: 'walk' })).toBe('not_yet')
  expect(verify(1, 0, { order: ['go', 'turn', 'ring', 'home'] })).toBe('not_yet')
  expect(verify(1, 2, { direction: 'left', when: 'each' })).toBe('not_yet')
  expect(() => verify(2, 1, { fruit: 'apple', files: ['picture', 'sound'] })).toThrow()
  expect(verify(3, 2, { animal: 'macaw', topic: 'nest', choice: 'branch' })).toBe('not_yet')
  expect(verify(4, 1, { aud: 'classroom', covered: false })).toBe('not_yet')
  expect(verify(4, 2, { aud: 'family', covered: true, choice: 'address' })).toBe('not_yet')
  expect(verify(5, 2, { target: 'flag', when: 'last', som: 'songlast' })).toBe('not_yet')
  for (const [animal, topic] of [
    ['avesim', 'frutasim'],
    ['avesim', 'frutanao'],
    ['avenao', 'frutanao'],
  ])
    expect(verify(6, 0, { animal, topic })).toBe('not_yet')
  for (const choice of ['figa', 'figc']) expect(verify(6, 1, { choice })).toBe('not_yet')
  for (const choice of ['serve', 'outraave'])
    expect(verify(6, 2, { animal: 'macaw', fruit: 'grape', choice })).toBe('not_yet')
})

test('no ajudante, cada engano ganha o seu recado e a criança faz tudo sozinha', () => {
  const { msg, words, exemplos } = {
    ...roteiro,
    exemplos: roteiro.games[6]!.exemplos,
  } as { msg: Record<string, string>; words: Record<string, string>; exemplos: string[] }
  const recados = [
    'pedidoAve',
    'pedidoFruta',
    'figuraFruta',
    'figuraAve',
    'historiaAve',
    'historiaFruta',
    'sugeriuServe',
    'sugeriuAve',
  ].map((k) => msg[k])
  expect(recados.every(Boolean)).toBeTrue()
  expect(new Set(recados).size).toBe(recados.length)
  for (const k of ['figa', 'figb', 'figc', 'serve', 'outraave', 'outrafruta'])
    expect(words[k]?.length).toBeGreaterThan(0)
  expect(exemplos.every((x) => x.startsWith('Exemplo: '))).toBeTrue()
  const ficha = games[6]!
  expect(JSON.stringify([ficha.variants, ficha.startingInstructions])).not.toMatch(/adulto|papel/i)
})

test('a retomada recupera a fruta e o texto na etapa correta, sem depender do navegador', async () => {
  for (const [game, count] of [
    [2, 2],
    [2, 3],
    [5, 1],
  ] as const) {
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
          state: resposta(step, encode(game, j, plays[game]![j]!)),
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
    expect(session.parque).toEqual({
      fruit: game === 2 ? 'banana' : 'apple',
      verb: count === 3 ? 'saw' : '',
      light: 'pinklight',
    })
  }
})

test('o painel reúne os três níveis do Explorador com os 15 códigos e a prática de busca acompanhada', () => {
  const panel = readFileSync(
    resolve(import.meta.dirname, '../public/computacao-explorador/bncc.html'),
    'utf8',
  )
  const { rows, lessons } = runInNewContext(
    panel.slice(panel.indexOf('const rows ='), panel.indexOf('const ages =')) + ';({rows,lessons})',
  ) as {
    rows: string[][]
    lessons: Record<string, [string, string, string[], string, string, string[]?][]>
  }
  const track = rows.filter((r) => r[6] === 'Explorador')
  expect(track).toHaveLength(15)
  for (const row of track)
    expect(lessons[row[0]!]!.some((l) => l[0] === row[7] && l[4] === 'Manifesto')).toBeTrue()
  for (const [i, g] of games.entries())
    for (const ref of g.curricularReferences) {
      const lesson = lessons[ref.code]!.find((l) => l[1] === g.title && l[0] === 'Avançado')
      expect(lesson?.[2]).toEqual(g.variants[0]!.steps.map((step) => step.title))
      expect(lesson?.[5]).toEqual(roteiro.evidence[i]!)
    }
  expect(panel).toContain('id="busca"')
})

test('a história original usa a mesma fila do Zappy e respeita a política de voz', async () => {
  for (const narracao of [true, false]) {
    const tela = abrirTela('explorador', 'avancado', { narracao })
    await abrirRodada(tela, 'explorador', 2)
    tela.botao('pick:sound')?.click()
    const antes = tela.enviadas.length
    tela.botao('hear')?.click()
    expect(tela.enviadas.slice(antes).map(({ type, texts }) => [type, texts])).toEqual(
      narracao ? [['narrate', [roteiro.stories.apple]]] : [],
    )
    // Sem a voz, a história aparece escrita no lugar do botão.
    expect(tela.page.querySelector('.fita')?.textContent?.includes(roteiro.stories.apple)).toBe(
      !narracao,
    )
  }
})

test('"Caminho e som" só abre a escolha do som depois que o robô chega', async () => {
  const tela = abrirTela('explorador', 'avancado', { stars: 1 })
  await abrirRodada(tela, 'explorador', 1)
  const testar = async (...comandos: string[]) => {
    for (const comando of [...comandos, 'check']) tela.botao(comando)?.click()
    await tela.esperar()
    return [tela.recado().texto, !!tela.botao('pick:last')]
  }
  expect(await testar('pick:left')).toEqual([roteiro.msg.other, false])
  expect(await testar('pick:right')).toEqual(['', true])
  expect(await testar('pick:each')).toEqual([roteiro.msg.too, true])
  await testar('pick:last')
  expect(tela.enviadas.at(-1)).toMatchObject({ type: 'submit', answer: 'right-last' })
})
