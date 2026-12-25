import { expect, test } from 'bun:test'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { runInNewContext } from 'node:vm'
import type { ActivityCataloguePage, ActivityPlayerView } from '@sistemazero/core/activity-attempts'
import { RecordActivityInteractionCommandSchema } from '@sistemazero/core/activity-attempts'
import { evaluateActivityInteraction } from '@sistemazero/core/activity-interactions/evaluate'
import { diagnoseActivityDraft, toLearnerActivityContent } from '@sistemazero/core/activity-library'
import {
  materializeActivityManifestContent,
  parseActivityManifestJson,
} from '@sistemazero/core/activity-manifests'
import architectAdvanced from '../src/components/kids/construtor/matematica/arquiteto-avancado.json'
import architect from '../src/components/kids/construtor/matematica/arquiteto-basico.json'
import architectIntermediate from '../src/components/kids/construtor/matematica/arquiteto-intermediario.json'
import basic from '../src/components/kids/construtor/matematica/inventor.json'
import advanced from '../src/components/kids/construtor/matematica/inventor-avancado.json'
import intermediate from '../src/components/kids/construtor/matematica/inventor-intermediario.json'
import realizadorAdvanced from '../src/components/kids/construtor/matematica/realizador-avancado.json'
import realizador from '../src/components/kids/construtor/matematica/realizador-basico.json'
import realizadorIntermediate from '../src/components/kids/construtor/matematica/realizador-intermediario.json'
import {
  levelNames,
  mathBand,
  mathDrawingLevel,
  mathLibraryName,
} from '../src/components/kids/construtor/matematica/tela'
import {
  answerState,
  connect,
  constructorLevel,
  isConstructorLibrary,
  possibleConstructorLibrary,
} from '../src/components/kids/construtor/matematica/tentativas'
import visionaryAdvanced from '../src/components/kids/construtor/matematica/visionario-avancado.json'
import visionary from '../src/components/kids/construtor/matematica/visionario-basico.json'
import visionaryIntermediate from '../src/components/kids/construtor/matematica/visionario-intermediario.json'
import { PLAYER_IDS, playerView } from './fixtures/activity-player-view'

const docs = resolve(import.meta.dirname, '../../../docs/aulas-interativas')
const read = (band: string, path: string) =>
  readFile(resolve(docs, band.toLowerCase(), 'bibliotecas/matematica-olimpica', path), 'utf8')

const NAMESPACE = 'sistemazero.matematica.olimpica'
/** O id que a importação dá a cada atividade (`stableUuid` do members), igual em todo ambiente. */
function importId(library: string, key: string) {
  const stable = (value: string) => {
    const hash = createHash('sha256').update(`activity-manifest-v1:${value}`).digest('hex')
    const variant = ((Number.parseInt(hash[16]!, 16) & 3) | 8).toString(16)
    return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-5${hash.slice(13, 16)}-${variant}${hash.slice(17, 20)}-${hash.slice(20, 32)}`
  }
  return stable(`activity:${stable(`library:${NAMESPACE}:${library}`)}:${NAMESPACE}:${key}`)
}

type Registered = { key: string; activityId: string }
/** O recibo do staging e, com o id da importação, as atividades que ele ainda não tem. */
async function catalogItems(folder: string, slug: string, parts: number): Promise<Registered[]> {
  const library = `matematica-${folder}-${slug}`
  const items: Registered[] = JSON.parse(
    await read(folder, 'cadastro-staging.json'),
  ).libraries.find((l: { slug: string }) => l.slug === library).items
  for (const { key, activityId } of items)
    if (key.startsWith(`mo.${folder}.`)) expect(importId(library, key)).toBe(activityId)
  const known = new Set(items.map(({ key }) => key))
  const added: Registered[] = []
  for (let part = 1; part <= parts; part++)
    for (const { key } of JSON.parse(await read(folder, `importacao/${library}-0${part}.json`))
      .activities)
      if (!known.has(key)) added.push({ key, activityId: importId(library, key) })
  return [...items, ...added]
}

function expectedBand(folder: string) {
  if (folder === 'realizador') return 'Realizador'
  if (folder === 'visionario') return 'Visionário'
  if (folder === 'arquiteto') return 'Arquiteto'
  if (folder === 'inventor') return 'Inventor'
  throw new Error(`Faixa desconhecida: ${folder}`)
}

for (const { level, name, slug, parts, cases, activities, stages, labs, pieces } of [
  {
    level: 'realizador-avancado',
    name: 'Avançado',
    slug: 'avancado',
    parts: 4,
    cases: realizadorAdvanced,
    activities: 108,
    stages: 110,
    labs: 0,
    pieces: [[4, 9, 10, 12, 13, 14], [2, 11], [5, 8], [1], [7, 15, 16, 17], [0, 3, 6]],
  },
  {
    level: 'realizador-intermediario',
    name: 'Intermediário',
    slug: 'intermediario',
    parts: 6,
    cases: realizadorIntermediate,
    activities: 192,
    stages: 194,
    labs: 0,
    pieces: [[2, 8, 11], [0, 1, 7], [3], [4, 5, 6, 9, 10]],
  },
  {
    level: 'realizador-basico',
    name: 'Básico',
    slug: 'basico',
    parts: 6,
    cases: realizador,
    activities: 198,
    stages: 200,
    labs: 0,
    pieces: [
      [3, 4, 9],
      [0, 1, 2, 5],
      [6, 7, 8, 10, 11],
    ],
  },
  {
    level: 'inventor',
    name: 'Básico',
    slug: 'basico',
    parts: 5,
    cases: basic,
    activities: 163,
    stages: 205,
    labs: 14,
    pieces: [[0, 1, 3, 4, 7], [2, 6, 8, 9, 10, 11], [5]],
  },
  {
    level: 'inventor-intermediario',
    name: 'Intermediário',
    slug: 'intermediario',
    parts: 7,
    cases: intermediate,
    activities: 216,
    stages: 436,
    labs: 47,
    pieces: [[0, 1, 2, 3, 6], [4, 5, 7, 10, 11], [8], [9]],
  },
  {
    level: 'inventor-avancado',
    name: 'Avançado',
    slug: 'avancado',
    parts: 4,
    cases: advanced,
    activities: 115,
    stages: 288,
    labs: 11,
    pieces: [[0], [2, 5], [3], [1, 4, 6, 7, 9, 10], [8, 11]],
  },
  {
    level: 'arquiteto-basico',
    name: 'Básico',
    slug: 'basico',
    parts: 7,
    cases: architect,
    activities: 196,
    stages: 245,
    labs: 12,
    pieces: [
      [5, 6, 7, 8],
      [0, 3],
      [1, 2, 4, 9, 10, 11, 14],
      [12, 13, 15, 16, 17],
    ],
  },
  {
    level: 'arquiteto-intermediario',
    name: 'Intermediário',
    slug: 'intermediario',
    parts: 7,
    cases: architectIntermediate,
    activities: 241,
    stages: 564,
    labs: 41,
    pieces: [[5, 14, 17], [8], [7, 16], [9, 10, 11, 12, 15], [0, 1, 2, 3, 4, 6, 13]],
  },
  {
    level: 'visionario-avancado',
    name: 'Avançado',
    slug: 'avancado',
    parts: 5,
    cases: visionaryAdvanced,
    activities: 161,
    stages: 318,
    labs: 37,
    pieces: [
      [0, 1, 3, 4, 6, 7, 9, 12, 15, 16, 17],
      [10, 19, 22, 25],
      [18, 21, 24],
      [2, 11],
      [5, 8],
      [13, 14, 20, 23, 26],
    ],
  },
  {
    level: 'visionario-intermediario',
    name: 'Intermediário',
    slug: 'intermediario',
    parts: 8,
    cases: visionaryIntermediate,
    activities: 287,
    stages: 626,
    labs: 54,
    pieces: [
      [5, 6, 7, 8, 15, 16, 17],
      [1, 4, 12, 13],
      [9, 10, 18, 19, 20, 21, 22],
      [2, 11, 14, 23, 24, 25, 26],
      [0, 3],
    ],
  },
  {
    level: 'visionario-basico',
    name: 'Básico',
    slug: 'basico',
    parts: 7,
    cases: visionary,
    activities: 242,
    stages: 292,
    labs: 9,
    pieces: [
      [2, 5, 11, 20, 23, 26],
      [0, 3, 6, 9, 12, 13, 14, 17],
      [1, 4, 7, 8, 15, 16],
      [10, 18, 19, 21, 22, 24, 25],
    ],
  },
  {
    level: 'arquiteto-avancado',
    name: 'Avançado',
    slug: 'avancado',
    parts: 5,
    cases: architectAdvanced,
    activities: 174,
    stages: 311,
    labs: 31,
    pieces: [
      [6, 15],
      [5, 14, 17],
      [0, 1, 2, 4],
      [3, 9, 12],
      [7, 8, 13, 16],
      [10, 11],
    ],
  },
]) {
  const folder = level.split('-')[0]!
  const band = expectedBand(folder)
  const readMap = (file: string) => read(folder, file)
  test(`as ${activities} atividades do ${band} ${name} abrem o mapa somente com o catálogo completo`, async () => {
    const registered = await catalogItems(folder, slug, parts)
    const titles = new Map(cases.map((c) => [c.id, c.atividade]))
    const items = registered.map(({ activityId }) => ({
      activityId,
      title: titles.get(activityId),
    })) as ActivityCataloguePage['items']
    expect(constructorLevel(items)).toBe(level)
    expect(titles.size).toBe(activities)
    // As modalidades de restos e de triângulos compartilham títulos, mas têm IDs próprios.
    if (cases === architectIntermediate || cases === architectAdvanced) {
      expect(new Set(titles.values()).size).toBe(cases === architectAdvanced ? 172 : 236)
      const first = items.find((item) => item.title === 'Grupos e relógio de restos')!
      const duplicate = items.find(
        (item) => item.title === first.title && item.activityId !== first.activityId,
      )!
      expect(isConstructorLibrary(items.map((item) => (item === duplicate ? first : item)))).toBe(
        false,
      )
    } else
      expect(new Set(titles.values()).size).toBe(
        cases === visionaryIntermediate ? 272 : cases === visionaryAdvanced ? 160 : activities,
      )
    expect(possibleConstructorLibrary(items.slice(0, 20))).toBe(true)
    expect(isConstructorLibrary(items.slice(0, 20))).toBe(false)
    expect(isConstructorLibrary([...items].reverse())).toBe(true)
    expect(isConstructorLibrary([...items.slice(1), items[1]!])).toBe(false)
  })
  const gameCount = cases === visionaryIntermediate ? 35 : 25
  test(`${gameCount} jogos do ${band} ${name} cobrem as ${stages} etapas publicadas e preservam o contrato nativo`, async () => {
    const map = JSON.parse(await readMap('mapa-' + slug + '.json'))
    expect(map.biblioteca).toBe('matematica-' + folder + '-' + slug)
    const ids = new Map(
      (await catalogItems(folder, slug, parts)).map((x) => [x.key, x.activityId] as const),
    )
    const links = new Map<number, { chave: string; etapa: number; transferencia: boolean }>()
    expect(map.jogos.length).toBe(gameCount)
    for (const game of map.jogos) {
      expect(game.rodadas.length).toBe(3)
      for (const round of game.rodadas) {
        expect(round.length).toBeGreaterThan(0)
        for (const link of round) {
          expect(links.has(link.caso)).toBe(false)
          links.set(link.caso, link)
        }
      }
    }
    let n = 0
    for (let part = 1; part <= parts; part++) {
      const lib = parseActivityManifestJson(
        await readMap('importacao/matematica-' + folder + '-' + slug + '-0' + part + '.json'),
      )
      if (lib.kind !== 'library') throw Error()
      expect(lib.contentVersion).toBe(2)
      for (const item of lib.activities) {
        const draft = materializeActivityManifestContent(item.content, () => crypto.randomUUID())
        expect(diagnoseActivityDraft(draft, { curriculumFramework: null }).issues).toEqual([])
        const variant = item.content.variants[0]!
        for (const [j, step] of variant.steps.entries()) {
          if (step.workspace.kind !== 'interactive') throw Error()
          const interaction = step.workspace.interaction

          const targets = [...links].filter(
            ([, link]) => link.chave === item.key && link.etapa === j + 1,
          )
          expect(targets.length).toBe(interaction.kind === 'lab' ? 2 : 1)
          for (const [index, link] of targets) {
            n++
            expect(cases[index]).toEqual({
              id: ids.get(item.key)!,
              atividade: item.content.title,
              etapa: j,
              tipo: interaction.kind,
              transferencia: link.transferencia,
            })
            const view = {
              attempt: { activityId: ids.get(item.key) },
              content: { steps: variant.steps.map((s) => ({ ...s, id: s.key })) },
            } as unknown as ActivityPlayerView
            if (interaction.kind === 'pieces') {
              const state = answerState(
                view,
                {
                  id: index,
                  answer: '',
                  helped: false,
                  pieces,
                },
                cases,
              )
              expect(evaluateActivityInteraction(interaction, state).result).toBe('passed')
              expect(() =>
                answerState(view, { id: index, answer: '', helped: false, pieces: [] }, cases),
              ).toThrow()
            }
            if (interaction.kind === 'ordering') {
              const ids =
                interaction.solution.mode === 'precedence'
                  ? ['understand', 'represent', 'solve', 'verify']
                  : interaction.solution.order
              const steps = interaction.config.steps
              const state = answerState(
                view,
                {
                  id: index,
                  answer: JSON.stringify(ids.map((id) => steps.findIndex((s) => s.id === id))),
                  pieces: [],
                  helped: false,
                },
                cases,
              )
              expect(evaluateActivityInteraction(interaction, state).result).toBe('passed')
            }
            if (interaction.kind === 'lab') {
              const labState = (
                link.transferencia ? interaction.config.transfer : interaction.config
              ).initialState
              const state = answerState(
                view,
                { id: index, answer: '2', helped: false, pieces: [], labState },
                cases,
              )
              if (state.kind !== 'lab') throw Error()
              expect(state.toolState).toEqual(interaction.config.initialState)
              expect(state.transferState).toEqual(interaction.config.transfer.initialState)
              expect(state.transferAnswer).toBe(link.transferencia ? '2' : '')
              expect(state.answer).toBe(link.transferencia ? '' : '2')
              const other = targets.find(([, t]) => t.transferencia !== link.transferencia)
              if (!other) throw Error()
              const updated = answerState(
                {
                  ...view,
                  interactions: [
                    {
                      stepId: step.key,
                      state,
                      result: 'saved',
                      feedback: '',
                      summary: '',
                      withSupport: false,
                      recordedAt: new Date().toISOString(),
                    },
                  ],
                },
                {
                  id: other[0],
                  answer: '3',
                  helped: false,
                  pieces: [],
                  labState: (link.transferencia ? interaction.config : interaction.config.transfer)
                    .initialState,
                },
                cases,
              )
              if (updated.kind !== 'lab') throw Error()
              expect([updated.answer, updated.transferAnswer]).toEqual(
                link.transferencia ? ['3', '2'] : ['2', '3'],
              )
            }
          }
        }
      }
    }
    expect(n).toBe(stages)
    expect(links.size).toBe(cases.length)
    expect(cases.filter((c) => c.transferencia)).toHaveLength(labs)
  })
}

async function withLab(
  level:
    | 'intermediario'
    | 'avancado'
    | 'arquiteto-basico'
    | 'arquiteto-intermediario'
    | 'arquiteto-avancado'
    | 'visionario-basico'
    | 'visionario-intermediario'
    | 'visionario-avancado',
  key: string,
  run: (session: Awaited<ReturnType<typeof connect>>, saved: unknown[]) => Promise<void>,
) {
  const [band, slug, part, cases] = (
    {
      'visionario-basico': ['visionario', 'basico', '01', visionary],
      'visionario-avancado': ['visionario', 'avancado', '02', visionaryAdvanced],
      'visionario-intermediario': ['visionario', 'intermediario', '02', visionaryIntermediate],
      'arquiteto-avancado': ['arquiteto', 'avancado', '01', architectAdvanced],
      'arquiteto-intermediario': ['arquiteto', 'intermediario', '02', architectIntermediate],
      'arquiteto-basico': ['arquiteto', 'basico', '01', architect],
      avancado: ['inventor', 'avancado', '01', advanced],
      intermediario: ['inventor', 'intermediario', '02', intermediate],
    } as const
  )[level]
  const lib = parseActivityManifestJson(
    await read(band, `importacao/matematica-${band}-${slug}-${part}.json`),
  )
  if (lib.kind !== 'library') throw Error()
  const activity = lib.activities.find((a) => a.key === key)
  if (!activity) throw Error()
  const draft = materializeActivityManifestContent(activity.content, () => crypto.randomUUID())
  const { content } = diagnoseActivityDraft(draft, { curriculumFramework: null })
  if (!content?.variants[0]) throw Error()
  const home = toLearnerActivityContent(content, content.variants[0].id)
  if (!home) throw Error()
  const ids = PLAYER_IDS
  const titles = new Map(cases.map((c) => [c.id, c.atividade]))
  const items = Array.from(titles, ([activityId, title]) => ({
    activityId,
    title,
    revisionId: ids.revision,
    variants: [{ id: home.variantId, title: home.variantTitle }],
    number: 1,
    levels: null,
    publishedAt: new Date().toISOString(),
  }))
  const { activityId } = (await catalogItems(band, slug, Number(part))).find((x) => x.key === key)!
  const base = playerView({ content: home, activityTitle: home.title })
  const view = { ...base, attempt: { ...base.attempt, activityId } }
  const before = globalThis.fetch
  const saved: unknown[] = []
  const calls = async (url: RequestInfo | URL, init?: RequestInit) => {
    const path = String(url)
    if (path.endsWith('/acesso/' + ids.library))
      return Response.json({
        libraryId: ids.library,
        title: lib.library.title,
        description: '',
        libraryLicenseId: ids.license,
      })
    if (path.endsWith(`/tentativas?libraryId=${ids.library}`)) return Response.json([])
    if (path.endsWith('/tentativas')) return Response.json({ attempt: view.attempt })
    if (path.endsWith('/' + ids.attempt)) return Response.json(view)
    if (!path.endsWith('/interactions')) throw Error('Rota inesperada')
    const command = RecordActivityInteractionCommandSchema.parse(JSON.parse(String(init?.body)))
    expect(command.action).toBe('save')
    saved.push(command.state)
    return Response.json({
      ...view,
      attempt: { ...view.attempt, version: view.attempt.version + saved.length },
      interactions: [
        {
          stepId: command.stepId,
          state: command.state,
          feedback: '',
          summary: 'Lista',
          withSupport: false,
          recordedAt: new Date().toISOString(),
          result: 'saved',
        },
      ],
    })
  }
  try {
    globalThis.fetch = Object.assign(calls, { preconnect: before.preconnect })
    const session = await connect(ids.library, items, new AbortController().signal)
    await run(session, saved)
  } finally {
    globalThis.fetch = before
  }
}

test('Inventor Intermediário só salva uma montagem correta e mantém a transferência feita primeiro', async () => {
  await withLab('intermediario', 'laboratorio.l12.arvore-de-escolhas', async (session, saved) => {
    function pairs(id: number, n: number) {
      const selected = Array.from({ length: n }, (_, i) =>
        Array.from({ length: n + 1 }, (_, j) => [i + 1, j + 1].join(',')),
      ).flat()
      return {
        id,
        answer: String(selected.length),
        labState: { selected },
        pieces: [],
        helped: false,
      }
    }
    const transfer = pairs(10, 3)
    expect((await session.submit({ ...transfer, answer: '11' })).passed).toBe(false)
    expect((await session.submit({ ...transfer, labState: { selected: [] } })).passed).toBe(false)
    expect(saved).toHaveLength(0)
    expect((await session.submit(transfer)).passed).toBe(true)
    expect((await session.submit(pairs(9, 2))).passed).toBe(true)
    expect(saved).toHaveLength(2)
    expect(saved[1]).toMatchObject({
      answer: '6',
      transferAnswer: '12',
      toolState: pairs(9, 2).labState,
      transferState: transfer.labState,
    })
  })
})

test('Inventor Avançado exige duas metades e registra uma explicação aberta sem atribuir nota', async () => {
  await withLab('avancado', 'laboratorio.l02.argumentar-referencias', async (session, saved) => {
    const first = { whole: 1, pieces: [1, 1, 2, 4], painted: [false, false, false, true] }
    const input = {
      id: 174,
      answer: 'Expliquei em voz alta',
      labState: { first },
      pieces: [],
      helped: false,
    }
    expect((await session.submit({ ...input, labState: {} })).passed).toBe(false)
    expect((await session.submit({ ...input, answer: '  ' })).passed).toBe(false)
    expect(saved).toHaveLength(0)
    expect((await session.submit(input)).passed).toBe(true)
    const next = {
      whole: 1,
      pieces: [1, 1, 1, 1, 2, 2],
      painted: [true, true, true, true, false, false],
    }
    const answer = 'Metade de 1 metro mede 0,5 m e metade de 3 metros mede 1,5 m.'
    expect(
      (await session.submit({ ...input, id: 175, answer, labState: { first: next } })).passed,
    ).toBe(true)
    expect(saved[1]).toMatchObject({
      answer: input.answer,
      transferAnswer: answer,
      toolState: { first },
      transferState: { first: next },
    })
  })
})

test('Inventor Avançado confere a fórmula com o motor da sequência antes de salvar', async () => {
  await withLab('avancado', 'laboratorio.l09.termo-geral', async (session, saved) => {
    const input = { id: 154, answer: '2*n', labState: {}, pieces: [], helped: false }
    expect((await session.submit({ ...input, answer: '2+n' })).passed).toBe(false)
    expect(saved).toHaveLength(0)
    expect((await session.submit(input)).passed).toBe(true)
    expect(saved[0]).toMatchObject({ answer: '2*n', transferAnswer: '' })
  })
})

test('Arquiteto Básico confere o ponto movido e preserva os dois casos do plano cartesiano', async () => {
  await withLab('arquiteto-basico', 'laboratorio.l07.pontos-quadrantes', async (session, saved) => {
    const input = {
      id: 183,
      answer: 'II',
      labState: { start: { x: 2, y: -3 } },
      pieces: [],
      helped: false,
    }
    expect((await session.submit(input)).passed).toBe(false)
    expect(saved).toHaveLength(0)
    expect((await session.submit({ ...input, answer: 'IV' })).passed).toBe(true)
    const transfer = { ...input, id: 184, labState: { start: { x: 0, y: 3 } }, answer: 'Eixo' }
    expect((await session.submit(transfer)).passed).toBe(true)
    expect(saved[1]).toMatchObject({
      answer: 'IV',
      toolState: input.labState,
      transferAnswer: 'Eixo',
      transferState: transfer.labState,
    })
  })
})

test('Arquiteto Intermediário preserva o percurso de transferência feito antes do inicial', async () => {
  await withLab(
    'arquiteto-intermediario',
    'laboratorio.l07.deslocamentos-caminhos',
    async (session, saved) => {
      const input = {
        id: 413,
        answer: '2',
        labState: { commands: ['E', 'N', 'E'] },
        pieces: [],
        helped: false,
      }
      expect((await session.submit({ ...input, answer: '3' })).passed).toBe(false)
      expect(saved).toHaveLength(0)
      expect((await session.submit(input)).passed).toBe(true)
      const initial = { ...input, id: 412, labState: { commands: ['W', 'N'] }, answer: '-1' }
      expect((await session.submit(initial)).passed).toBe(true)
      expect(saved[1]).toMatchObject({
        answer: '-1',
        toolState: initial.labState,
        transferAnswer: '2',
        transferState: input.labState,
      })
    },
  )
})
test('Arquiteto Avançado exige o registro nos casos abertos e conserva as duas justificativas', async () => {
  await withLab('arquiteto-avancado', 'laboratorio.l06.criterios', async (session, saved) => {
    const input = { id: 257, answer: '   ', labState: { scale: 3 }, pieces: [], helped: false }
    expect((await session.submit(input)).passed).toBe(false)
    expect(saved).toHaveLength(0)
    expect((await session.submit({ ...input, answer: 'Todos os lados triplicaram.' })).passed).toBe(
      true,
    )
    expect(
      (
        await session.submit({
          ...input,
          id: 256,
          answer: 'Expliquei em voz alta',
          labState: { scale: 2 },
        })
      ).passed,
    ).toBe(true)
    expect(saved[1]).toMatchObject({
      toolState: { scale: 2 },
      transferState: { scale: 3 },
      answer: 'Expliquei em voz alta',
      transferAnswer: 'Todos os lados triplicaram.',
    })
  })
})
test('Arquiteto Avançado não aceita uma previsão incorreta como autoavaliação', async () => {
  await withLab(
    'arquiteto-avancado',
    'laboratorio.l05.coloracao-triminos',
    async (session, saved) => {
      const input = { id: 117, answer: '3', labState: { pieceTurn: 2 }, pieces: [], helped: false }
      expect((await session.submit(input)).passed).toBe(false)
      expect(saved).toHaveLength(0)
      expect((await session.submit({ ...input, answer: '2' })).passed).toBe(true)
      expect(saved[0]).toMatchObject({ transferAnswer: '2', transferState: { pieceTurn: 2 } })
    },
  )
})
test('Visionário Básico distingue conjunção e disjunção no mesmo laboratório', async () => {
  await withLab(
    'visionario-basico',
    'laboratorio.l15.conectivos-basicos',
    async (session, saved) => {
      const state = { kind: 'truth', p: true, q: false, r: false }
      const attempt = { id: 93, answer: 'Verdadeiro', labState: state, pieces: [], helped: false }
      expect((await session.submit(attempt)).passed).toBe(false)
      expect(saved).toHaveLength(0)
      expect((await session.submit({ ...attempt, answer: 'Falso' })).passed).toBe(true)
      expect((await session.submit({ ...attempt, id: 94 })).passed).toBe(true)
      expect(saved[1]).toMatchObject({
        answer: 'Falso',
        transferAnswer: 'Verdadeiro',
        toolState: state,
        transferState: state,
      })
    },
  )
})

test('Visionário Avançado conserva a primeira prova e não registra uma autoavaliação vazia', async () => {
  await withLab(
    'visionario-avancado',
    'laboratorio.l15.argumento-completo',
    async (session, saved) => {
      const attempt = {
        id: 252,
        answer: '   ',
        pieces: [],
        helped: false,
        labState: { steps: [0, 1], example: 2 },
      }
      expect((await session.submit(attempt)).passed).toBe(false)
      expect(saved).toHaveLength(0)
      expect((await session.submit({ ...attempt, answer: 'Expliquei em voz alta' })).passed).toBe(
        true,
      )
      expect(
        (
          await session.submit({
            ...attempt,
            id: 253,
            answer: 'Usei a forma 2k + 1.',
            labState: { steps: [1, 0], example: 3 },
          })
        ).passed,
      ).toBe(true)
      expect(saved[1]).toMatchObject({
        answer: 'Expliquei em voz alta',
        transferAnswer: 'Usei a forma 2k + 1.',
        toolState: attempt.labState,
        transferState: { steps: [1, 0], example: 3 },
      })
    },
  )
})
test('Visionário Avançado distingue a tabela-verdade de uma prova autoavaliada', async () => {
  await withLab(
    'visionario-avancado',
    'laboratorio.l15.validade-falacias',
    async (session, saved) => {
      const attempt = {
        id: 260,
        answer: 'Verdadeiro',
        pieces: [],
        helped: false,
        labState: { p: true, q: true, r: false },
      }
      expect((await session.submit(attempt)).passed).toBe(false)
      expect(saved).toHaveLength(0)
      expect((await session.submit({ ...attempt, answer: 'Falso' })).passed).toBe(true)
      expect(saved[0]).toMatchObject({ transferAnswer: 'Falso', transferState: attempt.labState })
    },
  )
})

test('Visionário Intermediário só registra a base correta e conserva o primeiro teste na transferência', async () => {
  await withLab(
    'visionario-intermediario',
    'laboratorio.l10.digitos-bases',
    async (session, saved) => {
      const attempt = {
        id: 4,
        answer: '23',
        labState: { n: 23, base: 2 },
        pieces: [],
        helped: false,
      }
      expect((await session.submit(attempt)).passed).toBe(false)
      expect(saved).toHaveLength(0)
      expect((await session.submit({ ...attempt, answer: '10111' })).passed).toBe(true)
      expect(
        (await session.submit({ ...attempt, id: 5, labState: { n: 35, base: 3 }, answer: '1022' }))
          .passed,
      ).toBe(true)
      expect(saved[1]).toMatchObject({
        answer: '10111',
        transferAnswer: '1022',
        toolState: { n: 23, base: 2 },
        transferState: { n: 35, base: 3 },
      })
    },
  )
})
for (const [level, name, cases] of [
  ['visionario-avancado', 'Avançado', visionaryAdvanced],
  ['visionario-intermediario', 'Intermediário', visionaryIntermediate],
  ['visionario-basico', 'Básico', visionary],
  ['realizador-basico', 'Básico', realizador],
  ['realizador-intermediario', 'Intermediário', realizadorIntermediate],
  ['realizador-avancado', 'Avançado', realizadorAdvanced],
  ['arquiteto-intermediario', 'Intermediário', architectIntermediate],
  ['arquiteto-avancado', 'Avançado', architectAdvanced],
] as const) {
  const [folder, slug] = level.split('-')
  const band = expectedBand(folder!)
  test(`${band} ${name} carrega a tela própria sem incluir gabaritos no catálogo do mapa`, async () => {
    expect(mathBand(level)).toBe(band)
    expect(levelNames[level]).toBe(name)
    const path = resolve(import.meta.dirname, '../public/mat-construtor', level)
    const source = await readFile(resolve(path, 'mapa.js'), 'utf8')
    // O alto do mapa mostra o nome que a criança lê, que a página envia.
    const title = folder === 'realizador' ? 'jogos.js' : 'mapa.js'
    expect(await readFile(resolve(path, title), 'utf8')).toContain('<h1>${biblioteca.title}</h1>')
    expect(mathLibraryName(level).label).toMatch(/^Matemática · [123] de 3$/)
    expect(source).not.toContain('localStorage')
    const map = JSON.parse(await read(folder!, `mapa-${slug}.json`))
    const snapshot = runInNewContext(
      `${source}
    const sent = []
    port = {postMessage: message => sent.push(message.answer)}
    for (const [k,task] of data.entries()) {
      if (task.kind !== 'choice') continue
      D = task
      id = k
      S = {}
      options = D.o
      for (ans of options) verify()
    }
    JSON.stringify({data,games,sent})
    `,
      { document: { getElementById: () => ({}) } },
    )
    const { data, games, sent } = JSON.parse(snapshot) as {
      data: { kind: string; j: number; o: string[]; transfer?: boolean }[]
      games: [string, number[], number[], number[], string][]
      sent: string[]
    }
    expect(data.length).toBe(cases.length)
    for (const [i, task] of data.entries()) {
      const item = cases[i]!
      expect([task.kind, task.j, !!task.transfer]).toEqual([
        item.tipo,
        item.etapa,
        item.transferencia,
      ])
      for (const k of ['solution', 'a', 'answerId', 'rule', 'fb', 'launch'])
        expect(Object.hasOwn(task, k)).toBe(false)
    }
    // Normalizar o sinal de menos em um rótulo impediria a identificação da alternativa.
    const labels = data.filter((task) => task.kind === 'choice').flatMap((task) => task.o)
    // No Realizador, só o básico tem escolhas: os quatro casos do dia do vencimento.
    if (band === 'Realizador') expect(labels).toHaveLength(slug === 'basico' ? 20 : 0)
    else expect(labels.some((text) => text.includes('−'))).toBe(true)
    expect(sent).toEqual(labels)
    for (const [i, game] of games.entries()) {
      const g = map.jogos[i]
      expect(game[0]).toBe(g.titulo)
      expect(game.slice(1, 4)).toEqual(
        g.rodadas.map((r: { caso: number }[]) => r.map((link) => link.caso)),
      )
      expect(game[4]).toBe(g.ponte)
    }
    expect(games.length).toBe(cases === visionaryIntermediate ? 35 : 25)
  })
}

for (const [level, name, total] of [
  ['inventor-intermediario', 'Inventor Intermediário', 436],
  ['arquiteto-avancado', 'Arquiteto Avançado', 311],
  ['visionario-avancado', 'Visionário Avançado', 318],
  ['visionario-intermediario', 'Visionário Intermediário', 626],
  ['visionario-basico', 'Visionário Básico', 292],
  ['realizador-basico', 'Realizador Básico', 200],
  ['realizador-intermediario', 'Realizador Intermediário', 194],
  ['realizador-avancado', 'Realizador Avançado', 110],
] as const) {
  test(`${name} monta os ${total} painéis com valores finitos, inclusive sem transferência`, async () => {
    const path = resolve(import.meta.dirname, '../public/mat-construtor', level)
    const scripts = await Promise.all([
      readFile(resolve(path, 'mapa.js'), 'utf8'),
      readFile(resolve(path, '..', mathDrawingLevel(level), 'desenhos.js'), 'utf8'),
      readFile(resolve(path, 'jogos.js'), 'utf8'),
    ])
    const panels: string[] = runInNewContext(
      `${scripts.join('\n;\n')}
    const panels = []
    for (game = 0; game < games.length; game++) {
      for (id of games[game].slice(1, 4).flat()) {
        D = data[id]
        S = typeof initialBoard === 'function' ? initialBoard(id, true) : structuredClone(D.lab || {})
        ans = ''
        options = D.o
        if (typeof desk === 'function') {
          panels.push(desk())
          const hints = guidance()
          if (!hints[0] || !hints[1] || hints[0]===hints[1] || hints.join('').includes('undefined')) throw Error('Dicas inválidas na tela '+id)
        } else panels.push(typeof revisedTool === 'function' ? revisedTool() : tool())
      }
    }
    panels`,
      {
        innerWidth: 1366,
        structuredClone,
        document: {
          getElementById: () => ({ insertAdjacentHTML() {} }),
          querySelector: () => ({ addEventListener() {} }),
        },
        window: { addEventListener() {} },
      },
    )
    expect(panels).toHaveLength(total)
    for (const panel of panels) {
      expect(panel).toBeTruthy()
      expect(panel).not.toMatch(/NaN|Infinity/)
      if (level !== 'arquiteto-avancado') expect(panel).not.toContain('undefined')
    }
  })
}

for (const [level, label, count] of [
  ['visionario-intermediario', 'Intermediário', 35],
  ['visionario-avancado', 'Avançado', 25],
] as const) {
  test(`Visionário ${label} mantém uma decisão e três argumentos distintos em cada missão da dupla`, async () => {
    const source = await readFile(
      resolve(import.meta.dirname, '../public/mat-construtor', level, 'mapa.js'),
      'utf8',
    )
    const missions = runInNewContext(
      `${source}
    games.map((g, i) => [g[4], bridges[i], reasons[i]])`,
      { document: { getElementById: () => ({}) } },
    ) as [string, [string, string, string, string], string[]][]
    expect(missions).toHaveLength(count)
    for (const [prompt, [question, correct, other, explanation], reasons] of missions) {
      expect(question).toBe(prompt)
      expect(correct).not.toBe(other)
      expect(reasons[0]).toBe(explanation)
      expect(reasons).toHaveLength(3)
      expect(new Set(reasons).size).toBe(3)
      expect(reasons.every((reason) => reason.trim().length > 0)).toBe(true)
    }
    if (level === 'visionario-avancado') {
      expect(missions[13]?.[1][3]).toContain('não prova')
      expect(missions[16]?.[0]).toContain('(0, 1) está bloqueado')
      // Com o primeiro passo forçado à direita, restam duas subidas entre cinco passos.
      expect(missions[16]?.[1][1]).toBe(String((5 * 4) / 2))
      expect(missions[17]?.[0]).toContain('menor número')
      expect(missions[17]?.[1][1]).toBe(String(7 * 3 + 1))
      return
    }
    expect(missions[16]?.[0]).toContain('menor número')
    expect(missions[20]?.[0]).toContain('uma ou duas equipes')
    expect(missions[23]?.[0]).toContain('até (4, 1)')
  })
}

for (const [slug, level, cases, answer, fields] of [
  ['basico', 'Básico', realizador, '562', 4],
  ['intermediario', 'Intermediário', realizadorIntermediate, '650', 5],
  ['avancado', 'Avançado', realizadorAdvanced, 'Expliquei em voz alta', 5],
] as const) {
  test(`Realizador ${level} preserva os enunciados, oferece 55 exemplos e separa a conferência da resposta do desafio final`, async () => {
    const path = resolve(import.meta.dirname, `../public/mat-construtor/realizador-${slug}`)
    const scripts = await Promise.all(
      ['mapa.js', 'desenhos.js', 'jogos.js'].map((name) => readFile(resolve(path, name), 'utf8')),
    )
    const snapshot = runInNewContext(
      `${scripts.join('\n;\n')}
    const sent = []
    port = {postMessage: message => sent.push(message)}
    game=0
    id=0
    D=data[id]
    S={}
    if(D.kind==='justification'){
      review=true
      S.reviewed=[0]
    }
    options=D.o
    ans='${answer}'
    ready=''
    verify()
    verify()
    JSON.stringify({data,examples:walkR,bridges,reasons,sent,done:book.done})`,
      {
        document: {
          getElementById: (() => {
            const nodes = new Map()
            return (id: string) => {
              if (!nodes.has(id)) nodes.set(id, { insertAdjacentHTML() {} })
              return nodes.get(id)
            }
          })(),
          querySelector: () => ({ addEventListener() {} }),
        },
        window: { addEventListener() {} },
      },
    )
    const { data, examples, bridges, reasons, sent, done } = JSON.parse(snapshot) as {
      data: { t: string; q: string; kind: string; e?: string }[]
      examples: Record<string, string[]>
      bridges: string[][]
      reasons: string[][]
      sent: unknown[]
      done: Record<string, boolean>
    }
    expect(sent).toEqual([{ type: 'submit', id: 0, answer, pieces: [], helped: false }])
    expect(done).toEqual({})
    const topics = new Set(data.map((d) => d.t))
    expect(topics.size).toBe(55)
    for (const topic of topics) {
      const example = examples[topic]
      expect(example).toHaveLength(fields)
      expect(example?.every((t) => t.trim().length > 0)).toBe(true)
    }
    const map = JSON.parse(await read('realizador', `mapa-${slug}.json`)) as {
      jogos: { ponte: string }[]
    }
    expect(bridges.map(([prompt]) => prompt)).toEqual(map.jogos.map(({ ponte }) => ponte))
    if (slug === 'basico') {
      expect(bridges[20]?.[0]).toContain('todas as diagonais')
      expect(bridges[20]?.[1]).toBe(String(6 - 2))
    } else if (slug === 'intermediario') {
      expect(bridges[20]?.[1]).toBe('1.440°')
    } else {
      expect(bridges[20]?.[1]).toBe('72 cm²')
    }
    for (const [g, bridge] of bridges.entries()) {
      expect(bridge[1]).not.toBe(bridge[2])
      expect(reasons[g]?.[0]).toBe(bridge[3])
      expect(new Set(reasons[g]).size).toBe(3)
    }
    const parts = slug === 'avancado' ? 4 : 6
    for (let part = 1; part <= parts; part++) {
      const manifest = parseActivityManifestJson(
        await read('realizador', `importacao/matematica-realizador-${slug}-0${part}.json`),
      )
      if (manifest.kind !== 'library') throw Error()
      for (const item of manifest.activities) {
        for (const [j, step] of item.content.variants[0]!.steps.entries()) {
          if (step.workspace.kind !== 'interactive') throw Error()
          const task =
            data[cases.findIndex((c) => c.atividade === item.content.title && c.etapa === j)]
          expect(task?.q).toBe(step.workspace.interaction.prompt)
          if (task?.kind === 'numeric') expect(task.e).toBeUndefined()
        }
      }
    }
  })
}

test('Realizador Avançado verifica o painel da explicação e os encaixes da oficina sem impor uma montagem única', async () => {
  const path = resolve(import.meta.dirname, '../public/mat-construtor/realizador-avancado')
  const scripts = await Promise.all(
    ['mapa.js', 'desenhos.js', 'jogos.js'].map((name) => readFile(resolve(path, name), 'utf8')),
  )
  const snapshot = runInNewContext(
    `${scripts.join('\n;\n')}
    const layout = [6,4,2,6,1,3,6,5,3,1,1,2,1,1,1,5,5,5]
    const blocked = [1,1,1,1,1,1,...Array(12).fill(0)]
    // O caso com quadro próprio ('n') diz o que falta em cada item, sem a observação do quadro antigo.
    const abertas = data.filter(item=>item.kind==='justification')
    const proprias = abertas.filter(item=>item.n)
    const observations = abertas.filter(item=>!item.n).map(item=>{
      D=item
      S={touched:true}
      return feedbackA()
    })
    JSON.stringify({
      observations,
      abertas:abertas.length,
      itensProprios:proprias.map(item=>item.n.itens.length),
      messages:finalFeedback,
      fits:[
        canFinish(layout),
        canFinish([...layout.slice(0,9).reverse(),...layout.slice(9).reverse()]),
        canFinish(blocked),
        canFinish(blocked,1),
      ],
    })`,
    {
      document: {
        getElementById: () => ({ insertAdjacentHTML() {} }),
        querySelector: () => ({ addEventListener() {} }),
      },
      window: { addEventListener() {} },
    },
  )
  const { observations, abertas, itensProprios, messages, fits } = JSON.parse(snapshot) as {
    observations: string[]
    abertas: number
    itensProprios: number[]
    messages: string[][]
    fits: boolean[]
  }
  expect(fits).toEqual([true, true, false, true])
  expect(messages).toHaveLength(25)
  for (const pair of messages) expect(new Set(pair).size).toBe(2)
  expect(abertas).toBe(108)
  expect(itensProprios).toHaveLength(67)
  for (const itens of itensProprios) expect(itens).toBeGreaterThanOrEqual(2)
  expect(observations).toHaveLength(108 - 67)
  for (const message of observations) {
    expect(message).toBeTruthy()
    expect(message).not.toMatch(/NaN|undefined|Infinity/)
  }
})

for (const [slug, label, opened, total] of [
  ['basico', 'Básico', 3, 5],
  ['intermediario', 'Intermediário', 9, 14],
  ['avancado', 'Avançado', 108, 290],
] as const) {
  test(`Realizador ${label} confere as respostas curtas das ${opened} perguntas abertas antes da explicação`, async () => {
    const path = resolve(import.meta.dirname, `../public/mat-construtor/realizador-${slug}`)
    const scripts = await Promise.all(
      ['mapa.js', 'desenhos.js', 'jogos.js'].map((name) => readFile(resolve(path, name), 'utf8')),
    )
    type Item = {
      p: string
      r: string | number
      o?: string[]
      v?: Record<string, string>
      g?: string
      n: string
      c: string
      hints: [string, string]
      read: number[]
    }
    const tasks: { q: string; items: Item[]; hints: [string, string] }[] = JSON.parse(
      runInNewContext(
        `${scripts.join('\n;\n')}
      const tasks = []
      for (game = 0; game < games.length; game++) {
        for (id of games[game].slice(1, 4).flat()) {
          D = data[id]
          if (!openQ()) continue
          S = {}
          const list = itens()
          const items = list.map((item, k) => {
            S = { feitas: k, valores: list.slice(0, k).map((x) => String(x.r)) }
            const forms = [String(item.r), String(item.r).replace('.', ','), ' ' + String(item.r).replace('-', '− ') + ' ']
            return { ...item, hints: guidance(), read: item.o ? [] : forms.map(lerItem) }
          })
          S = { feitas: list.length, valores: list.map((x) => String(x.r)) }
          tasks.push({ q: D.q, items, hints: guidance() })
        }
      }
      JSON.stringify(tasks)`,
        {
          innerWidth: 1366,
          structuredClone,
          document: {
            getElementById: () => ({ insertAdjacentHTML() {} }),
            querySelector: () => ({ addEventListener() {} }),
          },
          window: { addEventListener() {} },
        },
      ),
    )
    expect(tasks).toHaveLength(opened)
    expect(tasks.flatMap((task) => task.items)).toHaveLength(total)
    for (const { q, items, hints } of tasks) {
      expect(items.length).toBeGreaterThan(0)
      expect(hints[0]).not.toBe(hints[1])
      for (const item of items) {
        expect(JSON.stringify(item)).not.toMatch(/NaN|undefined|null/)
        expect(item.p).toContain('?')
        // Os recados corrigem sem dizer que a pessoa errou e nunca ficam vazios.
        const messages = [...Object.values(item.v ?? {}), item.n, ...(item.g ? [item.g] : [])]
        for (const message of messages) expect(message.trim().length).toBeGreaterThan(8)
        expect(Object.keys(item.v ?? {})).not.toContain(String(item.r))
        expect(item.hints[0]).not.toBe(item.hints[1])
        if (item.o) {
          expect(item.o.map(String)).toContain(String(item.r))
          expect(new Set(item.o).size).toBe(item.o.length)
          // Cada alternativa que não serve tem o recado do seu engano.
          for (const option of item.o)
            if (option !== item.r)
              expect(item.v?.[option] || item.g, `${q} · ${option}`).toBeTruthy()
        } else {
          expect(item.g).toBeTruthy()
          for (const value of item.read) expect(value).toBeCloseTo(Number(item.r), 9)
        }
      }
    }
  })
}

test('Realizador Básico pergunta o dia do vencimento e corrige cada engano da contagem das semanas', async () => {
  const days = [
    'segunda-feira',
    'terça-feira',
    'quarta-feira',
    'quinta-feira',
    'sexta-feira',
    'sábado',
    'domingo',
  ]
  const manifest = parseActivityManifestJson(
    await read('realizador', 'importacao/matematica-realizador-basico-02.json'),
  )
  if (manifest.kind !== 'library') throw Error('Manifesto incorreto')
  const interactions = manifest.activities
    .flatMap((activity) => activity.content.variants)
    .flatMap((variant) => variant.steps)
    .flatMap((step) => (step.workspace.kind === 'interactive' ? [step.workspace.interaction] : []))
    .flatMap((x) => (x.kind === 'choice' && x.prompt.includes('Uma conta vence') ? [x] : []))
  // Dois casos de semanas e dois de datas, com meses de tamanhos diferentes.
  const answers = ['quarta-feira', 'domingo', 'dia 8', '19 dias']
  const after = (year: number, month: number, day: number, days: number) =>
    new Date(Date.UTC(year, month - 1, day + days)).getUTCDate()
  expect([days[37 % 7], days[(3 + 45) % 7], `dia ${after(2027, 6, 18, 20)}`]).toEqual(
    answers.slice(0, 3),
  )
  expect(after(2027, 5, 22, 19)).toBe(10)
  expect(interactions).toHaveLength(4)
  for (const [k, interaction] of interactions.entries()) {
    expect(interaction.config.choices).toHaveLength(5)
    for (const choice of interaction.config.choices) {
      const { result } = evaluateActivityInteraction(interaction, {
        kind: 'choice',
        choiceId: choice.id,
      })
      expect(result === 'passed').toBe(choice.label === answers[k])
      if (result !== 'passed')
        expect(interaction.solution.feedbackByChoiceId?.[choice.id]).toBeTruthy()
    }
  }

  const path = resolve(import.meta.dirname, '../public/mat-construtor/realizador-basico')
  const scripts = await Promise.all(
    ['mapa.js', 'desenhos.js', 'jogos.js'].map((name) => readFile(resolve(path, name), 'utf8')),
  )
  const tasks: { q: string; o: string[] }[] = JSON.parse(
    runInNewContext(
      `${scripts.join('\n;\n')}
      JSON.stringify(data.filter((x) => x.t === 'calendario').map((x) => ({ q: x.q, o: x.o })))`,
      {
        document: {
          getElementById: () => ({ insertAdjacentHTML() {} }),
          querySelector: () => ({ addEventListener() {} }),
        },
        window: { addEventListener() {} },
      },
    ),
  )
  expect(tasks).toHaveLength(4)
  for (const { q, o } of tasks) {
    expect(o).toHaveLength(5)
    const week = /Hoje é (.+?)\. Uma conta vence daqui a (\d+) dias\. Em que dia da semana/.exec(q)
    if (!week) continue
    const [start, total] = [days.indexOf(week[1]!), Number(week[2])]
    // A certa, quem contou só as semanas inteiras, um dia antes e um dia depois.
    for (const shift of [0, -(total % 7), -1, 1])
      expect(o).toContain(days[(start + total + shift) % 7]!)
  }
})
