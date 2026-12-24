import { describe, expect, test } from 'bun:test'
import { PROFILE_REVOCATION_TOKEN_HEADER } from './profile-revocation'
import {
  PUBLICATION_WITHDRAWAL_PATH,
  PublicationWithdrawalSchema,
  sendPublicationWithdrawal,
} from './publication-withdrawal'

const PUBLICATION = '0f1e2d3c-4b5a-4968-8776-a5b4c3d2e1f0'

describe('aviso de publicação retirada (MP-25)', () => {
  test('o contrato só leva a publicação e o motivo', () => {
    expect(
      PublicationWithdrawalSchema.safeParse({ publicationId: PUBLICATION, reason: 'moderated' })
        .success,
    ).toBe(true)
    for (const extra of [
      { publicationId: PUBLICATION, reason: 'moderated', authorId: PUBLICATION },
      { publicationId: 'post-1', reason: 'moderated' },
      { publicationId: PUBLICATION, reason: 'outro' },
      { publicationId: PUBLICATION },
    ])
      expect(PublicationWithdrawalSchema.safeParse(extra).success).toBe(false)
  })

  test('manda com o token próprio do aviso, na rota privada, e só conta 200 como entregue', async () => {
    const sent: { url: string; init: RequestInit }[] = []
    const fake = (status: number) =>
      (async (url: URL | RequestInfo, init?: RequestInit) => {
        sent.push({ url: String(url), init: init ?? {} })
        return new Response('{"rooms":1}', { status })
      }) as typeof fetch
    const target = { url: 'http://multiplayer.interno:3019', token: 't'.repeat(48) }
    const notice = { publicationId: PUBLICATION, reason: 'removed' as const }
    expect(await sendPublicationWithdrawal(target, notice, { fetch: fake(200) })).toBe(true)
    expect(sent[0]?.url).toBe(`http://multiplayer.interno:3019${PUBLICATION_WITHDRAWAL_PATH}`)
    expect(new Headers(sent[0]?.init.headers).get(PROFILE_REVOCATION_TOKEN_HEADER)).toBe(
      target.token,
    )
    expect(JSON.parse(String(sent[0]?.init.body))).toEqual(notice)
    expect(await sendPublicationWithdrawal(target, notice, { fetch: fake(503) })).toBe(false)
  })

  test('sem destino, com aviso fora do contrato ou com a rede fora: não manda e não lança', async () => {
    const boom = (async () => {
      throw new Error('rede fora')
    }) as unknown as typeof fetch
    const notice = { publicationId: PUBLICATION, reason: 'moderated' as const }
    expect(await sendPublicationWithdrawal({ url: undefined, token: 'x' }, notice)).toBe(false)
    expect(await sendPublicationWithdrawal({ url: 'http://mp', token: undefined }, notice)).toBe(
      false,
    )
    expect(
      await sendPublicationWithdrawal({ url: 'http://mp', token: 'x' }, notice, { fetch: boom }),
    ).toBe(false)
    expect(
      await sendPublicationWithdrawal(
        { url: 'http://mp', token: 'x' },
        { publicationId: 'nada', reason: 'moderated' },
        { fetch: boom },
      ),
    ).toBe(false)
  })
})
