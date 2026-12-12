import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { createMembersSchoolProvisionalWorkGateway } from '../../src/infrastructure/gateways/members-school-provisional-work.gateway'

/** Revisão final da Escola: a leitura do trabalho do provisório no Members, pelo Auth. */
const profileId = randomUUID()
function gateway(
  admissionToken: string | undefined,
  reply: (url: string, init?: RequestInit) => Response,
) {
  const calls: { url: string; init?: RequestInit }[] = []
  const client = createMembersSchoolProvisionalWorkGateway({
    baseUrl: 'http://members.test/',
    admissionToken,
    timeoutMs: 1_000,
    fetchImpl: Object.assign(
      async (url: string | URL | Request, init?: RequestInit) => {
        calls.push({ url: String(url), init })
        return reply(String(url), init)
      },
      { preconnect() {} },
    ),
  })
  return { client, calls }
}
async function rejection(work: Promise<unknown>) {
  try {
    await work
    return null
  } catch (error) {
    return error
  }
}

test('sem a credencial dedicada, não pergunta e falha (nunca "sem trabalho")', async () => {
  const { client, calls } = gateway(undefined, () => Response.json({}))
  expect(await rejection(client.hasWork(profileId))).toBeInstanceOf(Error)
  expect(calls).toHaveLength(0)
})

test('pergunta pela rota privada com a credencial e devolve a resposta do mesmo perfil', async () => {
  for (const hasWork of [true, false]) {
    const { client, calls } = gateway('test-admission-token', (_url, init) =>
      Response.json({ ...JSON.parse(String(init?.body)), hasWork }),
    )
    expect(await client.hasWork(profileId)).toBe(hasWork)
    expect(calls[0]?.url).toBe(
      'http://members.test/members/internal/kids-journey/school-provisional-work',
    )
    expect(new Headers(calls[0]?.init?.headers).get('x-internal-token')).toBe(
      'test-admission-token',
    )
    expect(JSON.parse(String(calls[0]?.init?.body))).toEqual({
      purpose: 'school_provisional_work_v1',
      profileId,
    })
  }
})

test('resposta de outro perfil, torta ou com erro vira falha', async () => {
  const replies = [
    () =>
      Response.json({
        purpose: 'school_provisional_work_v1',
        profileId: randomUUID(),
        hasWork: false,
      }),
    () => Response.json({ purpose: 'school_provisional_work_v1', profileId }),
    () => Response.json({ purpose: 'school_provisional_work_v1', profileId, hasWork: 'nao' }),
    () => Response.json({ error: { code: 'SCHOOL_ACCESS_UNAVAILABLE' } }, { status: 503 }),
  ]
  for (const reply of replies) {
    const { client } = gateway('test-admission-token', reply)
    expect(await rejection(client.hasWork(profileId))).toBeInstanceOf(Error)
  }
})

test('um lote usa uma chamada e conserva os resultados de cada perfil na ordem pedida', async () => {
  const ids = [profileId, randomUUID(), randomUUID()]
  const { client, calls } = gateway('test-admission-token', (_url, init) => {
    const request = JSON.parse(String(init?.body))
    return Response.json({
      purpose: request.purpose,
      items: request.profileIds.map((id: string, index: number) => ({
        profileId: id,
        hasWork: index === 1,
      })),
    })
  })
  expect([...(await client.hasWorkBatch(ids))]).toEqual(ids.map((id, index) => [id, index === 1]))
  expect(calls.length).toBe(1)
  expect(calls[0]!.url).toBe(
    'http://members.test/members/internal/kids-journey/school-provisional-work/batch',
  )
  expect(JSON.parse(String(calls[0]!.init?.body))).toEqual({
    purpose: 'school_provisional_work_batch_v1',
    profileIds: ids,
  })
})

test('lote incompleto, repetido, trocado ou excessivo nunca vira ausência de trabalho', async () => {
  const ids = [profileId, randomUUID()]
  for (const entries of [
    [{ profileId: ids[0], hasWork: false }],
    [
      { profileId: ids[0], hasWork: false },
      { profileId: ids[0], hasWork: false },
    ],
    [
      { profileId: ids[1], hasWork: false },
      { profileId: ids[0], hasWork: false },
    ],
    [
      { profileId: ids[0], hasWork: false },
      { profileId: randomUUID(), hasWork: false },
    ],
  ]) {
    const { client } = gateway('test-admission-token', () =>
      Response.json({ purpose: 'school_provisional_work_batch_v1', items: entries }),
    )
    expect(await rejection(client.hasWorkBatch(ids))).toBeInstanceOf(Error)
  }
  const { client, calls } = gateway('test-admission-token', () => Response.json({}))
  for (const invalid of [
    [],
    [profileId, profileId],
    Array.from({ length: 51 }, () => randomUUID()),
  ])
    expect(await rejection(client.hasWorkBatch(invalid))).toBeInstanceOf(Error)
  expect(calls.length).toBe(0)
})
