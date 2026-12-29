import { describe, expect, test } from 'bun:test'
import {
  SUBJECT_PURGE_PATH,
  SUBJECT_PURGE_TOKEN_HEADER,
  type SubjectPurgeCommand,
  SubjectPurgeCommandSchema,
  SubjectPurgeUnavailable,
  sendSubjectPurge,
} from './subject-purge'

const ACCOUNT = '11111111-1111-4111-8111-111111111111'
const CHILD = '22222222-2222-4222-8222-222222222222'
const TOKEN = 't'.repeat(40)
const receipt = {
  subjects: 2,
  roomsClosed: 1,
  seatsRemoved: 0,
  invitationsRevoked: 3,
  erasure: 'done',
  secondSweepAfter: '2026-12-25T13:00:00.000Z',
}

async function failure(operation: Promise<unknown>) {
  try {
    await operation
  } catch (error) {
    return error
  }
  throw new Error('A exclusão deveria ter falhado.')
}

describe('exclusão no Multiplayer (MP-55)', () => {
  test('o pedido sem conta e sem perfil, com campo a mais ou com perfis demais é recusado', () => {
    expect(
      SubjectPurgeCommandSchema.safeParse({
        accountId: null,
        profileIds: [],
        source: 'account_purge',
      }).success,
    ).toBe(false)
    expect(
      SubjectPurgeCommandSchema.safeParse({
        accountId: ACCOUNT,
        profileIds: [],
        source: 'account_purge',
        extra: true,
      }).success,
    ).toBe(false)
    expect(
      SubjectPurgeCommandSchema.safeParse({
        accountId: ACCOUNT,
        profileIds: Array.from({ length: 51 }, () => CHILD),
        source: 'account_purge',
      }).success,
    ).toBe(false)
    expect(
      SubjectPurgeCommandSchema.safeParse({
        accountId: ACCOUNT,
        profileIds: [],
        source: 'outra',
      }).success,
    ).toBe(false)
  })

  test('sem URL o ambiente não tem Multiplayer: nada é chamado', async () => {
    let called = false
    const result = await sendSubjectPurge(
      { url: undefined, token: TOKEN },
      { accountId: ACCOUNT, profileIds: [], source: 'account_purge' },
      {
        fetch: (async () => {
          called = true
          return new Response(null)
        }) as unknown as typeof fetch,
      },
    )
    expect(result).toBeNull()
    expect(called).toBe(false)
  })

  test('URL sem token, resposta diferente de 200, recibo fora do formato e rede caída sobem', async () => {
    const command: SubjectPurgeCommand = {
      accountId: ACCOUNT,
      profileIds: [CHILD],
      source: 'account_purge',
    }
    expect(
      (await failure(
        sendSubjectPurge({ url: 'http://mp.test', token: undefined }, command),
      )) instanceof SubjectPurgeUnavailable,
    ).toBe(true)
    for (const reply of [
      new Response('{}', { status: 503 }),
      new Response(JSON.stringify({ ...receipt, erasure: 'talvez' }), { status: 200 }),
      new Response('não é json', { status: 200 }),
    ]) {
      const error = await failure(
        sendSubjectPurge({ url: 'http://mp.test', token: TOKEN }, command, {
          fetch: (async () => reply) as unknown as typeof fetch,
        }),
      )
      expect(error instanceof SubjectPurgeUnavailable).toBe(true)
    }
    const offline = await failure(
      sendSubjectPurge({ url: 'http://mp.test', token: TOKEN }, command, {
        fetch: (async () => {
          throw new TypeError('rede')
        }) as unknown as typeof fetch,
      }),
    )
    expect(offline instanceof SubjectPurgeUnavailable).toBe(true)
  })

  test('manda o pedido estrito com o token próprio e devolve o recibo', async () => {
    let seen: { url: string; headers: Headers; body: unknown } | undefined
    const result = await sendSubjectPurge(
      { url: 'http://mp.test/qualquer', token: TOKEN },
      { accountId: ACCOUNT, profileIds: [CHILD], source: 'adult_removal' },
      {
        fetch: (async (url: URL, init: RequestInit) => {
          seen = {
            url: url.toString(),
            headers: new Headers(init.headers),
            body: JSON.parse(String(init.body)),
          }
          return new Response(JSON.stringify(receipt), { status: 200 })
        }) as unknown as typeof fetch,
      },
    )
    expect(result).toEqual(receipt as typeof result)
    expect(seen?.url).toBe(`http://mp.test${SUBJECT_PURGE_PATH}`)
    expect(seen?.headers.get(SUBJECT_PURGE_TOKEN_HEADER)).toBe(TOKEN)
    expect(seen?.headers.has('authorization')).toBe(false)
    expect(seen?.body).toEqual({
      accountId: ACCOUNT,
      profileIds: [CHILD],
      source: 'adult_removal',
    })
  })
})
