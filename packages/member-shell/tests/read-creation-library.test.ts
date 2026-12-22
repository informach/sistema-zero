import { expect, test } from 'bun:test'
import { readLibrary } from '../src/components/creator/read-creation-library'
import { restoreLibrary } from '../src/components/creator/restore-creation-library'

const account = {
  viewerId: 'kid-a',
  audience: 'kids',
  source: 'canonical_subject',
  causal: true,
} as const
for (const tool of ['pinta', 'molda'] as const) {
  test(`${tool}: direto no Estúdio, a gaveta espera a conta e relê o namespace do perfil`, async () => {
    const signal = new AbortController().signal
    let local: string[] = []
    const result = await readLibrary(
      async () => local,
      account,
      tool,
      'kid-a',
      signal,
      async (...args) => {
        expect(args).toEqual([account, tool, 'kid-a', signal])
        local = ['gato']
      },
    )
    expect(result).toEqual(['gato'])
  })
  test(`${tool}: não troca a conta ou o perfil do armazenamento`, async () => {
    await expect(
      restoreLibrary(account, tool, 'kid-b', new AbortController().signal),
    ).rejects.toThrow('A conta mudou')
    await expect(
      restoreLibrary(account, tool, 'adult:kid-a', new AbortController().signal),
    ).rejects.toThrow('A conta mudou')
  })
}
test('sem conta ou com itens no aparelho, não abre outro espelho', async () => {
  const signal = new AbortController().signal
  const fail = async () => {
    throw Error('não deveria consultar')
  }
  expect(await readLibrary(async () => [], null, 'molda', '', signal, fail)).toEqual([])
  expect(await readLibrary(async () => ['gato'], account, 'pinta', 'kid-a', signal, fail)).toEqual([
    'gato',
  ])
})
test('trocar de perfil no meio da leitura cancela a resposta anterior', async () => {
  const controller = new AbortController()
  let reads = 0
  await expect(
    readLibrary(
      async () => {
        reads++
        return []
      },
      account,
      'pinta',
      'kid-a',
      controller.signal,
      async () => controller.abort(),
    ),
  ).rejects.toThrow()
  expect(reads).toBe(1)
})
