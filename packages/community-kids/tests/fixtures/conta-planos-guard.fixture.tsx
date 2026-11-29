import { expect, mock, test } from 'bun:test'

/**
 * Roda num processo próprio (`tests/conta-planos.test.tsx`): os doubles dos módulos do servidor não
 * podem vazar para os outros arquivos do pacote. A sessão é a da CRIANÇA; as páginas Conta e Planos
 * precisam mandar ao login do responsável antes de ler qualquer plano, preço ou oferta.
 */

const reads: string[] = []
const record =
  (name: string) =>
  async (..._args: unknown[]) => {
    reads.push(name)
    return null
  }

mock.module('server-only', () => ({}))
mock.module('@/server/session', () => ({
  getSession: async () => ({
    id: 'perfil-1',
    email: 'crianca@example.test',
    firstName: 'Theo',
    lastName: '',
    role: 'customer',
    status: 'active',
    kids: { kind: 'student', sessionId: 's', deviceId: 'd', grantId: 'g' },
    activeProfile: { accountId: 'conta-1', name: 'Theo' },
  }),
  verifyAccessToken: record('verifyAccessToken'),
  getAccessToken: record('getAccessToken'),
  getRefreshToken: record('getRefreshToken'),
  setSessionCookies: record('setSessionCookies'),
  clearSessionCookies: record('clearSessionCookies'),
}))
mock.module('@/server/family-plans', () => ({
  readFamilyPlanOptions: record('readFamilyPlanOptions'),
}))
mock.module('@/server/institution-enrollments', () => ({
  readInstitutionCode: record('readInstitutionCode'),
  readEnrollmentOptions: record('readEnrollmentOptions'),
  readEnrollment: record('readEnrollment'),
  readEnrollmentFollowUp: record('readEnrollmentFollowUp'),
  readChildPlans: record('readChildPlans'),
  listEnrollments: record('listEnrollments'),
  readFamilyPlan: record('readFamilyPlan'),
  readCodePlanOffers: record('readCodePlanOffers'),
  readCommunityOffer: record('readCommunityOffer'),
}))
mock.module('@/server/members', () => ({
  getProfileAllowanceReadonly: record('getProfileAllowanceReadonly'),
}))
mock.module('@/server/profiles', () => ({ listReadonly: record('listReadonly') }))
mock.module('@/server/auth', () => ({ getMeReadonly: record('getMeReadonly') }))
const nav = await import('next/navigation')
mock.module('next/navigation', () => ({
  ...nav,
  redirect: (url: string) => {
    throw new Error(`redirect:${url}`)
  },
}))

const conta = (await import('../../src/app/pais/conta/page')).default
const planos = (await import('../../src/app/pais/conta/planos/page')).default

test('Conta: a criança vai ao login do responsável, sem ler nada', async () => {
  reads.length = 0
  await expect(conta()).rejects.toThrow('redirect:/login/responsavel')
  expect(reads).toEqual([])
})

test('Planos: a criança vai ao login do responsável, sem ler nada', async () => {
  reads.length = 0
  await expect(planos()).rejects.toThrow(
    `redirect:/login/responsavel?next=${encodeURIComponent('/pais/conta/planos')}`,
  )
  expect(reads).toEqual([])
})
