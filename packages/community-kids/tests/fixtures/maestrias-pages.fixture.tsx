import { expect, mock, test } from 'bun:test'
import type { CreatorMasteriesResponse } from '@sistemazero/member-shell/lib/mastery'
import { renderToStaticMarkup } from 'react-dom/server'

/**
 * Revisão do C3: sem a classificação do perfil no Auth, as Maestrias respondem 200 com
 * `accessUnavailable` (nunca 5xx). As duas páginas mostram o aviso de indisponível que já existia,
 * nunca "precisa de acesso ativo".
 */
mock.module('server-only', () => ({}))
mock.module('next/navigation', () => ({
  notFound: () => {
    throw new Error('not-found')
  },
  redirect: (path: string) => {
    throw new Error(`redirect:${path}`)
  },
  useRouter: () => ({ refresh() {}, push() {}, replace() {}, prefetch() {} }),
  usePathname: () => '/maestrias',
  useSearchParams: () => new URLSearchParams(),
}))
const masteries: CreatorMasteriesResponse = {
  configured: true,
  policyVersion: 1,
  hasAccess: false,
  accessUnavailable: true,
  areas: [],
}
mock.module('@/server/members', () => ({
  getGamificationReadonly: async () => ({ status: 503, body: null }),
  listMyCourses: async () => ({ status: 200, body: { viewMode: 'study', courses: [] } }),
}))
mock.module('@/server/shell', () => ({
  shell: {
    members: {
      getCreatorMasteriesReadonly: async () => ({ status: 200, body: masteries }),
      listCatalog: async () => ({ status: 200, body: { courses: [] } }),
      getCreatorMasteryEvidenceReadonly: async () => ({ status: 200, body: { evidence: [] } }),
    },
  },
}))

test('as Maestrias sem a classificação do perfil mostram o aviso de indisponível', async () => {
  const { default: MasteriesPage } = await import('../../src/app/(app)/maestrias/page')
  const hub = renderToStaticMarkup(await MasteriesPage())
  expect(hub).toContain('Não conseguimos consultar suas Maestrias agora.')
  expect(hub).not.toContain('acesso ativo')
  const { default: MasteryPage } = await import('../../src/app/(app)/maestrias/[areaId]/page')
  const area = renderToStaticMarkup(
    await MasteryPage({ params: Promise.resolve({ areaId: 'logica' }) }),
  )
  expect(area).toContain('Não foi possível consultar esta área agora.')
  expect(area).not.toContain('acesso ativo')
}, 60000)
