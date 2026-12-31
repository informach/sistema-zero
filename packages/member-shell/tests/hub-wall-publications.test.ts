import { expect, test } from 'bun:test'
import type { HubThreadPage } from '../src/lib/types'
import { createWallListing } from '../src/server/wall-publications'

function page(ids: string[]) {
  return {
    items: ids.map((playId) => ({ playId, isShowcase: true })),
    audienceBand: 'inventor',
    hasMore: true,
    nextCursor: 'next',
    challengeTotal: ids.length,
  } as HubThreadPage
}

test('o Mural retira só os jogos desligados e preserva a faixa e a paginação', async () => {
  const input = page(['ativo', 'desligado', 'sem histórico', 'pendente', 'topico'])
  input.items[3]!.pending = true
  input.items[4]!.isShowcase = false
  const calls: string[] = []
  const list = createWallListing(async (id) => {
    calls.push(id)
    return id === 'desligado'
  })
  const result = await list(input)
  expect(calls).toEqual(['ativo', 'desligado', 'sem histórico'])
  expect(result.items.map((v) => v.playId)).toEqual([
    'ativo',
    'sem histórico',
    'pendente',
    'topico',
  ])
  expect(result).toMatchObject({
    audienceBand: 'inventor',
    hasMore: true,
    nextCursor: 'next',
    challengeTotal: 4,
  })
  expect(input.items).toHaveLength(5)
})

test('o estado do link é conferido de novo após reativação e falha transitória', async () => {
  let attempt = 0
  const list = createWallListing(async () => {
    attempt++
    if (attempt === 1) throw Error('tempo')
    return attempt === 2
  })
  const input = page(['a'])
  expect((await list(input)).items).toHaveLength(1)
  expect((await list(input)).items).toHaveLength(0)
  expect((await list(input)).items).toHaveLength(1)
})

test('as consultas simultâneas dividem só a leitura do mesmo link e limitam a concorrência', async () => {
  let calls = 0,
    active = 0,
    peak = 0
  const list = createWallListing(async (id) => {
    calls++
    peak = Math.max(peak, ++active)
    await Bun.sleep(4)
    active--
    return id === '1'
  })
  const input = page(['1', '1', '2', '3', '4', '5', '6'])
  const [a, b] = await Promise.all([list(input), list(page(['1']))])
  expect(a.items).toHaveLength(5)
  expect(b.items).toHaveLength(0)
  expect(calls).toBe(6)
  expect(peak).toBe(4)
})
