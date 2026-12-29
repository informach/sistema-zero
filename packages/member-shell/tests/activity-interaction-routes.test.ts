import { describe, expect, mock, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { ACTIVITY_INTERACTION_REQUEST_MAX_BYTES } from '@sistemazero/core/activity-interactions'
import { createActivityLabState } from '@sistemazero/core/activity-labs'
import { createActivityLabInteraction } from '@sistemazero/core/activity-labs/editorial'
import type { SessionUser } from '../src/lib/types'

mock.module('server-only', () => ({}))
const { createActivityPlayerRoutes } = await import('../src/routes/activity-player')

const attemptId = randomUUID()
const student: SessionUser = {
  id: randomUUID(),
  email: 'fixture@example.invalid',
  firstName: 'Fixture',
  lastName: '',
  role: 'customer',
  status: 'active',
  kids: { kind: 'student', sessionId: randomUUID(), deviceId: randomUUID(), grantId: randomUUID() },
  activeProfile: { accountId: randomUUID() },
}
const command = {
  operationId: randomUUID(),
  expectedVersion: 2,
  stepId: randomUUID(),
  action: 'submit',
  state: { kind: 'ordering', order: ['planejar', 'criar', 'testar'] },
  withSupport: true,
}

function harness(user: SessionUser | null = student, invalidResponse = false) {
  const calls: { path: string; body: unknown }[] = []
  const routes = createActivityPlayerRoutes({
    session: { getSession: async () => user },
    storage: {
      read: async (): Promise<never> => {
        throw new Error('Interações não usam arquivos.')
      },
      create: async (): Promise<never> => {
        throw new Error('Interações não usam arquivos.')
      },
    },
    gateway: async (path, options) => {
      calls.push({ path, body: options.body })
      return invalidResponse
        ? { status: 200, body: { result: 'passed' } }
        : {
            status: 409,
            body: { error: { code: 'ATTEMPT_VERSION_CONFLICT', message: 'Reabra a atividade.' } },
          }
    },
  })
  const post = (body: unknown) =>
    routes.action.POST(
      new Request(`http://fixture/api/bibliotecas/tentativas/${attemptId}/interactions`, {
        method: 'POST',
        body: JSON.stringify(body),
      }),
      { params: Promise.resolve({ attemptId, action: 'interactions' }) },
    )
  return { calls, post }
}

describe('respostas interativas no BFF da Biblioteca', () => {
  test('as duas montagens e textos UTF-8 do laboratório cabem no transporte; excesso continua recusado', async () => {
    const definition = createActivityLabInteraction({
      family: 'L01',
      mode: 'agrupar-e-contar',
      grade: 2,
      variant: 0,
    })
    const state = {
      ...createActivityLabState(definition.config),
      prediction: '漢'.repeat(1000),
      observation: '漢'.repeat(1000),
      explanation: '漢'.repeat(2000),
      answer: '漢'.repeat(1000),
      transferAnswer: '漢'.repeat(1000),
    }
    const body = { ...command, action: 'save', state }
    expect(new TextEncoder().encode(JSON.stringify(body)).byteLength).toBeGreaterThan(16 * 1024)
    const h = harness()
    expect((await h.post(body)).status).toBe(409)
    expect(h.calls[0]?.body).toEqual(body)
    const oversized = harness()
    expect(
      (await oversized.post({ ...body, extra: 'x'.repeat(ACTIVITY_INTERACTION_REQUEST_MAX_BYTES) }))
        .status,
    ).toBe(413)
    expect(oversized.calls).toHaveLength(0)
  })
  test('repassa estado, versão e operação sem fabricar resultado nem trocar o conflito por sucesso', async () => {
    const h = harness()
    expect((await h.post(command)).status).toBe(409)
    expect(h.calls).toEqual([
      { path: `/members/activity-attempts/${attemptId}/interactions`, body: command },
    ])
  })

  test('a entrega da prova passa inteira pela mesma rota; questão repetida para antes da rede', async () => {
    const { stepId, state, withSupport } = command
    const entrega = {
      operationId: randomUUID(),
      expectedVersion: 2,
      action: 'submit',
      items: [
        { stepId, state, withSupport },
        { stepId: randomUUID(), state, withSupport },
      ],
    }
    const h = harness()
    expect((await h.post(entrega)).status).toBe(409)
    expect(h.calls).toEqual([
      { path: `/members/activity-attempts/${attemptId}/interactions`, body: entrega },
    ])
    const repetida = harness()
    expect(
      (await repetida.post({ ...entrega, items: [entrega.items[0], entrega.items[0]] })).status,
    ).toBe(400)
    expect(repetida.calls).toHaveLength(0)
  })

  test('recusa resultado, gabarito, identidade e estado fora do contrato antes da rede', async () => {
    for (const body of [
      { ...command, result: 'passed' },
      { ...command, profileId: randomUUID() },
      { ...command, state: { ...command.state, solution: command.state.order } },
      { ...command, expectedVersion: 0 },
      { ...command, state: { kind: 'ordering', order: ['repetido', 'repetido'] } },
    ]) {
      const h = harness()
      expect((await h.post(body)).status).toBe(400)
      expect(h.calls).toHaveLength(0)
    }
  })

  test('sem sessão infantil ou em suporte não grava; resposta fora do contrato não aprova', async () => {
    const anonymous = harness(null)
    expect((await anonymous.post(command)).status).toBe(401)
    expect(anonymous.calls).toHaveLength(0)
    const support = harness({ ...student, act: { sub: randomUUID() } } as SessionUser)
    expect((await support.post(command)).status).toBe(403)
    expect(support.calls).toHaveLength(0)
    const malformed = harness(student, true)
    expect((await malformed.post(command)).status).toBe(503)
  })
})
