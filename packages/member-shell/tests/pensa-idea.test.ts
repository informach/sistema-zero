import { afterEach, describe, expect, test } from 'bun:test'
import { type PensaBoardDocument, pensaBoardNode } from '@sistemazero/core/pensa'
import {
  loadPensaIdeaStory,
  pensaIdeaBoardPath,
  pensaIdeaMatchesProject,
  pensaIdeaStudioPath,
  resolvePensaIdeaBoard,
} from '../src/lib/pensa-idea'

/**
 * A ponte do Pensa Faísca com o Estúdio: o endereço do projeto da ideia e a leitura do quadro
 * (15/12/2026). O quadro é a verdade: o Estúdio relê a história, nada viaja no endereço.
 */
const BOARD_ID = '0f8fad5b-d9cb-469f-a165-70867728950e'
const PROJECT_ID = 'ideia-0f8fad5bd9cb469fa16570867728950e'

const fetchOriginal = globalThis.fetch
afterEach(() => {
  globalThis.fetch = fetchOriginal
})

function faiscaBoard(): PensaBoardDocument {
  const slots = ['quem', 'onde', 'primeiro', 'depois', 'final']
  const groups = slots.map((slot, index) => ({
    ...pensaBoardNode('group', 40 + index * 100, 40),
    text: slot,
    labels: [`faisca:${slot}`],
  }))
  const fill: Record<string, string[]> = {
    quem: ['figura:sapo'],
    onde: ['figura:lagoa'],
    primeiro: ['acao:pular'],
  }
  const items = slots.flatMap((slot, index) => {
    const labels = fill[slot]
    if (!labels) return []
    return [
      {
        ...pensaBoardNode('text', 60 + index * 100, 80),
        text: 'Meu sapo Tito',
        labels,
        groupId: groups[index]?.id,
      },
    ]
  })
  return {
    version: 1,
    title: 'O sapo',
    nodes: [...groups, ...items],
    links: [],
  } as PensaBoardDocument
}

function view(id: string, document: unknown) {
  return { id, revision: 3, updatedAt: '2026-12-15T10:00:00.000Z', document }
}

function answer(status: number, body: unknown) {
  const calls: { url: string; init?: RequestInit }[] = []
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    calls.push({ url: String(input), ...(init ? { init } : {}) })
    return new Response(JSON.stringify(body), { status })
  }) as unknown as typeof fetch
  return calls
}

describe('os endereços da ideia', () => {
  test('o Estúdio abre o projeto da ideia do quadro', () => {
    expect(pensaIdeaStudioPath(BOARD_ID)).toBe(`/estudio?projeto=${PROJECT_ID}&ideia=${BOARD_ID}`)
    expect(pensaIdeaBoardPath(BOARD_ID)).toBe(`/pensa?quadro=${BOARD_ID}`)
  })

  test('o ?ideia= só vale para o projeto daquele quadro', () => {
    expect(pensaIdeaMatchesProject(BOARD_ID, PROJECT_ID)).toBe(true)
    expect(pensaIdeaMatchesProject(BOARD_ID, 'ideia-00000000000000000000000000000000')).toBe(false)
    expect(pensaIdeaMatchesProject(BOARD_ID, `pensa-${PROJECT_ID.slice(6)}`)).toBe(false)
    expect(pensaIdeaMatchesProject('nao-e-quadro', PROJECT_ID)).toBe(false)
    expect(pensaIdeaMatchesProject(null, PROJECT_ID)).toBe(false)
    expect(pensaIdeaMatchesProject(BOARD_ID, null)).toBe(false)
  })
})

test('a galeria da Faísca recupera o mesmo quadro sem depender do link original', () => {
  expect(resolvePensaIdeaBoard(PROJECT_ID, null, true)).toBe(BOARD_ID)
  expect(resolvePensaIdeaBoard(PROJECT_ID, BOARD_ID, false)).toBe(BOARD_ID)
  expect(resolvePensaIdeaBoard(PROJECT_ID, null, false)).toBeNull()
  expect(resolvePensaIdeaBoard(PROJECT_ID, BOARD_ID.replace('0', '1'), true)).toBeNull()
  expect(resolvePensaIdeaBoard(`${PROJECT_ID}-copia`, null, true)).toBeNull()
  expect(resolvePensaIdeaBoard(PROJECT_ID.replace('ideia-', 'pensa-'), null, true)).toBeNull()
  expect(resolvePensaIdeaBoard(null, BOARD_ID, true)).toBeNull()
})

describe('loadPensaIdeaStory', () => {
  test('lê a história do quadro, sem o texto da criança', async () => {
    const calls = answer(200, view(BOARD_ID, faiscaBoard()))
    const story = await loadPensaIdeaStory(BOARD_ID, 'viewer-1')
    expect(story?.titulo).toBe('O sapo')
    expect(story?.quem).toBe('sapo')
    expect(story?.onde).toBe('lagoa')
    expect(story?.passos[0]).toEqual({ lugar: 'primeiro', acao: 'pular', figura: null })
    expect(JSON.stringify(story)).not.toContain('Tito')
    expect(calls).toHaveLength(1)
    expect(calls[0]?.url).toBe(`/api/pensa/boards/${BOARD_ID}`)
    expect(calls[0]?.init?.cache).toBe('no-store')
    expect(new Headers(calls[0]?.init?.headers).get('x-sz-viewer')).toBe('viewer-1')
  })

  test('quadro que não chegou, de outro id ou fora do jeito da Faísca: sem faixa', async () => {
    answer(404, { error: { code: 'NOT_FOUND', message: 'x' } })
    expect(await loadPensaIdeaStory(BOARD_ID, 'viewer-1')).toBeNull()

    answer(200, view('a1b2c3d4-0000-4000-8000-000000000000', faiscaBoard()))
    expect(await loadPensaIdeaStory(BOARD_ID, 'viewer-1')).toBeNull()

    answer(200, { not: 'a board' })
    expect(await loadPensaIdeaStory(BOARD_ID, 'viewer-1')).toBeNull()

    const free = { version: 1, title: 'Livre', nodes: [pensaBoardNode('text', 10, 10)], links: [] }
    answer(200, view(BOARD_ID, free))
    expect(await loadPensaIdeaStory(BOARD_ID, 'viewer-1')).toBeNull()
  })

  test('servidor fora do ar ou ocupado: lança, para o Estúdio mostrar "Tentar de novo"', async () => {
    answer(503, { error: { code: 'SERVICE_UNAVAILABLE', message: 'x' } })
    await expect(loadPensaIdeaStory(BOARD_ID, 'viewer-1')).rejects.toThrow('PENSA_IDEA_UNAVAILABLE')
    answer(429, { error: { code: 'RATE_LIMITED', message: 'x' } })
    await expect(loadPensaIdeaStory(BOARD_ID, 'viewer-1')).rejects.toThrow('PENSA_IDEA_UNAVAILABLE')
    answer(403, { error: { code: 'FORBIDDEN', message: 'x' } })
    expect(await loadPensaIdeaStory(BOARD_ID, 'viewer-1')).toBeNull()
  })
})
