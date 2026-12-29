import { expect, mock, test } from 'bun:test'
import { STUDIO_ESSENTIAL_PACKAGES } from '@sistemazero/studio/essential-packages'

const courseBlocks = ['sz_g2d_create_ship']
const reads: unknown[] = []
mock.module('server-only', () => ({}))
mock.module('@/server/members', () => ({
  checkStudioAccessReadonly: async () => ({
    status: 200,
    body: { access: { 'estudio-completo': true } },
  }),
  getStudioUnlocksReadonly: async (options?: { source: 'course' }) => {
    reads.push(options)
    return {
      status: 200,
      body: {
        blocks:
          options?.source === 'course'
            ? courseBlocks
            : [...STUDIO_ESSENTIAL_PACKAGES.construtor.blocks, ...courseBlocks],
      },
    }
  },
}))

const { GET } = await import('../../src/app/api/members/studio-unlock-drawers/route')

test('a leitura de celebração pede a origem curso e não anuncia os essenciais do acervo', async () => {
  const response = await GET()
  expect(response.status).toBe(200)
  const body = (await response.json()) as { drawers: { blockIds: string[] }[] }
  expect(reads).toEqual([{ source: 'course' }])
  expect(body.drawers.flatMap((drawer) => drawer.blockIds)).toEqual(courseBlocks)
})
