import { describe, expect, spyOn, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  type ActivityPlayerView,
  RecordActivityInteractionCommandSchema,
} from '@sistemazero/core/activity-attempts'
import { evaluateActivityInteraction } from '@sistemazero/core/activity-interactions/evaluate'
import { diagnoseActivityDraft, toLearnerActivityContent } from '@sistemazero/core/activity-library'
import {
  materializeActivityManifestContent,
  parseActivityManifestJson,
} from '@sistemazero/core/activity-manifests'
import { createActivityPlayerApi } from '@sistemazero/member-shell/components/activity-library/activity-player-api'
import caminhos from '../public/computacao-faisca/avancado/roteiro.json'
import ritmo from '../public/computacao-faisca/intermediario/roteiro.json'
import roteiro from '../public/computacao-faisca/roteiro.json'
import {
  avancado,
  convites,
  intermediario,
  mapaDeComputacao,
  ordemDosJogos,
  titulos,
} from '../src/components/kids/computacao/catalogo'
import { conectar, resposta } from '../src/components/kids/computacao/tentativas'
import { PLAYER_IDS as ids, playerView } from './fixtures/activity-player-view'
import { abrirRodada, abrirTela, sairDoJogo } from './support/computacao-tela'

const read = (file: string) =>
  readFileSync(
    resolve(
      import.meta.dirname,
      '../../../docs/aulas-interativas/faisca/bibliotecas/computacao',
      file,
    ),
    'utf8',
  )
const library = parseActivityManifestJson(read('basico.json'))
if (library.kind !== 'library') throw Error()
const activities = library.activities
const games = activities.map((a) => {
  const draft = materializeActivityManifestContent(a.content, () => crypto.randomUUID())
  const { issues, content } = diagnoseActivityDraft(draft, { curriculumFramework: 'BNCC' })
  if (!content?.variants[0]) throw Error(JSON.stringify(issues))
  const home = toLearnerActivityContent(content, content.variants[0].id)
  if (!home) throw Error()
  return home
})
const items = games.map((home, i) => ({
  title: home.title,
  activityId: i === 0 ? ids.activity : crypto.randomUUID(),
  revisionId: ids.revision,
  variants: [{ id: home.variantId, title: home.variantTitle }],
  number: 1,
  levels: null,
  ageBand: 'faisca' as const,
  learningArea: 'computacao',
  publishedAt: new Date().toISOString(),
}))
const answers = [
  ['battery', ['battery', 'press'], 'light-press'],
  [
    ['mat', 'dish'],
    ['dish', 'glass'],
    ['dish', 'fork', 'glass'],
  ],
  ['s0110', 's1001', 's1001'],
  ['tv', 's10', 's01'],
  ['adult', 'ask', 'stop'],
  [['mat', 'dish', 'cake'], 's11', 'draw'],
]
test('Faísca · Computação só reconhece o acervo completo e na faixa correta', () => {
  expect(ordemDosJogos([...items].reverse())).toEqual(items)
  expect(ordemDosJogos(items.slice(1))).toBeNull()
  expect(ordemDosJogos(items.map((i) => ({ ...i, learningArea: 'matematica' })))).toBeNull()
  expect(ordemDosJogos(items.map((i) => ({ ...i, activityId: ids.activity })))).toBeNull()
})
test('o mapa, o roteiro e as 18 respostas são compatíveis com as revisões publicáveis', () => {
  const map = JSON.parse(read('mapa-basico.json'))
  expect(activities.length).toBe(6)
  const codes = new Set<string>()
  for (const [i, activity] of activities.entries()) {
    const game = games[i]!
    expect(game.title).toEqual(titulos[i]!)
    expect(roteiro.games[i]?.t).toBe(game.title)
    expect(map.paradas[i].atividade).toBe(activity.key)
    expect(game.steps.length).toBe(3)
    for (const ref of activity.content.curricularReferences) codes.add(ref.code)
    for (const [r, step] of game.steps.entries()) {
      const def = activity.content.variants[0]!.steps[r]!.workspace
      if (def.kind !== 'interactive') throw Error()
      const state = resposta(step, answers[i]![r]!)
      expect(evaluateActivityInteraction(def.interaction, state).result).toBe('passed')
      expect(() => resposta(step, 'inexistente')).toThrow()
    }
  }
  expect([...codes].sort()).toEqual([
    'EF01CO01',
    'EF01CO02',
    'EI03CO02',
    'EI03CO03',
    'EI03CO04',
    'EI03CO07',
    'EI03CO10',
  ])
})

test('retoma pelo histórico e só concede a última estrela após concluir no servidor', async () => {
  const game = games[0]!
  const item = items[0]!
  const template = playerView({ content: game })
  const attempt = { ...template.attempt, variantId: game.variantId }
  let view: ActivityPlayerView = {
    ...template,
    attempt,
    missing: [],
    steps: game.steps.map((s) => ({ stepId: s.id, done: false, stage: 'play', latestRevision: 0 })),
  }
  const commands: string[] = []
  let fail = true
  const api = {
    ...createActivityPlayerApi('/api/bibliotecas'),
    get: async () => view,
    interact: async (_: string, raw: unknown) => {
      const cmd = RecordActivityInteractionCommandSchema.parse(raw)
      commands.push(cmd.stepId)
      view = {
        ...view,
        attempt: { ...view.attempt, version: view.attempt.version + 1 },
        steps: view.steps.map((s) => ({ ...s, done: commands.includes(s.stepId) })),
        interactions: [
          ...(view.interactions ?? []),
          {
            stepId: cmd.stepId,
            state: cmd.state,
            result: 'passed',
            summary: 'Ok',
            feedback: 'Ok',
            recordedAt: new Date().toISOString(),
            withSupport: cmd.withSupport,
          },
        ],
      }
      return view
    },
    complete: async () => {
      if (fail) {
        fail = false
        throw Error('indisponível')
      }
      return { ...view, attempt: { ...view.attempt, state: 'completed' as const } }
    },
  }
  const start = () =>
    conectar(ids.library, [item], new AbortController().signal, api, async (url) =>
      String(url).includes('/acesso/')
        ? Response.json({
            title: 'Computação',
            description: '',
            libraryId: ids.library,
            libraryLicenseId: ids.license,
          })
        : Response.json([
            {
              attemptId: ids.attempt,
              activityId: item.activityId,
              activityTitle: item.title,
              libraryId: ids.library,
              sharedSessionId: null,
              state: 'in_progress',
              updatedAt: new Date().toISOString(),
            },
          ]),
    )
  const session = await start()
  const play = (round: number) => ({ game: 0, round, answer: answers[0]![round]!, helped: false })
  await expect(session.submit(play(1))).rejects.toThrow()
  await session.submit(play(0))
  const resume = await start()
  expect(resume.stars).toEqual([1])
  await resume.submit(play(1))
  await expect(resume.submit(play(2))).rejects.toThrow()
  expect(resume.stars).toEqual([2])
  await resume.submit(play(2))
  expect(resume.stars).toEqual([3])
  expect(commands.length).toBe(3)
})

test('com a partida aberta numa edição anterior, a jogada recomeça na edição nova', async () => {
  const game = games[0]!
  const item = items[0]!
  const template = playerView({ content: game })
  const passos = game.steps.map((s) => ({
    stepId: s.id,
    done: false,
    stage: 'play' as const,
    latestRevision: 0,
  }))
  const antiga: ActivityPlayerView = {
    ...template,
    attempt: {
      ...template.attempt,
      variantId: game.variantId,
      revisionId: '7c0e6f0a-4d5b-4f58-9a56-0f6a5f3f9c11',
    },
    missing: [],
    steps: passos,
  }
  const recomecada = '0b5f6a77-6f1d-4a39-8e0c-6f7f1f0f2a22'
  let atual: ActivityPlayerView = {
    ...antiga,
    attempt: { ...antiga.attempt, id: recomecada, revisionId: item.revisionId, version: 1 },
  }
  const recomecos: [string, number][] = []
  const api = {
    ...createActivityPlayerApi('/api/bibliotecas'),
    get: async (id: string) => (id === recomecada ? atual : antiga),
    restart: async (id: string, version: number) => {
      recomecos.push([id, version])
      return atual
    },
    interact: async (id: string, raw: unknown) => {
      expect(id).toBe(recomecada)
      const cmd = RecordActivityInteractionCommandSchema.parse(raw)
      atual = {
        ...atual,
        interactions: [
          {
            stepId: cmd.stepId,
            state: cmd.state,
            result: 'passed',
            summary: 'Ok',
            feedback: 'Ok',
            recordedAt: new Date().toISOString(),
            withSupport: cmd.withSupport,
          },
        ],
      }
      return atual
    },
  }
  const session = await conectar(
    ids.library,
    [item],
    new AbortController().signal,
    api,
    async (url, init) => {
      // Nunca pede uma partida nova por fora: o servidor recusa enquanto a anterior está aberta.
      expect(init?.method).toBeUndefined()
      return String(url).includes('/acesso/')
        ? Response.json({
            title: 'Computação',
            description: '',
            libraryId: ids.library,
            libraryLicenseId: ids.license,
          })
        : Response.json([
            {
              attemptId: ids.attempt,
              activityId: item.activityId,
              activityTitle: item.title,
              libraryId: ids.library,
              sharedSessionId: null,
              state: 'in_progress',
              updatedAt: new Date().toISOString(),
            },
          ])
    },
  )
  expect(session.stars).toEqual([0])
  await session.submit({ game: 0, round: 0, answer: answers[0]![0]!, helped: false })
  expect(session.stars).toEqual([1])
  expect(recomecos).toEqual([[ids.attempt, antiga.attempt.version]])
})

const second = parseActivityManifestJson(read('intermediario.json'))
if (second.kind !== 'library') throw Error()
const middle = second.activities.map((a) => {
  const draft = materializeActivityManifestContent(a.content, () => crypto.randomUUID())
  const { issues, content } = diagnoseActivityDraft(draft, second.library)
  if (!content || issues.length) throw Error(JSON.stringify(issues))
  return content
})
const catalogue = middle.map((game, i) => ({
  ...items[i]!,
  title: game.title,
  variants: game.variants.map(({ id, title }) => ({ id, title })).reverse(),
}))
test('distingue as ilhas por nível e exige os dois convites na última parada', () => {
  expect(mapaDeComputacao(items)).toBe('basico')
  expect(mapaDeComputacao(catalogue)).toBe('intermediario')
  expect(ordemDosJogos([...catalogue].reverse())).toEqual(catalogue)
  expect(ordemDosJogos([...catalogue.slice(0, 5), items[5]!])).toBeNull()
  expect(
    ordemDosJogos(catalogue.map((i) => ({ ...i, variants: i.variants.slice(0, 1) }))),
  ).toBeNull()
  expect(ordemDosJogos(catalogue.map((i) => ({ ...i, ageBand: 'explorador' })))).toBeNull()
})
test('as 18 rodadas do intermediário avaliam a resposta e ambos os percursos de convite', () => {
  const map = JSON.parse(read('mapa-intermediario.json'))
  const firstFive = [
    ['clap-foot', 'clap-foot', 'p13'],
    ['shoe', 'sun', 'moon-sun'],
    ['bell', 'bell', 'knock'],
    ['tablet', 'keys', 'keys-tablet'],
    ['step', 'up', 'rest'],
  ]
  expect(middle).toHaveLength(6)
  expect(
    [...new Set(middle.flatMap((x) => x.curricularReferences.map((y) => y.code)))].sort(),
  ).toEqual(['EF01CO04', 'EI03CO01', 'EI03CO04', 'EI03CO08', 'EI03CO09', 'EI03CO11'])
  for (const [i, content] of middle.entries()) {
    expect(content.title).toBe(intermediario[i]!)
    expect(ritmo.games[i]?.t).toBe(content.title)
    expect(map.paradas[i].rodadas).toEqual(ritmo.games[i]?.steps)
    expect(content.record?.pedagogicalClassifications?.[0]?.difficulty.from).toBe('intermediate')
    for (const variant of content.variants) {
      const home = toLearnerActivityContent(content, variant.id)!
      const expected =
        firstFive[i] ??
        (variant.title === convites.cake
          ? ['cake', 'cake', 'bell-bell']
          : ['ball', 'ball', 'clap-clap'])
      expect(variant.steps).toHaveLength(3)
      for (const [r, step] of home.steps.entries()) {
        const def = variant.steps[r]!.workspace
        if (def.kind !== 'interactive' || def.interaction.kind !== 'choice') throw Error()
        for (const choice of def.interaction.config.choices) {
          const outcome = evaluateActivityInteraction(def.interaction, resposta(step, choice.id))
          expect(outcome.result === 'passed').toBe(choice.id === expected[r])
        }
      }
    }
  }
})

test('recupera o convite do servidor sem depender da ordem das variantes ou dos dados locais', async () => {
  const game = middle[5]!
  const item = catalogue[5]!
  for (const variant of game.variants) {
    const content = toLearnerActivityContent(game, variant.id)!
    const invitation = variant.title === convites.cake ? 'cake' : 'ball'
    const template = playerView({ content })
    const view: ActivityPlayerView = {
      ...template,
      attempt: { ...template.attempt, activityId: item.activityId, variantId: variant.id },
      interactions: [
        {
          stepId: content.steps[0]!.id,
          state: { kind: 'choice', choiceId: invitation },
          result: 'passed',
          summary: 'Ok',
          feedback: 'Ok',
          recordedAt: new Date().toISOString(),
          withSupport: false,
        },
      ],
    }
    const session = await conectar(
      ids.library,
      catalogue,
      new AbortController().signal,
      { ...createActivityPlayerApi('/api/bibliotecas'), get: async () => view },
      async (url) =>
        String(url).includes('/acesso/')
          ? Response.json({
              title: 'Computação',
              description: '',
              libraryId: ids.library,
              libraryLicenseId: ids.license,
            })
          : Response.json([
              {
                attemptId: ids.attempt,
                activityId: item.activityId,
                activityTitle: item.title,
                libraryId: ids.library,
                sharedSessionId: null,
                state: 'in_progress',
                updatedAt: new Date().toISOString(),
              },
            ]),
    )
    expect(session.invite).toBe(invitation)
    expect(session.stars).toEqual([0, 0, 0, 0, 0, 1])
  }
})

test('as seis paradas abrem no convite, passam à rodada e voltam ao mapa, sem voz', async () => {
  for (const nivel of ['basico', 'intermediario', 'avancado'] as const) {
    const tela = abrirTela('faisca', nivel, { narracao: false })
    const texto = (onde: string) => tela.page.querySelector(onde)?.textContent
    await tela.esperar()
    for (const [i, game] of tela.roteiro.games.entries()) {
      tela.responder({ type: 'jogar', jogo: i })
      expect(texto('main .kz-balao__texto')).toBe(game.home)
      await tela.esperar()
      expect(texto('main .kz-abertura .kz-balao__texto')).toBe('Agora é a sua vez! Toque em Vamos!')
      tela.botao('play')?.click()
      expect(tela.pergunta()).toBe(game.rounds[0][1])
      await sairDoJogo(tela)
      expect(tela.enviadas.at(-1)?.type).toBe('mapa')
    }
    const tipos = tela.enviadas.map(({ type }) => type)
    expect(tipos).not.toContain('narrate')
    expect(tipos).not.toContain('submit')
  }
})

describe('a rodada começada volta como estava, também com o rascunho da versão anterior', () => {
  type Caso = [number, number, Record<string, unknown>, Record<string, unknown>]
  const basico: Caso[] = [
    [0, 1, { filled: ['press', null] }, { filled: ['press', null] }],
    [0, 1, { filled: ['press', 'inventada'] }, { filled: [null, null] }],
    [1, 1, { filled: ['dish'] }, { filled: ['dish'] }],
    [1, 1, { filled: ['glass'] }, { filled: [] }],
    [2, 0, { done: 2, sorted: [0, 1] }, { done: 2 }],
    [2, 0, { done: 9 }, { done: 0 }],
    [3, 2, { values: [0, 1] }, { values: [0, 1] }],
    [3, 2, { values: [0] }, { values: [1, 0] }],
  ]
  const intermediario: Caso[] = [
    [0, 0, { picks: ['clap', 'sun'] }, { picks: ['clap', null] }],
    [0, 2, { change: 'bell', marked: [0, 0, 2, 9] }, { change: 'bell', marked: [0, 2] }],
    [0, 2, { change: '', marked: [0, 2] }, { marked: [] }],
    [3, 2, { used: ['keys', 'tablet'] }, { used: ['keys'] }],
    [5, 0, { card: 'cake' }, { card: 'cake' }],
    [5, 0, { card: 'pipa' }, { card: '' }],
    [5, 2, { picks: ['bell', 'foot'] }, { picks: ['bell', null] }],
  ]
  const avancado: Caso[] = [
    [0, 0, { down: true }, { down: true, path: 'wait' }],
    [0, 1, { used: ['sand', 'bridge'] }, { used: ['sand'], arrived: true }],
    [0, 2, { down: true }, { started: false, down: false }],
    [2, 1, { picks: ['bell', 'close'] }, { picks: ['bell', null, null], miss: -1 }],
    [2, 1, { picks: ['bell', 'enter', 'wait'], miss: 1 }, { miss: 1, phase: 1 }],
    [2, 2, { picks: ['bell'], tested: true }, { picks: ['bell', 'enter', 'wait', 'close'] }],
    [3, 1, { gesture: 'clap', drawing: 'sun' }, { gesture: 'hand', drawing: '' }],
    [4, 2, { card: 'kite', printed: true }, { mode: '', card: '' }],
    [5, 1, { used: ['ball', 'name'] }, { used: ['name'] }],
  ]
  // Separar níveis e formatos para que 48 telas independentes não dividam um só prazo.
  const cenarios = { basico, intermediario, avancado }
  for (const nivel of ['basico', 'intermediario', 'avancado'] as const) {
    for (const anterior of [true, false]) {
      test(`${nivel} · rascunho ${anterior ? 'anterior' : 'atual'}`, async () => {
        expect(cenarios[nivel].length).toBeGreaterThan(0)
        for (const [jogo, r, guardada, esperada] of cenarios[nivel]) {
          const draft = anterior ? { r, ...guardada } : { r, s: guardada }
          const inicio = { stars: r, drafts: { [jogo]: draft } }
          const tela = abrirTela('faisca', nivel, inicio)
          await abrirRodada(tela, 'faisca', jogo)
          expect(JSON.parse(String(tela.correr('JSON.stringify(s)')))).toMatchObject(esperada)
        }
      })
    }
  }
})

// Os scripts dividem o mesmo escopo: uma função repetida troca a da tela comum sem avisar.
test('nenhum nome se repete entre a tela comum e os jogos da Faísca', () => {
  for (const nivel of ['', 'intermediario/', 'avancado/']) {
    const nomes = [
      'computacao-comum/fala.js',
      'computacao-comum/tela.js',
      'computacao-comum/rodadas.js',
      'computacao-faisca/ilhas.js',
      `computacao-faisca/${nivel}jogos.js`,
    ].flatMap((arquivo) =>
      [
        ...readFileSync(resolve(import.meta.dirname, '../public', arquivo), 'utf8').matchAll(
          /^(?:async )?(?:function|const|let|class) ([\w$]+)/gm,
        ),
      ].map(([, nome]) => nome),
    )
    expect(nomes.length).toBeGreaterThan(50)
    expect(nomes.filter((nome, i) => nomes.indexOf(nome) !== i)).toEqual([])
  }
})

test('sair no meio do teste e continuar devolve a montagem', async () => {
  const montagens = [
    ['basico', 0, 1, ['pick:battery', 'pick:press']],
    ['intermediario', 0, 0, ['pick:foot', 'pick:clap']],
    ['avancado', 2, 1, ['pick:bell', 'pick:enter', 'pick:wait']],
  ] as const
  for (const [nivel, jogo, stars, passos] of montagens) {
    const tela = abrirTela('faisca', nivel, { stars, narracao: false })
    await abrirRodada(tela, 'faisca', jogo)
    const palco = () => tela.page.querySelector('main .arena .lado')?.innerHTML
    for (const passo of passos) tela.botao(passo)?.click()
    const montado = palco()
    tela.botao('check')?.click()
    expect(palco()).not.toBe(montado)
    tela.botao('map')?.click()
    tela.page.querySelector<HTMLButtonElement>('dialog .kz-botao[data-go="close"]')?.click()
    await tela.esperar()
    expect(palco()).toBe(montado)
  }
})

test('a retomada da pausa preserva a escolha e não decide por quem ainda não escolheu', async () => {
  const { restFar, restMove, breakAsk } = ritmo.cues
  for (const [pause, recado] of [
    [null, ''],
    ['far', restFar],
    ['stretch', restMove],
    ['invalida', ''],
  ] as const) {
    const drafts = { 4: { r: 2, picks: [], marked: [], used: [], rest: true, pause } }
    const tela = abrirTela('faisca', 'intermediario', { stars: 2, drafts, narracao: false })
    await abrirRodada(tela, 'faisca', 4)
    expect(tela.page.querySelectorAll('[data-go^="pause:"]').length).toBe(recado ? 0 : 2)
    expect(!!tela.botao('returned')).toBe(!!recado)
    // As duas perguntas ficam no balão; o próximo passo vem embaixo delas.
    expect(tela.pergunta()).toBe('✓ ' + ritmo.games[4]!.rounds[2]![1] + breakAsk)
    if (recado) expect(tela.recado().texto).toContain(recado)
  }
})

test('se a abertura perdeu a resposta, repete o mesmo pedido antes de trocar o convite vazio', async () => {
  const game = middle[5]!
  const item = catalogue[5]!
  const view = (title: string, id: string) => {
    const variant = game.variants.find((v) => v.title === title)!
    return playerView({
      attempt: { ...playerView().attempt, id, activityId: item.activityId, variantId: variant.id },
      content: toLearnerActivityContent(game, variant.id)!,
    })
  }
  const ball = view(convites.ball, ids.attempt)
  const cake = view(convites.cake, crypto.randomUUID())
  const requests: unknown[] = []
  const session = await conectar(
    ids.library,
    catalogue,
    new AbortController().signal,
    {
      ...createActivityPlayerApi('/api/bibliotecas'),
      get: async () => ball,
      interact: async (id, command) => {
        expect(id).toBe(cake.attempt.id)
        const cmd = RecordActivityInteractionCommandSchema.parse(command)
        expect(cmd.state).toEqual({ kind: 'choice', choiceId: 'cake' })
        return {
          ...cake,
          interactions: [
            {
              stepId: cmd.stepId,
              state: cmd.state,
              result: 'passed',
              summary: 'Ok',
              feedback: 'Ok',
              recordedAt: new Date().toISOString(),
              withSupport: false,
            },
          ],
        }
      },
    },
    async (url, init) => {
      if (String(url).includes('/acesso/'))
        return Response.json({
          title: 'Computação',
          description: '',
          libraryId: ids.library,
          libraryLicenseId: ids.license,
        })
      if (init?.method !== 'POST') return Response.json([])
      const body = JSON.parse(String(init.body))
      if (String(url).endsWith('/variant-successors')) {
        expect(body.variantId).toBe(cake.attempt.variantId)
        return Response.json(cake)
      }
      requests.push(body)
      if (requests.length === 1) throw Error('resposta perdida')
      expect(body).toEqual(requests[0])
      return Response.json(ball)
    },
  )
  const play = { game: 5, round: 0, answer: 'ball', helped: false }
  await expect(session.submit(play)).rejects.toThrow('resposta perdida')
  expect(await session.submit({ ...play, answer: 'cake' })).toBe(true)
  expect(session.invite).toBe('cake')
  expect(session.stars[5]).toBe(1)
})

const third = parseActivityManifestJson(read('avancado.json'))
if (third.kind !== 'library') throw Error()
const advanced = third.activities.map((a) => {
  const draft = materializeActivityManifestContent(a.content, () => crypto.randomUUID())
  const { content, issues } = diagnoseActivityDraft(draft, third.library)
  if (!content || issues.length) throw Error(JSON.stringify(issues))
  return content
})
const islands = advanced.map((a, i) => ({
  ...items[i]!,
  title: a.title,
  variants: a.variants.map(({ id, title }) => ({ id, title })),
}))
test('as seis paradas do avançado seguem o mapa e o recorte BNCC', () => {
  const map = JSON.parse(read('mapa-avancado.json'))
  expect(mapaDeComputacao(islands)).toBe('avancado')
  expect(ordemDosJogos([...islands].reverse())).toEqual(islands)
  expect(ordemDosJogos([...islands.slice(0, 5), catalogue[5]!])).toBeNull()
  expect(map.biblioteca).toBe('computacao-faisca-avancado')
  expect(advanced).toHaveLength(6)
  expect(
    [...new Set(advanced.flatMap((g) => g.curricularReferences.map((r) => r.code)))].sort(),
  ).toEqual(['EF01CO03', 'EF01CO05', 'EF01CO06', 'EF01CO07', 'EI03CO05', 'EI03CO06'])
  for (const [i, game] of advanced.entries()) {
    expect(game.title).toBe(avancado[i]!)
    expect(game.title).toBe(caminhos.games[i]!.t)
    expect(game.record?.pedagogicalClassifications?.[0]?.difficulty.from).toBe('advanced')
    expect(map.paradas[i].rodadas).toEqual(caminhos.games[i]!.steps)
    expect(map.paradas[i].bncc).toEqual(game.curricularReferences.map((r) => r.code))
    expect(game.variants[0]?.steps).toHaveLength(3)
  }
})
test('o avaliador admite as ordens livres, mas exige os passos do sino e as decisões seguras', () => {
  const door = ['bell', 'wait', 'enter']
  const answers = [
    ['wait-cross', ['sand', 'bridge', 'flag'], 'safe'],
    ['hat', 'umbrella-flower', ['sun', 'flower', 'bia']],
    [door, door, [...door, 'close']],
    [['hand', 'clap', 'show'], ['leaf', 'star', 'print'], 'match-exit'],
    ['kite', 'ball', 'stamp-kite'],
    ['picture', ['name', 'address', 'lock'], 'adult'],
  ]
  for (const [i, game] of advanced.entries()) {
    const variant = game.variants[0]!
    const home = toLearnerActivityContent(game, variant.id)!
    for (const [j, step] of home.steps.entries()) {
      const ws = variant.steps[j]!.workspace
      if (ws.kind !== 'interactive') throw Error()
      const def = ws.interaction
      const verify = (answer: string | string[]) =>
        evaluateActivityInteraction(def, resposta(step, answer)).result
      const expected = answers[i]![j]!
      expect(verify(expected)).toBe('passed')
      if (typeof expected === 'string') {
        if (def.kind !== 'choice') throw Error()
        for (const option of def.config.choices)
          if (option.id !== expected) expect(verify(option.id)).toBe('not_yet')
      } else {
        const [a, b, c, ...resto] = expected as [string, string, string, ...string[]]
        expect(verify([b, a, c, ...resto])).toBe(i === 2 ? 'not_yet' : 'passed')
        expect(verify([a, c, b, ...resto])).toBe('not_yet')
        expect(() => resposta(step, [a, b, b, ...resto])).toThrow()
      }
    }
  }
})
test('os dois sinais são recuperados da tentativa por etapa mesmo sem rascunho local', async () => {
  const item = islands[3]!
  const game = advanced[3]!
  const content = toLearnerActivityContent(game, game.variants[0]!.id)!
  const template = playerView({ content })
  for (const gesture of ['hand', 'clap'] as const)
    for (const drawing of ['leaf', 'star'] as const) {
      const view: ActivityPlayerView = {
        ...template,
        attempt: { ...template.attempt, activityId: item.activityId, variantId: content.variantId },
        interactions: [
          [gesture, gesture === 'hand' ? 'clap' : 'hand', 'show'],
          [drawing, drawing === 'leaf' ? 'star' : 'leaf', 'print'],
        ]
          .map((order, i) => ({
            stepId: content.steps[i]!.id,
            state: { kind: 'ordering' as const, order },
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
        islands,
        new AbortController().signal,
        { ...createActivityPlayerApi('/api/bibliotecas'), get: async () => view },
        async (url) =>
          String(url).includes('/acesso/')
            ? Response.json({
                title: 'Computação',
                description: '',
                libraryId: ids.library,
                libraryLicenseId: ids.license,
              })
            : Response.json([
                {
                  attemptId: ids.attempt,
                  activityId: item.activityId,
                  activityTitle: item.title,
                  libraryId: ids.library,
                  sharedSessionId: null,
                  state: 'in_progress',
                  updatedAt: new Date().toISOString(),
                },
              ]),
      )
      expect(session.stars[3]).toBe(2)
      expect(session.signs).toEqual({ gesture, drawing })
    }
})

test('um 503 temporário ao abrir ou salvar repete o mesmo pedido, sem duplicar estrelas', async () => {
  const game = games[0]!
  const item = items[0]!
  const template = playerView({ content: game })
  const view = { ...template, attempt: { ...template.attempt, variantId: game.variantId } }
  const starts: string[] = []
  const interactions: string[] = []
  const ctrl = new AbortController()
  const api = {
    ...createActivityPlayerApi('/api/bibliotecas'),
    get: async () => {
      throw Error('A abertura já devolveu a partida.')
    },
  }
  const session = await conectar(ids.library, [item], ctrl.signal, api, async (url, init) => {
    expect(String(url)).not.toContain('/acesso/')
    if (init?.method !== 'POST') return Response.json([])
    expect(JSON.parse(String(init.body)).origin).toEqual({
      kind: 'current_library',
      libraryId: ids.library,
    })
    starts.push(String(init.body))
    if (starts.length === 1)
      return Response.json({ error: { code: 'ACTIVITY_UNAVAILABLE' } }, { status: 503 })
    return Response.json(view)
  })
  const send = async (_: unknown, init?: { body?: unknown }) => {
    const cmd = RecordActivityInteractionCommandSchema.parse(JSON.parse(String(init?.body)))
    interactions.push(JSON.stringify(cmd))
    if (interactions.length === 1)
      return Response.json({ error: { code: 'ACTIVITY_UNAVAILABLE' } }, { status: 503 })
    return Response.json({
      ...view,
      interactions: [
        {
          stepId: cmd.stepId,
          state: cmd.state,
          result: 'passed' as const,
          summary: 'OK',
          feedback: 'OK',
          recordedAt: new Date().toISOString(),
          withSupport: cmd.withSupport,
        },
      ],
    })
  }
  const network = spyOn(globalThis, 'fetch').mockImplementation(
    Object.assign(send, { preconnect: globalThis.fetch.preconnect }),
  )
  try {
    await session.submit({ game: 0, round: 0, answer: answers[0]![0]!, helped: false })
  } finally {
    network.mockRestore()
  }
  expect(session.stars).toEqual([1])
  for (const requests of [starts, interactions]) {
    expect(requests).toHaveLength(2)
    expect(new Set(requests).size).toBe(1)
  }
})

test('não repete recusas, erros desconhecidos ou uma abertura abandonada', async () => {
  for (const [status, code, abort, expected] of [
    [403, 'FORBIDDEN', false, 1],
    [503, 'OTHER', false, 1],
    [503, 'ACTIVITY_UNAVAILABLE', true, 1],
    [503, 'ACTIVITY_UNAVAILABLE', false, 2],
  ] as const) {
    let calls = 0
    const ctrl = new AbortController()
    const session = await conectar(
      ids.library,
      [items[0]!],
      ctrl.signal,
      undefined,
      async (url, init) => {
        if (String(url).includes('/acesso/'))
          return Response.json({
            title: 'Computação',
            description: '',
            libraryId: ids.library,
            libraryLicenseId: ids.license,
          })
        if (init?.method !== 'POST') return Response.json([])
        calls++
        if (abort) ctrl.abort()
        return Response.json({ error: { code } }, { status })
      },
    )
    await expect(
      session.submit({ game: 0, round: 0, answer: answers[0]![0]!, helped: false }),
    ).rejects.toThrow()
    expect(calls).toBe(expected)
    expect(session.stars).toEqual([0])
  }
})
