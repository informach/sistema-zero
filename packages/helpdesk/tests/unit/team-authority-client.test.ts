import { expect, test } from 'bun:test'
import { TeamOperationContext } from '../../src/domain/team/team-operation-context'
import { FakeTeamAuthority } from '../fakes/team-authority'

const actor = {
  userId: '99999999-9999-4999-8999-999999999999',
  displayName: 'Operador',
  role: 'admin',
  status: 'active',
  regularSessionId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  sessionExpiresAt: '2030-01-01T00:00:00.000Z',
}
test('consumidor recusa hash alterado e eco de outra operação sem emprestar autorização', async () => {
  for (const change of ['hash', 'operation']) {
    const fake = new FakeTeamAuthority()
    await expect(
      TeamOperationContext.resolve(
        actor,
        [],
        {
          read: async (request, window) => {
            const frame = await fake.read(request, window)
            return change === 'hash'
              ? { ...frame, snapshotHash: '0'.repeat(64) }
              : {
                  ...frame,
                  request: {
                    ...frame.request,
                    operationId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
                  },
                }
          },
        },
        () => new Date(),
      ),
    ).rejects.toMatchObject({ code: 'TEAM_AUTHORITY_UNAVAILABLE' })
  }
})
test('consumidor conserva prazo original e rejeita relógio regressivo entre fontes', async () => {
  const fake = new FakeTeamAuthority()
  let at = Date.now()
  const context = await TeamOperationContext.resolve(actor, [], fake, () => new Date(at))
  at -= 1
  expect(() => context.assertCurrent()).toThrow()
  at += 2
  expect(() => context.assertCurrent()).toThrow()
})
