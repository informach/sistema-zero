import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { activityLibraryCommercialIdentityText } from '@sistemazero/core/activity-library'
import { sha256Hex } from '@sistemazero/core/security'
import { FamilyLibrarySourceUnavailableError } from '../src/domain/pricing/family-library-source.errors'
import { MembersLibraryDirectoryHttpClient } from '../src/infrastructure/gateways/members-library-directory.client'

function fixture() {
  const base = Date.parse('2027-01-10T15:00:00Z'),
    libraryId = randomUUID(),
    identity = { libraryId, slug: 'matematica', title: 'Matemática', metadataVersion: 3 },
    query = { by: 'id' as const, values: [libraryId] },
    reply = {
      request: query,
      entries: [
        {
          lookupKey: libraryId,
          sellable: true,
          library: {
            ...identity,
            fingerprint: sha256Hex(activityLibraryCommercialIdentityText(identity)),
          },
        },
      ],
      checkedAt: new Date(base).toISOString(),
      validUntil: new Date(base + 2000).toISOString(),
    },
    calls: { url: string; init: RequestInit }[] = [],
    state: { now: number; reply: unknown; elapsed: number; unavailable: boolean } = {
      now: base,
      reply,
      elapsed: 0,
      unavailable: false,
    },
    client = new MembersLibraryDirectoryHttpClient(
      {
        baseUrl: 'http://members.internal:3010',
        internalToken: 'fixture-members-commercial-token',
      },
      () => new Date(state.now),
      async (url, init) => {
        calls.push({ url, init })
        state.now += state.elapsed
        if (state.unavailable) throw new Error('PRIVATE SQL parameters + fixture-token')
        return Response.json(state.reply)
      },
    )
  return { base, query, reply, state, calls, client }
}
const failure = (work: Promise<unknown>) =>
  work.then(
    () => null,
    (error: unknown) => error,
  )
test('consulta privada conserva seleção, token e identidade publicada sem promover o fato a licença', async () => {
  const f = fixture(),
    result = await f.client.read(f.query)
  expect(f.calls).toHaveLength(1)
  expect(f.calls[0]?.url).toBe(
    'http://members.internal:3010/members/internal/activity-libraries/commercial-directory',
  )
  expect(f.calls[0]?.init).toMatchObject({
    method: 'POST',
    redirect: 'error',
    body: JSON.stringify(f.query),
    headers: { 'x-internal-token': 'fixture-members-commercial-token', 'x-consumer-id': 'catalog' },
  })
  expect(result.answer).toEqual(f.reply)
  expect(Object.isFrozen(result.answer.entries)).toBe(true)
  expect(result.assertCurrent()).toBe(f.base)
  expect(result.deadline).toBe(f.base + 2000)
  f.state.now = f.base + 2000
  expect(() => result.assertCurrent()).toThrow(FamilyLibrarySourceUnavailableError)
  f.state.now = f.base
  expect(() => result.assertCurrent()).toThrow(FamilyLibrarySourceUnavailableError)
})
test('prazo privado conserva o início do RPC mesmo quando o produtor começa sua janela depois', async () => {
  const f = fixture()
  f.state.elapsed = 500
  f.state.reply = {
    ...f.reply,
    checkedAt: new Date(f.base + 500).toISOString(),
    validUntil: new Date(f.base + 2500).toISOString(),
  }
  const proof = await f.client.read(f.query)
  expect(proof.deadline).toBe(f.base + 2000)
  expect(Reflect.set(proof, 'deadline', f.base + 2500)).toBe(false)
  f.state.now = f.base + 2000
  expect(() => proof.assertCurrent()).toThrow(FamilyLibrarySourceUnavailableError)
})
test('ausência explicitamente medida é diferente de queda, echo inválido, digest divergente ou fonte vencida', async () => {
  const known = fixture()
  known.state.reply = {
    ...known.reply,
    entries: known.reply.entries.map((entry) => ({ ...entry, library: null, sellable: false })),
  }
  expect((await known.client.read(known.query)).answer.entries[0]?.library).toBeNull()
  for (const invalid of [
    'echo',
    'missing',
    'digest',
    'future',
    'expired',
    'slow',
    'private_error',
  ] as const) {
    const f = fixture()
    if (invalid === 'echo')
      f.state.reply = { ...f.reply, request: { ...f.query, values: [randomUUID()] } }
    if (invalid === 'missing') f.state.reply = { ...f.reply, entries: [] }
    if (invalid === 'digest')
      f.state.reply = {
        ...f.reply,
        entries: f.reply.entries.map((entry) => ({
          ...entry,
          library: { ...entry.library, fingerprint: 'f'.repeat(64) },
        })),
      }
    if (invalid === 'future')
      f.state.reply = { ...f.reply, checkedAt: new Date(f.base + 1).toISOString() }
    if (invalid === 'expired')
      f.state.reply = {
        ...f.reply,
        checkedAt: new Date(f.base - 2000).toISOString(),
        validUntil: new Date(f.base).toISOString(),
      }
    if (invalid === 'slow') f.state.elapsed = 2000
    if (invalid === 'private_error') f.state.unavailable = true
    const error = await failure(f.client.read(f.query))
    expect(error).toBeInstanceOf(FamilyLibrarySourceUnavailableError)
    expect(String(error)).not.toContain('PRIVATE')
    expect(String(error)).not.toContain('fixture-token')
  }
})
test('falta de configuração não chama rede nem inventa biblioteca inexistente', async () => {
  const f = fixture()
  let calls = 0
  const client = new MembersLibraryDirectoryHttpClient(
    {},
    () => new Date(f.base),
    async () => {
      calls++
      return Response.json(f.reply)
    },
  )
  expect(await failure(client.read(f.query))).toBeInstanceOf(FamilyLibrarySourceUnavailableError)
  expect(calls).toBe(0)
})

test('busca privada ecoa página e nomes sem converter metadados em preço ou capacidade', async () => {
  const f = fixture(),
    library = f.reply.entries[0]?.library,
    request = { query: 'Matemática', limit: 20 }
  if (!library) throw new Error('Fixture incompleta.')
  const metadata = {
    libraryId: library.libraryId,
    slug: library.slug,
    title: library.title,
    metadataVersion: library.metadataVersion,
  }
  const expected = { request, libraries: [metadata], nextLibraryId: null }
  f.state.reply = expected
  expect(await f.client.search(request)).toEqual(expected)
  expect(f.calls[0]?.url).toBe(
    'http://members.internal:3010/members/internal/activity-libraries/commercial-search',
  )
  expect(f.calls[0]?.init).toMatchObject({
    method: 'POST',
    redirect: 'error',
    body: JSON.stringify(request),
    headers: { 'x-consumer-id': 'catalog', 'x-internal-token': 'fixture-members-commercial-token' },
  })
})
test('página trocada, fonte lenta e erro privado da busca falham sem inventário vazio nem detalhes', async () => {
  for (const mode of ['echo', 'slow', 'private'] as const) {
    const f = fixture(),
      request = { query: 'Matemática', limit: 20 }
    f.state.reply = {
      request: mode === 'echo' ? { ...request, query: 'Outro assunto' } : request,
      libraries: [],
      nextLibraryId: null,
    }
    if (mode === 'slow') f.state.elapsed = 2000
    if (mode === 'private') f.state.unavailable = true
    const error = await failure(f.client.search(request))
    expect(error).toBeInstanceOf(FamilyLibrarySourceUnavailableError)
    expect(String(error)).not.toContain('PRIVATE')
    expect(String(error)).not.toContain('fixture-token')
  }
})
