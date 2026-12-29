import { describe, expect, test } from 'bun:test'
import {
  PUBLICATION_WITHDRAWAL_PATH,
  PUBLICATION_WITHDRAWAL_TOKEN_HEADER,
} from '@sistemazero/core/multiplayer/publication-withdrawal'
import { createMultiplayerPublicationWithdrawalNotifier } from '../../src/infrastructure/gateways/multiplayer-publication-withdrawal.gateway'

// MP-25: o envio do aviso de publicação retirada ao Multiplayer, sem travar nem lançar.

const PLAY = '0f1e2d3c-4b5a-4968-8776-a5b4c3d2e1f0'
const TOKEN = 't'.repeat(48)

function recorder(status = 200) {
  const sent: { url: string; init: RequestInit }[] = []
  const fetch = (async (url: string | URL | Request, init?: RequestInit) => {
    sent.push({ url: String(url), init: init ?? {} })
    return new Response('{"rooms":1}', { status })
  }) as typeof globalThis.fetch
  return { sent, fetch }
}

describe('aviso de publicação retirada do Hub ao Multiplayer', () => {
  test('manda o playId e o estado novo na rota privada, com o token próprio', async () => {
    const { sent, fetch } = recorder()
    const notifier = createMultiplayerPublicationWithdrawalNotifier({
      url: 'http://multiplayer.interno:3019',
      token: TOKEN,
      fetch,
    })
    notifier.withdrawn({ playId: PLAY, status: 'hidden' })
    await Bun.sleep(20)
    expect(sent).toHaveLength(1)
    expect(sent[0]?.url).toBe(`http://multiplayer.interno:3019${PUBLICATION_WITHDRAWAL_PATH}`)
    expect(new Headers(sent[0]?.init.headers).get(PUBLICATION_WITHDRAWAL_TOKEN_HEADER)).toBe(TOKEN)
    expect(JSON.parse(String(sent[0]?.init.body))).toEqual({
      publicationId: PLAY,
      reason: 'hidden',
    })
  })

  test('sem endereço ou token, não manda nada', async () => {
    const { sent, fetch } = recorder()
    for (const target of [
      { url: undefined, token: TOKEN },
      { url: 'http://multiplayer.interno:3019', token: undefined },
    ])
      createMultiplayerPublicationWithdrawalNotifier({ ...target, fetch }).withdrawn({
        playId: PLAY,
        status: 'deleted',
      })
    await Bun.sleep(20)
    expect(sent).toEqual([])
  })

  test('o serviço fora do ar só vira registro; nada lança para quem mudou o post', async () => {
    const { fetch } = recorder(503)
    const warned: string[] = []
    const notifier = createMultiplayerPublicationWithdrawalNotifier({
      url: 'http://multiplayer.interno:3019',
      token: TOKEN,
      fetch,
      logger: { warn: (event) => warned.push(event) },
    })
    expect(() => notifier.withdrawn({ playId: PLAY, status: 'rejected' })).not.toThrow()
    await Bun.sleep(20)
    expect(warned).toEqual(['multiplayer.publication_withdrawal_failed'])
  })
})
