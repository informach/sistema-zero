import { describe, expect, test } from 'bun:test'
import { executeUserDeletion } from '../src/server/user-deletion'

/** Virada, lote V3b: a conferência prévia do Members vem antes de tudo. */
const PREFLIGHT = (id: string) => `GET /members/admin/users/${id}/data/deletion-preflight`
const ready = { status: 200, body: { ready: true } }

describe('exclusão de usuário — criações no R2', () => {
  test('protocolo familiar recusado pelo Auth encerra antes de qualquer purga externa', async () => {
    const calls: string[] = []
    const conflict = {
      status: 409,
      body: {
        error: {
          code: 'ACCOUNT_REMOVAL_REQUIRED',
          message: 'Preserve os perfis na remoção familiar.',
        },
      },
    }
    const result = await executeUserDeletion('conta-familiar', {
      async gatewayFetch(path, options) {
        calls.push(`${options?.method ?? 'GET'} ${path}`)
        if (path.endsWith('/deletion-preflight')) return ready
        return conflict
      },
      async purgeCreationBlobs() {
        throw new Error('Não deve alcançar o R2 neste protocolo.')
      },
    })
    expect(result).toEqual(conflict)
    expect(calls).toEqual([
      PREFLIGHT('conta-familiar'),
      'POST /auth/admin/users/conta-familiar/deletion/prepare',
    ])
  })
  test('retry de uma exclusão concluída encerra sem repetir purgas', async () => {
    const calls: string[] = []
    const result = await executeUserDeletion('conta-1', {
      gatewayFetch: async (path, options) => {
        calls.push(`${options?.method ?? 'GET'} ${path}`)
        if (path.endsWith('/deletion-preflight')) return ready
        return {
          status: 200,
          body: { profileIds: ['perfil-a'], completed: true },
        }
      },
      purgeCreationBlobs: async () => {
        calls.push('R2')
      },
    })

    expect(result).toEqual({ status: 200, body: { ok: true } })
    expect(calls).toEqual([PREFLIGHT('conta-1'), 'POST /auth/admin/users/conta-1/deletion/prepare'])
  })

  test('apaga os prefixos da conta e dos perfis antes de remover o índice no members', async () => {
    const calls: string[] = []
    const result = await executeUserDeletion('conta-1', {
      gatewayFetch: async (path, options) => {
        calls.push(`${options?.method ?? 'GET'} ${path}`)
        if (path.endsWith('/deletion-preflight')) return ready
        if (path.endsWith('/deletion/prepare')) {
          return {
            status: 200,
            body: { profileIds: ['perfil-a', 'perfil-arquivado'] },
          }
        }
        return { status: options?.method === 'DELETE' ? 204 : 200, body: {} }
      },
      purgeCreationBlobs: async (userIds) => {
        calls.push(`R2 ${userIds.join(',')}`)
      },
    })

    expect(result).toEqual({ status: 200, body: { ok: true } })
    expect(calls).toEqual([
      PREFLIGHT('conta-1'),
      'POST /auth/admin/users/conta-1/deletion/prepare',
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
      PREFLIGHT('conta-1'),
      'POST /auth/admin/users/conta-1/deletion/prepare',
      'R2',
      'DELETE /members/admin/users/conta-1/data',
      'DELETE /hub/admin/users/conta-1/data',
      'R2',
      'DELETE /auth/admin/users/conta-1',
    ])
  })

  test('lote V3b: a recusa da conferência prévia volta intacta; nada é bloqueado nem apagado', async () => {
    const calls: string[] = []
    const refusal = {
      status: 409,
      body: {
        error: {
          code: 'ACCOUNT_REMOVAL_REQUIRED',
          message: 'Esta conta exige remoção com preservação dos perfis infantis.',
        },
      },
    }
    const result = await executeUserDeletion('conta-legada', {
      gatewayFetch: async (path, options) => {
        calls.push(`${options?.method ?? 'GET'} ${path}`)
        if (path.endsWith('/deletion-preflight')) return refusal
        throw new Error(`Não deve chamar ${path} depois da recusa.`)
      },
      purgeCreationBlobs: async () => {
        throw new Error('Não deve alcançar o R2 depois da recusa.')
      },
    })
    expect(result).toBe(refusal)
    expect(calls).toEqual([PREFLIGHT('conta-legada')])
  })

  test('lote V3b: falha do Members na conferência (5xx, rede ou resposta estranha) para tudo', async () => {
    const reached: string[] = []
    const deps = (preflight: () => Promise<{ status: number; body: unknown }>) => ({
      gatewayFetch: async (path: string) => {
        if (path.endsWith('/deletion-preflight')) return preflight()
        reached.push(path)
        return { status: 200, body: { profileIds: [] } }
      },
      purgeCreationBlobs: async () => {
        reached.push('R2')
      },
    })
    const unavailable = {
      status: 503,
      body: { error: { code: 'CONVERSATION_SOURCE_UNAVAILABLE' } },
    }
    expect(
      await executeUserDeletion(
        'conta-1',
        deps(async () => unavailable),
      ),
    ).toBe(unavailable)
    const offline = await executeUserDeletion(
      'conta-1',
      deps(async () => {
        throw new Error('rede fora')
      }),
    ).then(
      () => null,
      (error: unknown) => error,
    )
    expect(offline).toBeInstanceOf(Error)
    expect(
      await executeUserDeletion(
        'conta-1',
        deps(async () => ({ status: 200, body: {} })),
      ),
    ).toMatchObject({
      status: 502,
      body: { error: { code: 'INVALID_DELETION_PREFLIGHT_RESPONSE' } },
    })
    expect(reached).toEqual([])
  })
})
