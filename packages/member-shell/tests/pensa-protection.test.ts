import { expect, mock, test } from 'bun:test'
import type { PensaClient } from '../src/server/pensa-client'
import { PENSA_ACTOR, pensaContext, pensaId } from './pensa-fixtures'

mock.module('server-only', () => ({}))
const { protectPensaProject, restorePensaProject } = await import('../src/server/pensa/protection')

test('a definitive prepare refusal preserves its status so the UI can start a new attempt', async () => {
  const context = pensaContext()
  const members: Pick<PensaClient, 'pensaProtect'> = {
    pensaProtect: async () => ({ status: 409, body: context.view }),
  }
  await expect(
    protectPensaProject(
      members,
      PENSA_ACTOR,
      context,
      { requestId: pensaId(30), baseRevisionId: pensaId(31), saveRevision: '7' },
      { refreshContext: async () => context },
    ),
  ).rejects.toMatchObject({ status: 409 })
})

test('a definitive commit refusal stays definitive after aborting the copy', async () => {
  const context = pensaContext()
  const members: Pick<PensaClient, 'pensaProtect'> = {
    pensaProtect: async (_actor, _id, action) => ({
      status: action.type === 'commit' ? 409 : 200,
      body: action.type === 'prepare' ? { id: action.id, files: [] } : context.view,
    }),
  }
  await expect(
    protectPensaProject(
      members,
      PENSA_ACTOR,
      context,
      { requestId: pensaId(30), baseRevisionId: pensaId(31), saveRevision: '7' },
      { refreshContext: async () => context, copyFiles: async () => {} },
    ),
  ).rejects.toMatchObject({ status: 409 })
})

test('copy failure aborts its ticket and cannot commit or change the current game', async () => {
  const context = pensaContext()
  const calls: string[] = []
  const members: Pick<PensaClient, 'pensaProtect'> = {
    pensaProtect: async (_actor, _id, action) => {
      calls.push(action.type)
      return {
        status: 200,
        body:
          action.type === 'prepare'
            ? { id: action.id, files: [{ source: 'saved', destination: 'checkpoint' }] }
            : context.view,
      }
    },
  }
  await expect(
    protectPensaProject(
      members,
      PENSA_ACTOR,
      context,
      { requestId: pensaId(30), baseRevisionId: pensaId(31), saveRevision: '7' },
      {
        refreshContext: async () => context,
        copyFiles: async () => {
          throw new Error('copy failed')
        },
      },
    ),
  ).rejects.toThrow('copy failed')
  expect(calls).toEqual(['prepare', 'abort'])
})

test('a rejected commit aborts copied destinations and reports failure instead of success', async () => {
  const context = pensaContext()
  const calls: string[] = []
  const members: Pick<PensaClient, 'pensaProtect'> = {
    pensaProtect: async (_actor, _id, action) => {
      calls.push(action.type)
      return {
        status: action.type === 'commit' ? 409 : 200,
        body: action.type === 'prepare' ? { id: action.id, files: [] } : context.view,
      }
    },
  }
  await expect(
    protectPensaProject(
      members,
      PENSA_ACTOR,
      context,
      { requestId: pensaId(30), baseRevisionId: pensaId(31), saveRevision: '7' },
      { refreshContext: async () => context, copyFiles: async () => {} },
    ),
  ).rejects.toThrow('confirmar a cópia')
  expect(calls).toEqual(['prepare', 'commit', 'abort'])
})

test('restore first protects the current saved version, then copies and commits with fresh capabilities', async () => {
  const context = pensaContext()
  const fresh = pensaContext()
  fresh.capabilities.fingerprint = 'd'.repeat(64)
  const calls: string[] = []
  const fingerprints: string[] = []
  const members: Pick<PensaClient, 'pensaProtect'> = {
    pensaProtect: async (_actor, _id, action, caps) => {
      calls.push(action.type)
      fingerprints.push(caps.fingerprint)
      return {
        status: 200,
        body:
          action.type === 'prepare' || action.type === 'restore_prepare'
            ? { id: action.id, files: [{ source: 'saved', destination: action.type }] }
            : context.view,
      }
    },
  }
  await restorePensaProject(
    members,
    PENSA_ACTOR,
    context,
    pensaId(45),
    { requestId: pensaId(30), baseRevisionId: pensaId(31), saveRevision: '7' },
    {
      refreshContext: async () => fresh,
      copyFiles: async () => {
        calls.push('copy')
      },
    },
  )
  expect(calls).toEqual(['prepare', 'copy', 'commit', 'restore_prepare', 'copy', 'restore_commit'])
  expect(fingerprints).toEqual([
    context.capabilities.fingerprint,
    fresh.capabilities.fingerprint,
    fresh.capabilities.fingerprint,
    fresh.capabilities.fingerprint,
  ])
})

// Virada, lote V2: a cópia e a restauração gravam no armazenamento antigo. Na pausa da fonte, o
// Members devolve 503 CREATION_SOURCE_MIGRATING com retry-after; a recusa segue com o código e a
// espera, para o cliente guardar o pedido e tentar de novo. A frase continua a do passo.
type ProtectResponse = Awaited<ReturnType<PensaClient['pensaProtect']>>
/** O corpo de erro do Members não é o tipo do sucesso: a prova o entrega como a rede entregaria. */
const MIGRATING = {
  status: 503,
  body: { error: { code: 'CREATION_SOURCE_MIGRATING', message: 'Pausa.' } },
  retryAfter: '45',
} as unknown as ProtectResponse

test.each([
  ['prepare', 'Não consegui preparar a cópia.'],
  ['commit', 'Não consegui confirmar a cópia.'],
] as const)('the source pause on %s keeps its code and retry-after', async (step, message) => {
  const context = pensaContext()
  const calls: string[] = []
  const members: Pick<PensaClient, 'pensaProtect'> = {
    pensaProtect: async (_actor, _id, action) => {
      calls.push(action.type)
      if (action.type === step) return MIGRATING
      return {
        status: 200,
        body: action.type === 'prepare' ? { id: action.id, files: [] } : context.view,
      }
    },
  }
  let refused: unknown = null
  try {
    await protectPensaProject(
      members,
      PENSA_ACTOR,
      context,
      { requestId: pensaId(30), baseRevisionId: pensaId(31), saveRevision: '7' },
      { refreshContext: async () => context, copyFiles: async () => {} },
    )
  } catch (error) {
    refused = error
  }
  expect(refused).toMatchObject({
    code: 'CREATION_SOURCE_MIGRATING',
    status: 503,
    retryAfter: '45',
  })
  expect((refused as Error).message).toContain(message)
  // A cópia que não confirmou é abortada, como em qualquer recusa.
  expect(calls).toEqual(step === 'prepare' ? ['prepare'] : ['prepare', 'commit', 'abort'])
})

test('the source pause on restore_prepare keeps its code; a missing retry-after becomes 30', async () => {
  const context = pensaContext()
  const members: Pick<PensaClient, 'pensaProtect'> = {
    pensaProtect: async (_actor, _id, action) =>
      action.type === 'restore_prepare'
        ? { status: 503, body: MIGRATING.body }
        : {
            status: 200,
            body: action.type === 'prepare' ? { id: action.id, files: [] } : context.view,
          },
  }
  let refused: unknown = null
  try {
    await restorePensaProject(
      members,
      PENSA_ACTOR,
      context,
      pensaId(45),
      { requestId: pensaId(30), baseRevisionId: pensaId(31), saveRevision: '7' },
      { refreshContext: async () => context, copyFiles: async () => {} },
    )
  } catch (error) {
    refused = error
  }
  expect(refused).toMatchObject({
    code: 'CREATION_SOURCE_MIGRATING',
    status: 503,
    retryAfter: '30',
  })
  expect((refused as Error).message).toContain('Não consegui preparar a restauração.')
})

test('another 503 keeps the old code and carries no retry-after', async () => {
  const context = pensaContext()
  const members: Pick<PensaClient, 'pensaProtect'> = {
    pensaProtect: async () =>
      ({
        status: 503,
        body: { error: { code: 'OTHER' } },
        retryAfter: '9',
      }) as unknown as ProtectResponse,
  }
  let refused: unknown = null
  try {
    await protectPensaProject(
      members,
      PENSA_ACTOR,
      context,
      { requestId: pensaId(30), baseRevisionId: pensaId(31), saveRevision: '7' },
      { refreshContext: async () => context },
    )
  } catch (error) {
    refused = error
  }
  expect(refused).toMatchObject({ code: 'CHECKPOINT_UNAVAILABLE', status: 503 })
  expect((refused as { retryAfter?: string }).retryAfter).toBeUndefined()
})

// Limite registrado (lote V2): a pausa entre restore_prepare e restore_commit recebe o 503 no commit e
// o BFF aborta a operação (o abort não grava no V1, então passa mesmo na pausa). A operação fica
// cancelada e não vence sozinha; repetir o mesmo requestId recebe 409 e o Pensa começa outro pedido.
test('the source pause on restore_commit aborts the waiting restore and keeps the pause code', async () => {
  const context = pensaContext()
  const calls: string[] = []
  const members: Pick<PensaClient, 'pensaProtect'> = {
    pensaProtect: async (_actor, _id, action) => {
      calls.push(action.type)
      if (action.type === 'restore_commit') return MIGRATING
      return {
        status: 200,
        body:
          action.type === 'prepare' || action.type === 'restore_prepare'
            ? { id: action.id, files: [] }
            : context.view,
      }
    },
  }
  let refused: unknown = null
  try {
    await restorePensaProject(
      members,
      PENSA_ACTOR,
      context,
      pensaId(45),
      { requestId: pensaId(30), baseRevisionId: pensaId(31), saveRevision: '7' },
      { refreshContext: async () => context, copyFiles: async () => {} },
    )
  } catch (error) {
    refused = error
  }
  expect(refused).toMatchObject({ code: 'CREATION_SOURCE_MIGRATING', status: 503 })
  expect(calls).toEqual(['prepare', 'commit', 'restore_prepare', 'restore_commit', 'abort'])
})
