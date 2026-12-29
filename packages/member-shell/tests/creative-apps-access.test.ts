import { expect, mock, test } from 'bun:test'
import type { CreatorCapability } from '@sistemazero/core/creator-tools'
import { learnerToolsFixture, staffToolsFixture } from './fixtures/learner-tools'

mock.module('server-only', () => ({}))
const { readKidsCapabilities } = await import('../src/server/creative-apps-access')

function members(result: { status: number; body?: unknown }) {
  return { getGamification: async () => result } as unknown as Parameters<
    typeof readKidsCapabilities
  >[0]
}

test('creative handlers use the band tools independently of learner rank', async () => {
  expect(
    await readKidsCapabilities(
      members({
        status: 200,
        body: {
          level: { slug: 'noob' },
          tools: learnerToolsFixture(['ai', 'pensa']),
        },
      }),
      ['ai', 'pensa'],
    ),
  ).toBe('allowed')
  expect(
    await readKidsCapabilities(
      members({
        status: 200,
        body: {
          level: { slug: 'god' },
          tools: learnerToolsFixture([]),
        },
      }),
      ['ai'],
    ),
  ).toBe('locked')
  expect(
    await readKidsCapabilities(
      members({
        status: 200,
        body: {
          tools: learnerToolsFixture(['ai']),
        },
      }),
      ['ai', 'pensa'],
    ),
  ).toBe('locked')
})

test('policy failure or missing metadata is unavailable, never an empty earned rank or role bypass', async () => {
  for (const response of [
    { status: 503 },
    { status: 200, body: { level: { slug: 'god' }, role: 'staff' } },
    { status: 200, body: { tools: { ...learnerToolsFixture(['ai']), capabilities: ['magia'] } } },
    { status: 200, body: { tools: { ...learnerToolsFixture(['ai']), catalog: undefined } } },
    // A Jornada antiga não vale mais como fonte das ferramentas.
    { status: 200, body: { kidsJourney: { earned: { level: 'god', capabilities: ['ai'] } } } },
  ]) {
    expect(await readKidsCapabilities(members(response), ['ai'])).toBe('unavailable')
  }
  expect(
    await readKidsCapabilities(
      {
        getGamification: async () => {
          throw new Error('offline')
        },
      },
      ['ai'],
    ),
  ).toBe('unavailable')
})

test('required capabilities are captured before waiting for Members', async () => {
  const required: CreatorCapability[] = ['ai', 'pensa']
  let release!: () => void
  const barrier = new Promise<void>((resolve) => {
    release = resolve
  })
  const source = members({ status: 200, body: { tools: learnerToolsFixture([]) } })
  const result = readKidsCapabilities(
    {
      getGamification: async () => {
        await barrier
        return source.getGamification()
      },
    },
    required,
  )
  required.splice(0)
  release()
  expect(await result).toBe('locked')
})

test('a chave dos pais fecha o que pede IA, sem mexer no resto (Famílias e Escolas, lote 2)', async () => {
  const body = (aiChat: boolean) => ({
    tools: learnerToolsFixture(['ai', 'pensa', 'studio']),
    parentControls: { aiChat },
  })
  expect(await readKidsCapabilities(members({ status: 200, body: body(false) }), ['ai'])).toBe(
    'locked',
  )
  expect(
    await readKidsCapabilities(members({ status: 200, body: body(false) }), ['pensa', 'ai']),
  ).toBe('locked')
  expect(await readKidsCapabilities(members({ status: 200, body: body(false) }), ['studio'])).toBe(
    'allowed',
  )
  expect(await readKidsCapabilities(members({ status: 200, body: body(true) }), ['ai'])).toBe(
    'allowed',
  )
})

test('a pré-visualização da equipe não passa por cima da chave dos pais', async () => {
  const body = { tools: staffToolsFixture(), parentControls: { aiChat: false } }
  expect(await readKidsCapabilities(members({ status: 200, body }), ['pensa', 'ai'])).toBe('locked')
  expect(await readKidsCapabilities(members({ status: 200, body }), ['studio', 'pro'])).toBe(
    'allowed',
  )
})
