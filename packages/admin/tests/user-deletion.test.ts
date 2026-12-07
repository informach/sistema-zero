import { describe, expect, test } from 'bun:test'
import type { CallOpts, GatewayResponse } from '../src/server/gateway'
import { executeUserDeletion } from '../src/server/user-deletion'

/**
 * Virada, lote V3b ("exclusão sem trava"): antes de qualquer efeito, a conferência do Auth (a
 * recusa, o `completed` e a lista de perfis que o `prepare` daria) e depois a do Members com essa
 * lista. Só então o `prepare` bloqueia a conta.
 */
const ELIGIBILITY = (id: string) => `GET /auth/admin/users/${id}/deletion/eligibility`
const PREFLIGHT = (id: string) => `GET /members/admin/users/${id}/data/deletion-preflight`
const PREPARE = (id: string) => `POST /auth/admin/users/${id}/deletion/prepare`
const ready = { status: 200, body: { ready: true } }

type Answer = (path: string, options?: CallOpts) => Promise<GatewayResponse<unknown>>
function harness(answer: Answer) {
  const calls: string[] = []
  const queries: Record<string, unknown>[] = []
  return {
    calls,
    queries,
    deps: {
      gatewayFetch: async (path: string, options?: CallOpts) => {
        calls.push(`${options?.method ?? 'GET'} ${path}`)
        if (options?.query) queries.push({ path, ...options.query })
        return answer(path, options)
      },
      purgeCreationBlobs: async (userIds: readonly string[]) => {
        calls.push(`R2 ${userIds.join(',')}`)
      },
    },
  }
}
const failure = (work: Promise<unknown>) =>
  work.then(
    () => null,
    (error: unknown) => error,
  )

describe('exclusão de usuário: conferências antes de bloquear e criações no R2', () => {
  test('a recusa do Auth volta intacta; o Members, o prepare e o R2 nunca são chamados', async () => {
    const conflict = {
      status: 409,
      body: {
        error: {
          code: 'ACCOUNT_REMOVAL_REQUIRED',
          message: 'Preserve os perfis na remoção familiar.',
        },
      },
    }
    const h = harness(async () => conflict)
    expect(await executeUserDeletion('conta-familiar', h.deps)).toBe(conflict)
    expect(h.calls).toEqual([ELIGIBILITY('conta-familiar')])
  })

  test('exclusão já concluída: 200 como antes, sem o Members nem o prepare', async () => {
    const h = harness(async () => ({
      status: 200,
      body: { profileIds: ['perfil-a'], completed: true },
    }))
    expect(await executeUserDeletion('conta-1', h.deps)).toEqual({
      status: 200,
      body: { ok: true },
    })
    expect(h.calls).toEqual([ELIGIBILITY('conta-1')])
  })

  test('a recusa do Members, com os perfis do Auth, volta intacta; o prepare nunca é chamado', async () => {
    for (const refusal of [
      { status: 409, body: { error: { code: 'ACCOUNT_REMOVAL_REQUIRED' } } },
      { status: 503, body: { error: { code: 'CONVERSATION_SOURCE_UNAVAILABLE' } } },
      // Donos demais (perfis que só o Auth conhece somados aos do Members): o erro da purga.
      { status: 500, body: { error: { code: 'INTERNAL' } } },
    ]) {
      const h = harness(async (path) =>
        path.endsWith('/deletion/eligibility')
          ? { status: 200, body: { profileIds: ['perfil-escola', 'perfil-arquivado'] } }
          : refusal,
      )
      expect(await executeUserDeletion('conta-legada', h.deps)).toBe(refusal)
      expect(h.calls).toEqual([ELIGIBILITY('conta-legada'), PREFLIGHT('conta-legada')])
      expect(h.queries).toEqual([
        {
          path: '/members/admin/users/conta-legada/data/deletion-preflight',
          profileIds: 'perfil-escola,perfil-arquivado',
        },
      ])
    }
  })

  test('falha do Members (rede ou resposta estranha) ou resposta estranha do Auth param tudo', async () => {
    const offline = harness(async (path) => {
      if (path.endsWith('/deletion/eligibility')) return { status: 200, body: { profileIds: [] } }
      throw new Error('rede fora')
    })
    expect(await failure(executeUserDeletion('conta-1', offline.deps))).toBeInstanceOf(Error)
    expect(offline.calls).toEqual([ELIGIBILITY('conta-1'), PREFLIGHT('conta-1')])
    const odd = harness(async (path) =>
      path.endsWith('/deletion/eligibility')
        ? { status: 200, body: { profileIds: [] } }
        : { status: 200, body: {} },
    )
    expect(await executeUserDeletion('conta-1', odd.deps)).toMatchObject({
      status: 502,
      body: { error: { code: 'INVALID_DELETION_PREFLIGHT_RESPONSE' } },
    })
    expect(odd.calls).toEqual([ELIGIBILITY('conta-1'), PREFLIGHT('conta-1')])
    const authOdd = harness(async () => ({ status: 200, body: { perfis: [] } }))
    expect(await executeUserDeletion('conta-1', authOdd.deps)).toMatchObject({
      status: 502,
      body: { error: { code: 'INVALID_PROFILES_RESPONSE' } },
    })
    expect(authOdd.calls).toEqual([ELIGIBILITY('conta-1')])
  })

  test('com as duas conferências liberadas, a sequência de antes: R2, Members, Hub, R2, Auth', async () => {
    const h = harness(async (path, options) => {
      if (path.endsWith('/deletion/eligibility'))
        return { status: 200, body: { profileIds: ['perfil-a', 'perfil-arquivado'] } }
      if (path.endsWith('/deletion-preflight')) return ready
      if (path.endsWith('/deletion/prepare'))
        return { status: 200, body: { profileIds: ['perfil-a', 'perfil-arquivado'] } }
      return { status: options?.method === 'DELETE' ? 204 : 200, body: {} }
    })
    expect(await executeUserDeletion('conta-1', h.deps)).toEqual({
      status: 200,
      body: { ok: true },
    })
    expect(h.calls).toEqual([
      ELIGIBILITY('conta-1'),
      PREFLIGHT('conta-1'),
      PREPARE('conta-1'),
      'R2 conta-1,perfil-a,perfil-arquivado',
      'DELETE /members/admin/users/conta-1/data',
      'DELETE /hub/admin/users/conta-1/data',
      'R2 conta-1,perfil-a,perfil-arquivado',
      'DELETE /auth/admin/users/conta-1',
    ])
  })

  test('falha na limpeza imediata não impede a exclusão porque o Members agenda o retry durável', async () => {
    const calls: string[] = []
    const result = await executeUserDeletion('conta-1', {
      gatewayFetch: async (path, options) => {
        calls.push(`${options?.method ?? 'GET'} ${path}`)
        if (path.endsWith('/deletion/eligibility')) return { status: 200, body: { profileIds: [] } }
        if (path.endsWith('/deletion-preflight')) return ready
        if (path.endsWith('/deletion/prepare')) return { status: 200, body: { profileIds: [] } }
        return { status: 204, body: {} }
      },
      purgeCreationBlobs: async () => {
        calls.push('R2')
        throw new Error('R2 indisponível')
      },
    })

    expect(result).toEqual({ status: 200, body: { ok: true } })
    expect(calls).toEqual([
      ELIGIBILITY('conta-1'),
      PREFLIGHT('conta-1'),
      PREPARE('conta-1'),
      'R2',
      'DELETE /members/admin/users/conta-1/data',
      'DELETE /hub/admin/users/conta-1/data',
      'R2',
      'DELETE /auth/admin/users/conta-1',
    ])
  })

  test('o prepare ainda recusa (o que mudou depois das conferências): volta intacto, nada apagado', async () => {
    const conflict = { status: 409, body: { error: { code: 'ACCOUNT_REMOVAL_REQUIRED' } } }
    const h = harness(async (path) => {
      if (path.endsWith('/deletion/eligibility')) return { status: 200, body: { profileIds: [] } }
      if (path.endsWith('/deletion-preflight')) return ready
      return conflict
    })
    expect(await executeUserDeletion('conta-1', h.deps)).toBe(conflict)
    expect(h.calls).toEqual([ELIGIBILITY('conta-1'), PREFLIGHT('conta-1'), PREPARE('conta-1')])
  })
})
