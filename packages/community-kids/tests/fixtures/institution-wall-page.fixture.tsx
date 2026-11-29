import { expect, mock, test } from 'bun:test'
import type { MyWallsView } from '@sistemazero/core/institutions'

/**
 * Roda num processo próprio (`tests/institution-wall-page.test.tsx`): os doubles dos módulos do
 * servidor não podem vazar para os outros arquivos do pacote. A página `/murais/[instituicao]`
 * (lote 17) confere o uuid, procura o mural na lista da criança (`GET /hub/my-walls`) e, fora da
 * lista, responde 404; a leitura que falha mostra o "tente de novo".
 */

const SCHOOL = '0b6f2c1e-8d4a-4c3b-9a71-2f5e8d9c1a00'
const OTHER = '5a6b7c8d-9e0f-4a1b-8c2d-3e4f5a6b7c8d'

const state: { walls: MyWallsView | null; studio: boolean } = {
  walls: {
    creators: 'not-in-plan',
    walls: [
      {
        slug: `mural-${SCHOOL}`,
        kind: 'instituicao',
        institution: { id: SCHOOL, kind: 'escola', name: 'Colégio Araucária' },
        segment: 'anos-finais',
        canPublish: true,
        paused: false,
      },
    ],
    defaultWall: `mural-${SCHOOL}`,
  },
  studio: true,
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
  verifyAccessToken: async () => null,
  getAccessToken: async () => null,
  getRefreshToken: async () => null,
  setSessionCookies: async () => undefined,
  clearSessionCookies: async () => undefined,
}))
mock.module('@/server/hub', () => ({ getMyWallsReadonly: async () => state.walls }))
mock.module('@/server/remix-tier', () => ({ loadRemixTier: async () => null }))
mock.module('@/server/creator-journey', () => ({
  getCreativeTools: async () => ({
    tools: [{ id: 'estudio-completo', state: state.studio ? 'available' : 'not-included' }],
  }),
  getCreatorJourney: async () => null,
}))
const nav = await import('next/navigation')
mock.module('next/navigation', () => ({
  ...nav,
  notFound: () => {
    throw new Error('not-found')
  },
}))

const page = (await import('../../src/app/(app)/murais/[instituicao]/page')).default
const call = (id: string) => page({ params: Promise.resolve({ instituicao: id }) })

type Element = { type: unknown; props: Record<string, unknown> }

test('a página do mural da instituição', async () => {
  // O id que não é uuid nem chega à lista.
  await expect(call('nao-e-uuid')).rejects.toThrow('not-found')
  // Outra instituição (fora da lista da criança): 404, sem revelar nada.
  await expect(call(OTHER)).rejects.toThrow('not-found')

  const found = (await call(SCHOOL)) as Element
  expect(found.props.slug).toBe(`mural-${SCHOOL}`)
  expect(found.props.mode).toBe('wall')
  expect(found.props.challenge).toBeNull()
  expect(found.props.institutionWall).toMatchObject({
    label: 'Mural da escola',
    publishHref: '/criar',
    wall: { slug: `mural-${SCHOOL}` },
  })

  // Sem o Estúdio no menu, sem "Publicar um jogo".
  state.studio = false
  const noStudio = (await call(SCHOOL)) as Element
  expect(noStudio.props.institutionWall).toMatchObject({ publishHref: null })

  // A leitura dos murais falhou: o "tente de novo", nunca um 404 de mentira.
  state.walls = null
  const unavailable = (await call(SCHOOL)) as Element
  expect(unavailable.props.title).toBe('Mural')
  expect('slug' in unavailable.props).toBe(false)
})
