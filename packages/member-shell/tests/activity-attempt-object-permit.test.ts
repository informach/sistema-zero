import { describe, expect, mock, test } from 'bun:test'
import { createHash, randomUUID } from 'node:crypto'
import { attemptObjectKey } from '@sistemazero/core/activity-attempts'
import type { SessionUser } from '../src/lib/types'

mock.module('server-only', () => ({}))
const { createActivityPlayerRoutes } = await import('../src/routes/activity-player')

/**
 * P1-11 F2: o projeto da tentativa é gravado pelo endereço da LICENÇA que o Members emitiu no
 * pedido da chave, e o commit leva a licença. Licença de outra etapa ou de outro conteúdo não
 * grava nada; o Members anterior à F2 segue pela chave antiga.
 */
const sha = (text: string) => createHash('sha256').update(text).digest('hex')
const stepId = randomUUID(),
  attemptId = randomUUID(),
  writer = randomUUID()
const student: SessionUser = {
  id: writer,
  email: 'fixture@example.invalid',
  firstName: 'Fixture',
  lastName: '',
  role: 'customer',
  status: 'active',
  kids: { kind: 'student', sessionId: randomUUID(), deviceId: randomUUID(), grantId: randomUUID() },
  activeProfile: { accountId: randomUUID() },
}
const params = <T>(value: T) => ({ params: Promise.resolve(value) })

function permitFor(text: string, overrides: { stepId?: string; sha256?: string } = {}) {
  const permitId = randomUUID(),
    step = overrides.stepId ?? stepId,
    hash = overrides.sha256 ?? sha(text)
  return {
    permitId,
    ownerKind: 'attempt' as const,
    ownerId: attemptId,
    writerProfileId: writer,
    stepId: step,
    sha256: hash,
    storageKey: attemptObjectKey({ ownerId: attemptId, permitId, stepId: step, sha256: hash }),
  }
}
function harness(keyBody: unknown) {
  const calls: { path: string; method: string; body: unknown }[] = []
  const created: string[] = []
  const routes = createActivityPlayerRoutes({
    session: { getSession: async () => student },
    storage: {
      read: async () => {
        throw new Error('sem leitura')
      },
      create: async (key: string) => {
        created.push(key)
      },
    },
    gateway: async (path, options) => {
      calls.push({ path, method: options.method, body: options.body })
      if (path.includes('/key/')) return { status: 200, body: keyBody }
      const commit = options.body as { sha256: string }
      return { status: 200, body: { stepId, revision: 1, sha256: commit.sha256 } }
    },
  })
  const save = (project: unknown) =>
    routes.project.POST(
      new Request('http://fixture', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ operationId: randomUUID(), expectedRevision: 0, project }),
      }),
      params({ attemptId, stepId }),
    )
  return { calls, created, save }
}

describe('F2: licença do arquivo da tentativa', () => {
  test('grava no endereço da licença e o commit leva a licença', async () => {
    const project = { blocks: [] }
    const permit = permitFor(JSON.stringify(project))
    const h = harness(permit)
    expect((await h.save(project)).status).toBe(200)
    expect(h.created).toEqual([permit.storageKey])
    expect(h.calls[1]?.body).toMatchObject({ sha256: permit.sha256, permit })
  })

  test('licença de outra etapa ou de outro conteúdo não grava nada', async () => {
    const project = { blocks: [1] }
    const text = JSON.stringify(project)
    for (const permit of [
      permitFor(text, { stepId: randomUUID() }),
      permitFor(text, { sha256: 'a'.repeat(64) }),
    ]) {
      const h = harness(permit)
      expect((await h.save(project)).status).toBe(503)
      expect(h.created).toEqual([])
      expect(h.calls).toHaveLength(1)
    }
  })

  test('Members anterior à F2: a chave antiga pelo conteúdo, sem licença no commit', async () => {
    const project = { blocks: [2] }
    const legacy = `activity-attempts/${attemptId}/${stepId}/${sha(JSON.stringify(project))}.json`
    const h = harness({ storageKey: legacy })
    expect((await h.save(project)).status).toBe(200)
    expect(h.created).toEqual([legacy])
    expect(h.calls[1]?.body).not.toHaveProperty('permit')
  })
})
