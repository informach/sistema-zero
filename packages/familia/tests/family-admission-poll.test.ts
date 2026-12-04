import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { FamilyAdmissionView } from '@sistemazero/core/profile-admission'
import { pollFamilyAdmission } from '../src/app/(app)/minha-familia/criancas/nova/family-admission-poll'

const profileId = randomUUID(),
  attemptId = randomUUID()
const admission = (state: FamilyAdmissionView['state']): FamilyAdmissionView => ({
  profileId,
  attemptId,
  version: 1,
  state,
  source: { kind: 'purchase', id: randomUUID(), version: 1 },
  failureCode: null,
})

test('consulta indisponível não encerra acompanhamento; sucesso posterior chega à admissão', async () => {
  let reads = 0,
    failures = 0
  const states: string[] = [],
    pauses: number[] = []
  await pollFamilyAdmission({
    profileId,
    signal: new AbortController().signal,
    read: async () => {
      reads++
      if (reads === 1) throw new Error('503')
      return admission(reads === 2 ? 'pending' : 'admitted')
    },
    onAdmission: (view) => {
      states.push(view.state)
    },
    onUnavailable: () => {
      failures++
    },
    pause: async (ms) => {
      pauses.push(ms)
    },
  })
  expect(reads).toBe(3)
  expect(failures).toBe(1)
  expect(states).toEqual(['pending', 'admitted'])
  expect(pauses).toEqual([2000, 2000])
})

test('falhas repetidas reduzem frequência e abortar não deixa leitura pendente atualizar a tela', async () => {
  const controller = new AbortController(),
    pauses: number[] = []
  let errors = 0
  await pollFamilyAdmission({
    profileId,
    signal: controller.signal,
    read: async () => {
      throw new Error('503')
    },
    onAdmission: () => {
      throw new Error('Não deveria receber admissão')
    },
    onUnavailable: () => {
      errors++
    },
    pause: async (ms) => {
      pauses.push(ms)
      if (pauses.length === 6) controller.abort()
    },
  })
  expect(errors).toBe(6)
  expect(pauses).toEqual([2000, 4000, 8000, 16000, 30000, 30000])

  const late = new AbortController(),
    response = Promise.withResolvers<FamilyAdmissionView>()
  let updates = 0
  const pending = pollFamilyAdmission({
    profileId,
    signal: late.signal,
    read: () => response.promise,
    onAdmission: () => {
      updates++
    },
    onUnavailable: () => {
      updates++
    },
  })
  late.abort()
  response.resolve(admission('admitted'))
  await pending
  expect(updates).toBe(0)
})

test('parar para ação da família não cria perfil nem continua consultando; não aceita outro perfil', async () => {
  let reads = 0
  const errors: unknown[] = [],
    states: string[] = []
  await pollFamilyAdmission({
    profileId,
    signal: new AbortController().signal,
    read: async () => {
      reads++
      return reads === 1
        ? { ...admission('admitted'), profileId: randomUUID() }
        : admission('needs_action')
    },
    onAdmission: (view) => {
      states.push(view.state)
    },
    onUnavailable: (cause) => {
      errors.push(cause)
    },
    pause: async () => {},
  })
  expect(errors).toHaveLength(1)
  expect(states).toEqual(['needs_action'])
  expect(reads).toBe(2)
})
