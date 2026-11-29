import { expect, mock, test } from 'bun:test'

/**
 * Roda num processo próprio (`tests/codigo-cortesia.test.tsx`): os doubles dos módulos do servidor
 * não podem vazar para os outros arquivos do pacote. A sessão é a da CRIANÇA; a página da inscrição
 * pelo código (onde mora o passo do plano de cortesia, lote 16) precisa mandar ao login do
 * responsável antes de ler qualquer código, indicação, plano, preço ou oferta.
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
const nav = await import('next/navigation')
mock.module('next/navigation', () => ({
  ...nav,
  redirect: (url: string) => {
    throw new Error(`redirect:${url}`)
  },
}))

const codigo = (await import('../../src/app/pais/codigo/[codigo]/page')).default

test('inscrição pelo código: a criança vai ao login do responsável, sem ler nada', async () => {
  reads.length = 0
  await expect(codigo({ params: Promise.resolve({ codigo: 'GIRASSOL-CRIAR' }) })).rejects.toThrow(
    `redirect:/login/responsavel?next=${encodeURIComponent('/pais/codigo/GIRASSOL-CRIAR')}`,
  )
  expect(reads).toEqual([])
})
