import { afterAll, expect, mock, test } from 'bun:test'
import { AdultRemovalRecoveryClient } from '../src/app/admin/usuarios/adult-removal-recovery-client'
import type { SessionUser } from '../src/lib/types'

mock.module('server-only', () => ({}))
const originalSession = { ...(await import('../src/server/session')) }
const operator: SessionUser = {
  id: '22222222-2222-4222-8222-222222222222',
  firstName: 'Equipe',
  lastName: 'Prova',
  email: 'equipe@example.invalid',
  role: 'superadmin',
  status: 'active',
}
let session: SessionUser | null = operator
mock.module('../src/server/session', () => ({
  ...originalSession,
  getSession: async () => session,
}))
afterAll(() => mock.module('../src/server/session', () => originalSession))
const { default: Page } = await import('../src/app/admin/usuarios/remocao/[id]/page')
const accountId = '3d1c2f5e-7b8a-4c9d-8e0f-1a2b3c4d5e6f'
const render = (id = accountId) => Page({ params: Promise.resolve({ id }) })

test('retomada sem sessão redireciona ao login e outros papéis não abrem o acompanhamento', async () => {
  session = null
  await expect(render()).rejects.toThrow('NEXT_REDIRECT')
  for (const role of ['admin', 'staff', 'customer']) {
    session = { ...operator, role }
    await expect(render()).rejects.toThrow('NEXT_REDIRECT')
  }
})

test('página usa operador da sessão e alvo canônico sem depender da linha do usuário removido', async () => {
  session = operator
  const result = await render(accountId.toUpperCase())
  expect(result.type).toBe(AdultRemovalRecoveryClient)
  expect(result.props).toEqual({ targetId: accountId, operatorId: operator.id })
  await expect(render('sem-uuid')).rejects.toThrow('NEXT_HTTP_ERROR_FALLBACK;404')
})
