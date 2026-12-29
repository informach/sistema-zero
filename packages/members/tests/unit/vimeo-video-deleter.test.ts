import { expect, test } from 'bun:test'
import { createVimeoVideoDeleter } from '../../src/infrastructure/live/vimeo-video-deleter'

const TOKEN = 'vimeo-token-for-tests-0123456789'

function fakeFetch(status: number) {
  const calls: { url: string; method?: string; auth?: string | null }[] = []
  const impl = (async (url: string, init?: RequestInit) => {
    calls.push({
      url,
      method: init?.method,
      auth: new Headers(init?.headers).get('authorization'),
    })
    return new Response(null, { status })
  }) as unknown as typeof fetch
  return { impl, calls }
}

test('apaga o vídeo pela API do Vimeo com o token', async () => {
  const f = fakeFetch(204)
  await createVimeoVideoDeleter(TOKEN, f.impl).deleteVideo('123456')
  expect(f.calls).toEqual([
    { url: 'https://api.vimeo.com/videos/123456', method: 'DELETE', auth: `bearer ${TOKEN}` },
  ])
})

test('vídeo que já não existe conta como apagado', async () => {
  await createVimeoVideoDeleter(TOKEN, fakeFetch(404).impl).deleteVideo('123456')
})

test('recusa do Vimeo não é dada como apagada', async () => {
  await expect(
    createVimeoVideoDeleter(TOKEN, fakeFetch(403).impl).deleteVideo('1'),
  ).rejects.toThrow('(403)')
})

test('id torto nunca vira chamada', async () => {
  const f = fakeFetch(204)
  await expect(createVimeoVideoDeleter(TOKEN, f.impl).deleteVideo('../me')).rejects.toThrow()
  expect(f.calls).toHaveLength(0)
  expect(() => createVimeoVideoDeleter('curto')).toThrow()
})
