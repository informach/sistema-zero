import { expect, test } from 'bun:test'
import { readKidsPlatformContext } from '../src/lib/platform-context-read'

test('consulta privada tem prazo de leitura essencial e não depende de XP', async () => {
  const result = await readKidsPlatformContext(async (path, options) => {
    expect(path).toBe('/members/kids/platform-context')
    expect(options.timeoutMs).toBe(5000)
    return { status: 200, body: { presentationBand: 'realizador', state: 'ready' } }
  })
  expect(result).toEqual({ presentationBand: 'realizador', state: 'ready' })
})
test('queda, recusa e resposta inválida conservam estado indisponível', async () => {
  for (const response of [
    { status: 503 },
    { status: 403 },
    { status: 200, body: { presentationBand: 'unknown', state: 'ready' } },
    { status: 200, body: { presentationBand: 'faisca' } },
  ])
    expect(await readKidsPlatformContext(async () => response)).toEqual({
      presentationBand: null,
      state: 'unavailable',
    })
  expect(
    await readKidsPlatformContext(async () => {
      throw new Error('timeout')
    }),
  ).toEqual({ presentationBand: null, state: 'unavailable' })
})
