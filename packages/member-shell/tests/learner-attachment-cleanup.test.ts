import { describe, expect, mock, test } from 'bun:test'

mock.module('server-only', () => ({}))
const { drainAttachmentObjectCleanups, drainLearnerAttachmentCleanups } = await import(
  '../src/server/learner-attachment-cleanup'
)

/** Exclusão do perfil da criança: os anexos dela no R2 UGC saem pelo prefixo do próprio perfil. */
const profileId = '44444444-aaaa-4444-8444-444444444444'
const job = { profileId, prefix: `hub/${profileId}/`, attempts: 2 }

function gateway(replies: Record<string, { status: number; body: unknown }[]>) {
  const calls: { path: string; body: unknown }[] = []
  return {
    calls,
    gatewayFetchHmac: async (path: string, options: { method: 'POST'; body: unknown }) => {
      calls.push({ path, body: options.body })
      const key = path.split('/').pop() ?? ''
      return replies[key]?.shift() ?? { status: 204, body: null }
    },
  }
}

describe('fila dos anexos da criança excluída', () => {
  test('apaga o prefixo e confirma a mesma tentativa', async () => {
    const g = gateway({
      claim: [{ status: 200, body: { job } }],
      complete: [{ status: 200, body: { ok: true } }],
    })
    const deleted: string[][] = []
    const result = await drainLearnerAttachmentCleanups({
      gateway: g,
      deletePrefixes: async (prefixes) => {
        deleted.push([...prefixes])
      },
    })
    expect(result).toEqual({ completed: 1, failed: 0, unavailable: false })
    expect(deleted).toEqual([[`hub/${profileId}/`]])
    expect(g.calls[1]).toEqual({
      path: '/hub/internal/learner-attachment-cleanups/complete',
      body: job,
    })
  })

  test('prefixo de outro perfil não é apagado; falha no R2 devolve à fila', async () => {
    const wrong = gateway({
      claim: [{ status: 200, body: { job: { ...job, prefix: 'hub/' } } }],
    })
    const deleted: string[][] = []
    const deletePrefixes = async (prefixes: readonly string[]) => {
      deleted.push([...prefixes])
    }
    expect(
      (await drainLearnerAttachmentCleanups({ gateway: wrong, deletePrefixes })).unavailable,
    ).toBe(true)
    expect(deleted).toEqual([])

    const broken = gateway({
      claim: [{ status: 200, body: { job } }],
      fail: [{ status: 200, body: { ok: true } }],
    })
    const result = await drainLearnerAttachmentCleanups({
      gateway: broken,
      deletePrefixes: async () => {
        throw new Error('R2 fora')
      },
    })
    expect(result).toEqual({ completed: 0, failed: 1, unavailable: false })
    expect(broken.calls.map((call) => call.path.split('/').pop())).toEqual([
      'claim',
      'fail',
      'claim',
    ])
  })

  test('anexo de outra pessoa: apaga a chave exata; chave fora do formato não é apagada', async () => {
    const storageKey = `hub/${'55555555-aaaa-4555-8555-555555555555'}/${'66666666-aaaa-4666-8666-666666666666'}.png`
    const g = gateway({
      claim: [{ status: 200, body: { job: { storageKey, attempts: 1 } } }],
      complete: [{ status: 200, body: { ok: true } }],
    })
    const deleted: string[][] = []
    const deleteObjects = async (keys: readonly string[]) => {
      deleted.push([...keys])
    }
    expect(await drainAttachmentObjectCleanups({ gateway: g, deleteObjects })).toEqual({
      completed: 1,
      failed: 0,
      unavailable: false,
    })
    expect(deleted).toEqual([[storageKey]])
    const wrong = gateway({
      claim: [{ status: 200, body: { job: { storageKey: 'hub/', attempts: 1 } } }],
    })
    expect(
      (await drainAttachmentObjectCleanups({ gateway: wrong, deleteObjects })).unavailable,
    ).toBe(true)
    expect(deleted).toHaveLength(1)
  })
})
