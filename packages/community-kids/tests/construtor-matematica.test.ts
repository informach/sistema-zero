import { expect, test } from 'bun:test'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import type { ActivityCataloguePage, ActivityPlayerView } from '@sistemazero/core/activity-attempts'
import { RecordActivityInteractionCommandSchema } from '@sistemazero/core/activity-attempts'
import { evaluateActivityInteraction } from '@sistemazero/core/activity-interactions/evaluate'
import { diagnoseActivityDraft, toLearnerActivityContent } from '@sistemazero/core/activity-library'
import {
  materializeActivityManifestContent,
  parseActivityManifestJson,
} from '@sistemazero/core/activity-manifests'
import { ActivityRequestError } from '@sistemazero/member-shell/components/activity-library/activity-player-api'
import cases from '../src/components/kids/construtor/matematica/casos.json'
import intermediate from '../src/components/kids/construtor/matematica/intermediario.json'
import {
  answerState,
  connect,
  impedimentoDoJogo,
  isConstructorLibrary,
  possibleConstructorLibrary,
} from '../src/components/kids/construtor/matematica/tentativas'
import { PLAYER_IDS, playerView } from './fixtures/activity-player-view'

const docs = resolve(
  import.meta.dirname,
  '../../../docs/aulas-interativas/construtor/bibliotecas/matematica-olimpica',
)
/** A visão da primeira partida do Básico (o caso 0). */
const daPrimeiraPartida = (view: ActivityPlayerView): ActivityPlayerView => ({
  ...view,
  attempt: { ...view.attempt, activityId: cases[0]!.id },
})
test('Matemática do Construtor só troca a lista pelo mapa quando as 120 atividades estão presentes', () => {
  // O nome da partida não entra no reconhecimento: ele é da criança e pode mudar.
  const items = Array.from(new Set(cases.map((c) => c.id)), (activityId) => ({
    activityId,
    title: 'Um nome qualquer',
  })) as ActivityCataloguePage['items']
  expect(items.length).toBe(120)
  expect(possibleConstructorLibrary(items.slice(0, 20))).toBe(true)
  expect(isConstructorLibrary(items.slice(0, 20))).toBe(false)
  expect(isConstructorLibrary([...items].reverse())).toBe(true)
  expect(isConstructorLibrary([...items.slice(1), items[1]!])).toBe(false)
})
test('os 25 jogos cobrem as 137 etapas uma vez e a montagem é conferida pelo avaliador nativo', async () => {
  const map = JSON.parse(await readFile(resolve(docs, 'mapa-basico.json'), 'utf8'))
  expect(map.jogos).toHaveLength(25)
  const links = new Map<number, { chave: string; etapa: number }>()
  for (const game of map.jogos) {
    expect(game.rodadas).toHaveLength(3)
    for (const round of game.rodadas) {
      expect(round.length).toBeGreaterThan(0)
      for (const item of round) {
        expect(links.has(item.caso)).toBe(false)
        links.set(item.caso, item)
      }
    }
  }
  const receipt = JSON.parse(
    await readFile(resolve(docs, 'cadastro-staging.json'), 'utf8'),
  ).libraries.find((x: { slug: string }) => x.slug === 'matematica-construtor-basico')
  const ids = new Map<string, string>(
    receipt.items.map((x: { key: string; activityId: string }) => [x.key, x.activityId]),
  )
  let n = 0
  for (let index = 1; index <= 4; index++) {
    const lib = parseActivityManifestJson(
      await readFile(
        resolve(docs, 'importacao/matematica-construtor-basico-0' + index + '.json'),
        'utf8',
      ),
    )
    if (lib.kind !== 'library') throw Error()
    expect(lib.contentVersion).toBe(2)
    for (const activity of lib.activities) {
      const draft = materializeActivityManifestContent(activity.content, () => crypto.randomUUID())
      expect(diagnoseActivityDraft(draft, { curriculumFramework: null }).issues).toEqual([])
      const variant = activity.content.variants[0]
      if (!variant) throw Error()
      for (const [j, step] of variant.steps.entries()) {
        if (step.workspace.kind !== 'interactive') throw Error()
        expect(links.get(n)?.chave).toBe(activity.key)
        expect(links.get(n)?.etapa).toBe(j + 1)
        expect(cases[n]).toEqual({
          id: ids.get(activity.key)!,
          atividade: activity.content.title,
          etapa: j,
          tipo: step.workspace.interaction.kind,
        })
        if (n === 135 || n === 0 || n === 1) {
          const view = {
            attempt: { activityId: cases[n]!.id },
            content: variant,
          } as unknown as ActivityPlayerView
          const state = answerState(
            view,
            {
              id: n,
              answer: n === 0 ? '12' : 'Contar de 5 em 5: 5, 10, 15, 20',
              pieces: [[0, 1, 3, 4, 10], [9], [2, 5, 6, 7, 8, 11]],
              helped: false,
            },
            cases,
          )
          expect(evaluateActivityInteraction(step.workspace.interaction, state).result).toBe(
            'passed',
          )
        }
        n++
      }
    }
  }
  expect(n).toBe(137)
  expect(links.size).toBe(n)
})

test('a licença e a revisão vêm do catálogo. Um erro e um acerto usam a mesma tentativa', async () => {
  const lib = parseActivityManifestJson(
    await readFile(resolve(docs, 'importacao/matematica-construtor-basico-01.json'), 'utf8'),
  )
  if (lib.kind !== 'library' || !lib.activities[0]) throw Error()
  const draft = materializeActivityManifestContent(lib.activities[0].content, () =>
    crypto.randomUUID(),
  )
  const { content } = diagnoseActivityDraft(draft, { curriculumFramework: null })
  if (!content?.variants[0]) throw Error()
  const home = toLearnerActivityContent(content, content.variants[0].id)
  if (!home) throw Error()
  const ids = PLAYER_IDS
  const item = {
    activityId: cases[0]!.id,
    revisionId: ids.revision,
    variants: [{ id: home.variantId, title: home.variantTitle }],
    title: home.title,
    number: 1,
    levels: null,
    publishedAt: new Date().toISOString(),
  }
  const before = globalThis.fetch
  const commands: unknown[] = []
  const view = daPrimeiraPartida(playerView({ content: home, activityTitle: home.title }))
  const calls = async (url: RequestInfo | URL, init?: RequestInit) => {
    const path = String(url)
    if (path.endsWith('/acesso/' + ids.library))
      return Response.json({
        libraryId: ids.library,
        title: 'Matemática · Construtor · Básico',
        description: '',
        libraryLicenseId: ids.license,
      })
    if (path.endsWith(`/tentativas?libraryId=${ids.library}`)) return Response.json([])
    if (path.endsWith('/tentativas')) {
      commands.push(JSON.parse(String(init?.body)))
      return Response.json({ attempt: view.attempt })
    }
    if (path.endsWith('/' + ids.attempt)) return Response.json(view)
    if (!path.endsWith('/interactions')) throw Error('Rota inesperada')
    const command = RecordActivityInteractionCommandSchema.parse(JSON.parse(String(init?.body)))
    commands.push(command)
    return Response.json({
      ...view,
      revisionWithdrawn: commands.length === 3,
      attempt: { ...view.attempt, version: view.attempt.version + commands.length },
      interactions: [
        {
          stepId: command.stepId,
          state: command.state,
          feedback: 'Confira',
          summary: 'Contagem',
          withSupport: command.withSupport,
          recordedAt: new Date().toISOString(),
          result:
            command.state.kind === 'numeric' && command.state.answer === '12'
              ? 'passed'
              : 'not_yet',
        },
      ],
    })
  }
  try {
    globalThis.fetch = Object.assign(calls, { preconnect: before.preconnect })
    const api = await connect(ids.library, [item], new AbortController().signal)
    const answer = { id: 0, answer: '6', pieces: [], helped: true }
    expect((await api.submit(answer)).passed).toBe(false)
    expect(await api.submit({ ...answer, answer: '12' })).toMatchObject({
      passed: true,
      novaVersao: true,
    })
    expect(commands).toHaveLength(3)
    expect(commands[0]).toMatchObject({
      revisionId: ids.revision,
      variantId: home.variantId,
      origin: { kind: 'family_library', libraryLicenseId: ids.license },
    })
    expect(commands[2]).toMatchObject({ expectedVersion: 5, withSupport: true })
  } finally {
    globalThis.fetch = before
  }
})

test('com a partida aberta numa edição anterior, a jogada recomeça na edição nova', async () => {
  const lib = parseActivityManifestJson(
    await readFile(resolve(docs, 'importacao/matematica-construtor-basico-01.json'), 'utf8'),
  )
  if (lib.kind !== 'library' || !lib.activities[0]) throw Error()
  const draft = materializeActivityManifestContent(lib.activities[0].content, () =>
    crypto.randomUUID(),
  )
  const { content } = diagnoseActivityDraft(draft, { curriculumFramework: null })
  if (!content?.variants[0]) throw Error()
  const home = toLearnerActivityContent(content, content.variants[0].id)
  if (!home) throw Error()
  const ids = PLAYER_IDS
  const nova = '7c0e6f0a-4d5b-4f58-9a56-0f6a5f3f9c11'
  const recomecada = '0b5f6a77-6f1d-4a39-8e0c-6f7f1f0f2a22'
  const item = {
    activityId: cases[0]!.id,
    revisionId: nova,
    variants: [{ id: home.variantId, title: home.variantTitle }],
    title: home.title,
  } as unknown as ActivityCataloguePage['items'][number]
  const antiga = daPrimeiraPartida(playerView({ content: home, activityTitle: home.title }))
  const atual = {
    ...antiga,
    attempt: { ...antiga.attempt, id: recomecada, revisionId: nova, version: 1 },
  }
  const before = globalThis.fetch
  const recomecos: unknown[] = []
  const calls = async (url: RequestInfo | URL, init?: RequestInit) => {
    const path = String(url)
    if (path.endsWith('/acesso/' + ids.library))
      return Response.json({
        libraryId: ids.library,
        title: 'Matemática',
        description: '',
        libraryLicenseId: ids.license,
      })
    if (path.endsWith(`/tentativas?libraryId=${ids.library}`))
      return Response.json([
        {
          activityId: cases[0]!.id,
          activityTitle: home.title,
          libraryId: ids.library,
          attemptId: ids.attempt,
          updatedAt: new Date().toISOString(),
          sharedSessionId: null,
          state: 'in_progress',
        },
      ])
    if (path.endsWith(`/tentativas/${ids.attempt}`)) return Response.json(antiga)
    if (path.endsWith(`/tentativas/${ids.attempt}/restarts`)) {
      recomecos.push(JSON.parse(String(init?.body)))
      return Response.json(atual)
    }
    if (!path.endsWith(`/tentativas/${recomecada}/interactions`)) throw Error('Rota inesperada')
    const command = RecordActivityInteractionCommandSchema.parse(JSON.parse(String(init?.body)))
    return Response.json({
      ...atual,
      interactions: [
        {
          stepId: command.stepId,
          state: command.state,
          feedback: 'Confira',
          summary: 'Contagem',
          withSupport: false,
          recordedAt: new Date().toISOString(),
          result: 'passed',
        },
      ],
    })
  }
  try {
    globalThis.fetch = Object.assign(calls, { preconnect: before.preconnect })
    const api = await connect(ids.library, [item], new AbortController().signal)
    const reply = await api.submit({ id: 0, answer: '12', pieces: [], helped: false })
    expect(reply.passed).toBe(true)
    expect(recomecos).toHaveLength(1)
    expect(recomecos[0]).toMatchObject({ expectedVersion: antiga.attempt.version })
  } finally {
    globalThis.fetch = before
  }
})

test('ao reabrir o mapa, só o laboratório individual ativo da biblioteca volta como atalho', async () => {
  const ids = PLAYER_IDS
  const item = {
    activityId: cases[20]!.id,
    title: cases[20]!.atividade,
  } as ActivityCataloguePage['items'][number]
  const card = {
    activityId: item.activityId,
    activityTitle: item.title,
    libraryId: ids.library,
    attemptId: ids.attempt,
    updatedAt: new Date().toISOString(),
    sharedSessionId: null,
    state: 'in_progress',
  }
  const before = globalThis.fetch
  let attempts: unknown[] = [card]
  const calls = async (url: RequestInfo | URL) =>
    String(url).endsWith(`/tentativas?libraryId=${ids.library}`)
      ? Response.json(attempts)
      : Response.json({
          libraryId: ids.library,
          title: 'Matemática',
          description: '',
          libraryLicenseId: ids.license,
        })
  try {
    globalThis.fetch = Object.assign(calls, { preconnect: before.preconnect })
    const load = () => connect(ids.library, [item], new AbortController().signal)
    expect([...(await load()).labs]).toEqual([[20, ids.attempt]])
    attempts = [
      { ...card, state: 'completed' },
      { ...card, sharedSessionId: ids.profile },
      { ...card, libraryId: ids.activity },
    ]
    expect((await load()).labs.size).toBe(0)

    // Há quatro laboratórios com título igual. Só o ID da tentativa pessoal vale.
    const titles = new Map(intermediate.map((c) => [c.id, c.atividade]))
    const items = Array.from(titles, ([activityId, title]) => ({
      activityId,
      title,
    })) as ActivityCataloguePage['items']
    for (const index of [284, 285, 286, 288]) {
      const entry = intermediate[index]!
      attempts = [{ ...card, activityTitle: entry.atividade, activityId: entry.id }]
      const session = await connect(ids.library, items, new AbortController().signal)
      expect([...session.labs]).toEqual([[index, ids.attempt]])
    }
  } finally {
    globalThis.fetch = before
  }
})

test('uma falha transitória não fecha nem substitui o jogo', () => {
  const motivo = (code: string, status: number) =>
    impedimentoDoJogo(new ActivityRequestError(status, code, ''))
  expect(motivo('ACTIVITY_ACCESS_DENIED', 403)).toBe('fechado')
  expect(motivo('ACTIVITY_REVISION_WITHDRAWN', 410)).toBe('mudou')
  expect(motivo('ACTIVITY_REVISION_NOT_CURRENT', 409)).toBe('mudou')
  expect(motivo('ACTIVITY_ACCESS_UNAVAILABLE', 503)).toBeNull()
  expect(motivo('NETWORK', 0)).toBeNull()
  expect(motivo('ATTEMPT_VERSION_CONFLICT', 409)).toBeNull()
  expect(impedimentoDoJogo(new Error())).toBeNull()
})
