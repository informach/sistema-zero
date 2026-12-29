import { describe, expect, test } from 'bun:test'
import { ForbiddenError } from '@sistemazero/core/http'
import { assertMergedProfileMutationAllowed } from '../../src/interfaces/http/merged-profile-fence'

// Lote M do Sistema Zero Escola: o perfil da escola juntado no da família não grava mais, mesmo
// com o token de acesso ainda válido. A leitura da junção tem a prova no Postgres real
// (tests/db/profile-merge.test.ts, `isMergedAway`).

const S = '22222222-2222-4222-8222-222222222222'
const ACCOUNT = '44444444-4444-4444-8444-444444444444'

function fence(merged: readonly string[]) {
  const asked: string[] = []
  return {
    asked,
    fence: {
      isMergedAway: async (profileId: string) => {
        asked.push(profileId)
        return merged.includes(profileId)
      },
    },
  }
}

describe('a cerca do perfil juntado', () => {
  test('a criança do perfil juntado não grava (Kids e crachá)', async () => {
    for (const context of ['student', 'school']) {
      const { fence: merged } = fence([S])
      const error = await assertMergedProfileMutationAllowed({
        method: 'POST',
        headers: { 'x-auth-user-id': S, 'x-auth-kids-context': context },
        fence: merged,
      }).catch((caught: unknown) => caught)
      expect(error instanceof ForbiddenError).toBe(true)
    }
  })

  test('a sessão de perfil (conta do responsável diferente do perfil) também é conferida', async () => {
    const { fence: merged } = fence([S])
    const error = await assertMergedProfileMutationAllowed({
      method: 'PUT',
      headers: { 'x-auth-user-id': S, 'x-auth-account-id': ACCOUNT },
      fence: merged,
    }).catch((caught: unknown) => caught)
    expect(error instanceof ForbiddenError).toBe(true)
  })

  test('a leitura, o adulto e as chamadas entre serviços não pagam a consulta', async () => {
    const { fence: merged, asked } = fence([S])
    await assertMergedProfileMutationAllowed({
      method: 'GET',
      headers: { 'x-auth-user-id': S, 'x-auth-kids-context': 'student' },
      fence: merged,
    })
    await assertMergedProfileMutationAllowed({
      method: 'POST',
      headers: { 'x-auth-user-id': ACCOUNT },
      fence: merged,
    })
    await assertMergedProfileMutationAllowed({ method: 'POST', headers: {}, fence: merged })
    expect(asked).toEqual([])
  })

  test('o perfil que não foi juntado grava; sem a cerca composta, nada muda', async () => {
    const { fence: none, asked } = fence([])
    await assertMergedProfileMutationAllowed({
      method: 'POST',
      headers: { 'x-auth-user-id': S, 'x-auth-kids-context': 'student' },
      fence: none,
    })
    expect(asked).toEqual([S])
    await assertMergedProfileMutationAllowed({
      method: 'POST',
      headers: { 'x-auth-user-id': S, 'x-auth-kids-context': 'student' },
      fence: undefined,
    })
  })
})
