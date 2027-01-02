import { expect, mock, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { CertificateExportView } from '../src/lib/types'
import { certificateReadReceipt } from './support/certificate-read-fixture'

mock.module('server-only', () => ({}))
const { createCertificateRoutes } = await import('../src/routes/certificate')

function fixture() {
  const base = Date.parse('2027-01-10T15:00:00Z'),
    id = randomUUID(),
    bytes = new Uint8Array([1, 2, 3])
  let now = base,
    reads = 0,
    gets = 0,
    headCalls = 0,
    onHead = () => {}
  const value = (): CertificateExportView => ({
      certificate: {
        id,
        serial: 'SZ-2027-IMUTAVEL',
        studentName: 'Titular',
        courseTitle: 'Curso',
        courseRef: 'curso',
        workloadHours: 10,
        completedAt: new Date(base - 86400000).toISOString(),
        issuedAt: new Date(base - 86400000).toISOString(),
        revokedAt: null,
      },
      config: {},
      readReceipt: certificateReadReceipt(now, 1000),
    }),
    unexpected = async (): Promise<never> => {
      throw new Error('Esta leitura própria não pode emitir nem chamar outro efeito.')
    },
    deps: Parameters<typeof createCertificateRoutes>[0] = {
      clock: () => now,
      session: { getSession: async () => null },
      members: {
        issueCertificate: unexpected,
        getCertificateState: unexpected,
        validateCertificate: unexpected,
        exportOwnCertificate: async () => {
          reads++
          return { status: 200, body: value() }
        },
        listOwnCertificates: async () => ({
          status: 200,
          body: {
            certificates: [value().certificate],
            nextCursor: null,
            legacyState: 'known',
            readReceipt: value().readReceipt,
          },
        }),
      },
      storage: {
        head: async () => {
          headCalls++
          onHead()
          return { contentType: 'application/pdf', contentLength: 3, etag: 'fixture' }
        },
        get: async () => {
          gets++
          return {
            body: new ReadableStream<Uint8Array>({
              start(controller) {
                controller.enqueue(bytes)
                controller.close()
              },
            }),
            contentType: 'application/pdf',
            contentLength: 3,
          }
        },
        put: unexpected,
      },
    },
    execute = () =>
      createCertificateRoutes(deps).certificateOwnExport.GET(
        new Request(`http://local/api/certificates/${id}/download`),
        { params: Promise.resolve({ id }) },
      )
  return {
    base,
    id,
    deps,
    value,
    execute,
    advance: (ms: number) => {
      now = base + ms
    },
    head: (work: () => void) => {
      onHead = work
    },
    counters: () => ({ reads, gets, headCalls }),
  }
}
test('export do próprio certificado usa fonte atual e cache sem POST de emissão nem prêmio', async () => {
  const f = fixture(),
    response = await f.execute()
  expect(response.status).toBe(200)
  expect(new Uint8Array(await response.arrayBuffer())).toEqual(new Uint8Array([1, 2, 3]))
  expect(f.counters()).toEqual({ reads: 1, gets: 1, headCalls: 1 })
})
test('preparo lento faz nova autorização factual do mesmo ator e registro, sem renovar o recibo anterior', async () => {
  const f = fixture()
  f.head(() => f.advance(1001))
  expect((await f.execute()).status).toBe(200)
  expect(f.counters()).toEqual({ reads: 2, gets: 1, headCalls: 1 })
})
test('mudança de SID, namespace, registro ou config durante preparo não libera o PDF guardado', async () => {
  for (const field of ['sid', 'subject', 'record', 'config'] as const) {
    const f = fixture(),
      original = f.deps.members.exportOwnCertificate
    let calls = 0
    f.head(() => f.advance(1001))
    f.deps.members.exportOwnCertificate = async (id) => {
      const result = await original(id)
      if (++calls === 1) return result
      const body = result.body
      if (field === 'sid')
        return {
          ...result,
          body: {
            ...body,
            readReceipt: {
              ...body.readReceipt,
              authority: {
                ...body.readReceipt.authority,
                actor: { ...body.readReceipt.authority.actor, sessionId: randomUUID() },
              },
            },
          },
        }
      if (field === 'subject')
        return {
          ...result,
          body: {
            ...body,
            readReceipt: {
              ...body.readReceipt,
              authority: {
                ...body.readReceipt.authority,
                actor: { userId: randomUUID(), sessionId: randomUUID() },
                subject: { kind: 'learner_profile', profileId: randomUUID() },
                sessionKind: 'study',
              },
            },
          },
        }
      if (field === 'record')
        return {
          ...result,
          body: { ...body, certificate: { ...body.certificate, serial: 'ALTERADO' } },
        }
      return { ...result, body: { ...body, config: { title: 'Outra configuração' } } }
    }
    expect((await f.execute()).status).toBe(409)
    expect(f.counters().gets).toBe(0)
  }
})
test('resposta já vencida no transporte e receipt maior que JWT falham antes de tocar o cache', async () => {
  const f = fixture()
  f.deps.members.exportOwnCertificate = async () => {
    const body = f.value()
    f.advance(1000)
    return { status: 200, body }
  }
  expect((await f.execute()).status).toBe(503)
  expect(f.counters().headCalls).toBe(0)
  const g = fixture()
  g.deps.members.exportOwnCertificate = async () => {
    const body = g.value()
    return {
      status: 200,
      body: {
        ...body,
        readReceipt: {
          ...body.readReceipt,
          authority: {
            ...body.readReceipt.authority,
            jwtExpiresAt: new Date(g.base + 500).toISOString(),
          },
        },
      },
    }
  }
  expect((await g.execute()).status).toBe(503)
  expect(g.counters().headCalls).toBe(0)
})
test('requisição ou nova fonte indisponível não deriva autorização de um PDF já guardado', async () => {
  const f = fixture(),
    original = f.deps.members.exportOwnCertificate
  let calls = 0
  f.head(() => f.advance(1001))
  f.deps.members.exportOwnCertificate = async (id) =>
    ++calls === 1 ? original(id) : { status: 503, body: f.value() }
  expect((await f.execute()).status).toBe(503)
  expect(f.counters().gets).toBe(0)
})
test('lista própria só devolve os campos públicos da conquista e preserva pendência; actor/receipt não vai ao navegador', async () => {
  const f = fixture(),
    response = await createCertificateRoutes(f.deps).certificateOwnList.GET(
      new Request('http://local/api/certificates'),
    ),
    body: unknown = await response.json()
  expect(response.status).toBe(200)
  expect(body).toMatchObject({
    certificates: [{ id: f.id }],
    nextCursor: null,
    legacyState: 'known',
  })
  expect(body).not.toHaveProperty('readReceipt')
  expect(body).not.toHaveProperty('authority')
})

test('layout nulo mantém a comparação factual durante nova leitura sem renovar o recibo anterior', async () => {
  const f = fixture()
  f.deps.members.exportOwnCertificate = async () => ({
    status: 200,
    body: { ...f.value(), config: null },
  })
  f.head(() => f.advance(1001))
  expect((await f.execute()).status).toBe(200)
  expect(f.counters().gets).toBe(1)
})
test('GET lento revalida antes de entregar e cancela se o certificado mudou', async () => {
  for (const changed of [false, true]) {
    const f = fixture()
    const storage = f.deps.storage!
    const get = storage.get
    let cancelled = false
    storage.get = async (key) => {
      const object = await get(key)
      f.advance(1053)
      if (changed) {
        const original = f.deps.members.exportOwnCertificate
        f.deps.members.exportOwnCertificate = async (id) => {
          const result = await original(id)
          return { ...result, body: { ...result.body, config: { title: 'Alterado' } } }
        }
        return {
          ...object,
          body: new ReadableStream<Uint8Array>({
            cancel() {
              cancelled = true
            },
          }),
        }
      }
      return object
    }
    const response = await f.execute()
    expect(response.status).toBe(changed ? 409 : 200)
    expect(cancelled).toBe(changed)
    expect(f.counters()).toEqual({ reads: 2, gets: 1, headCalls: 1 })
  }
})
