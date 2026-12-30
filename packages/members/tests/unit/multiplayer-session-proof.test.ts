import { describe, expect, test } from 'bun:test'
import { SUBJECT_STANDING_PATH } from '@sistemazero/core/multiplayer/subject-standing'
import type { Env } from '../../src/infrastructure/config/env'
import { multiplayerSessionProof } from '../../src/multiplayer-session-proof.composition'

const ACCOUNT = '22222222-2222-4222-a222-222222222222'
const PROFILE = '33333333-3333-4333-a333-333333333333'
const TOKEN = 'a'.repeat(40)
const NOW = new Date('2027-01-10T00:00:00.000Z')
const env = { AUTH_BASE_URL: 'http://auth.internal', AUTH_INTERNAL_TOKEN: TOKEN } as Env
const author = { accountId: ACCOUNT, profileId: PROFILE, audience: 'kids' } as const

function auth(reply: (body: unknown) => { status: number; body: unknown }) {
  const seen: { url: string; headers: Headers; body: unknown }[] = []
  const fetchImpl = async (url: URL, init: RequestInit) => {
    const body = JSON.parse(String(init.body))
    seen.push({ url: url.toString(), headers: new Headers(init.headers), body })
    const answer = reply(body)
    return new Response(JSON.stringify(answer.body), {
      status: answer.status,
      headers: { 'content-type': 'application/json' },
    })
  }
  return { proof: multiplayerSessionProof(env, () => NOW, fetchImpl), seen }
}

test('papel atual pela rota interna do Auth, só da conta pedida e sem reaproveitar a resposta', async () => {
  let active = true
  const { proof, seen } = auth(() => ({
    status: 200,
    body: [{ id: ACCOUNT, active, name: 'Equipe' }],
  }))
  expect(await proof.activeTeam(ACCOUNT)).toBe(true)
  active = false
  expect(await proof.activeTeam(ACCOUNT)).toBe(false)
  expect(seen).toHaveLength(2)
  expect(seen[0]?.url).toBe('http://auth.internal/auth/internal/staff-directory')
  expect(seen[0]?.body).toEqual({ ids: [ACCOUNT] })
  expect(seen[0]?.headers.get('x-internal-token')).toBe(TOKEN)
  for (const body of [[], [{ id: PROFILE, active: true }]])
    expect(await auth(() => ({ status: 200, body })).proof.activeTeam(ACCOUNT)).toBe(false)
  for (const reply of [
    { status: 200, body: [{ id: ACCOUNT, active: 'true' }] },
    { status: 503, body: null },
  ])
    await expect(auth(() => reply).proof.activeTeam(ACCOUNT)).rejects.toThrow()
})

describe('a condição do autor da sala no Auth (Multiplayer 5.5)', () => {
  test('pergunta pela rota privada, com o token interno, e lê ativo ou não', async () => {
    for (const [state, expected] of [
      ['active', true],
      ['inactive', false],
    ] as const) {
      const { proof, seen } = auth((request) => ({
        status: 200,
        body: { request, state, checkedAt: NOW.toISOString() },
      }))
      expect(await proof.standing(author)).toBe(expected)
      expect(seen[0]?.url).toBe(`http://auth.internal${SUBJECT_STANDING_PATH}`)
      expect(seen[0]?.headers.get('x-internal-token')).toBe(TOKEN)
      expect(seen[0]?.body).toEqual(author)
    }
  })

  test('resposta de outro pedido, fora do formato ou com erro não vira resposta', async () => {
    const replies = [
      () => ({
        status: 200,
        body: {
          request: { ...author, profileId: ACCOUNT },
          state: 'active',
          checkedAt: NOW.toISOString(),
        },
      }),
      (request: unknown) => ({ status: 200, body: { request, state: 'talvez' } }),
      () => ({ status: 503, body: {} }),
    ]
    for (const reply of replies) {
      const { proof } = auth(reply)
      await expect(proof.standing(author)).rejects.toThrow()
    }
  })

  test('sem o Auth configurado, a prova lança (a sala segue só até o prazo que tem)', async () => {
    const proof = multiplayerSessionProof({} as Env, () => NOW)
    await expect(proof.standing(author)).rejects.toThrow()
    await expect(
      proof.sessions.study({ accountId: ACCOUNT, profileId: PROFILE, sessionId: PROFILE }),
    ).rejects.toThrow()
  })
})

describe('a sessão do convidado gratuito no Auth (Multiplayer 5.4)', () => {
  const GUEST = '66666666-6666-4666-a666-666666666666'
  const SESSION = '55555555-5555-4555-a555-555555555555'
  const ask = { accountId: ACCOUNT, guestId: GUEST, sessionId: SESSION }

  test('pergunta pela rota privada da prova e lê válida ou não', async () => {
    for (const valid of [true, false]) {
      const { proof, seen } = auth((request) => ({
        status: 200,
        body: { request, valid, checkedAt: NOW.toISOString() },
      }))
      expect(await proof.guestSession(ask)).toBe(valid)
      expect(seen[0]?.url).toBe('http://auth.internal/auth/internal/multiplayer/guest-session')
      expect(seen[0]?.headers.get('x-internal-token')).toBe(TOKEN)
    }
  })

  test('resposta de outro pedido, fora do formato ou com erro lança (nunca vira válida)', async () => {
    for (const reply of [
      () => ({
        status: 200,
        body: { request: { ...ask, guestId: ACCOUNT }, valid: true, checkedAt: NOW.toISOString() },
      }),
      (request: unknown) => ({ status: 200, body: { request, valid: 'sim' } }),
      () => ({ status: 503, body: {} }),
    ]) {
      const { proof } = auth(reply)
      await expect(proof.guestSession(ask)).rejects.toThrow()
    }
  })
})

test('a prévia exige titularidade atual, sem a opção de outro adulto da família', async () => {
  let valid = true
  const { proof, seen } = auth(() => ({ status: 200, body: { valid, name: 'Teste' } }))
  expect(await proof.ownsProfile(ACCOUNT, PROFILE)).toBe(true)
  valid = false
  expect(await proof.ownsProfile(ACCOUNT, PROFILE)).toBe(false)
  expect(seen).toHaveLength(2)
  expect(seen[0]?.url).toBe('http://auth.internal/auth/internal/profiles/ownership')
  expect(seen[0]?.body).toEqual({ accountId: ACCOUNT, profileId: PROFILE })
  await expect(
    auth(() => ({ status: 200, body: { valid: 'false' } })).proof.ownsProfile(ACCOUNT, PROFILE),
  ).rejects.toThrow()
})
