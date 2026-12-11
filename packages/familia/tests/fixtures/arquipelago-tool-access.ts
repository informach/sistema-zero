import { expect, mock, test } from 'bun:test'
import type { CreatorCapability, LearnerToolsView } from '@sistemazero/core/creator-tools'

let avatarSession: { id: string; act?: object } | null = null

let state:
  | { kind: 'unavailable' | 'readonly' }
  | {
      kind: 'ready'
      session: { id: string; role?: string; act?: object }
      access: { pinta: boolean; molda: boolean }
      tools: LearnerToolsView & { capabilities: CreatorCapability[] }
      studioAvailable: boolean
      tier: object
      showPythonCreation: boolean
    } = { kind: 'unavailable' }
mock.module('server-only', () => ({}))
mock.module('@/server/session', () => ({ getSession: async () => avatarSession }))
mock.module('@/server/creative-tools', () => ({ getCreativeToolsState: async () => state }))
mock.module('@/server/creator-services', () => ({
  getAdultCreatorServices: async () => ({ zappyEnabled: false }),
}))
const { GET } = await import('../../src/app/api/arquipelago/ferramentas/[ferramenta]/route')
const requisitar = (ferramenta: string) =>
  GET(new Request('http://local'), { params: Promise.resolve({ ferramenta }) })

test('avatar adulto exige sessão, independe dos produtos criativos e recusa suporte', async () => {
  expect((await requisitar('avatar')).status).toBe(401)
  avatarSession = { id: 'adulto' }
  const r = await requisitar('avatar')
  expect(await r.json()).toEqual({ situacao: 'disponivel', viewerId: 'adulto' })
  expect(r.headers.get('cache-control')).toBe('private, no-store')
  avatarSession.act = { sub: 'equipe' }
  expect(await (await requisitar('avatar')).json()).toEqual({ situacao: 'bloqueada' })
  avatarSession = null
})
test('respeita produto, ferramentas da faixa, paleta e indisponibilidade da comunidade adulta', async () => {
  expect((await requisitar('pinta')).status).toBe(503)
  expect((await requisitar('inexistente')).status).toBe(404)
  state = { kind: 'readonly' }
  expect(await (await requisitar('pinta')).json()).toEqual({ situacao: 'bloqueada' })
  state = {
    kind: 'ready',
    session: { id: 'adulto' },
    access: { pinta: true, molda: true },
    tools: { band: 'realizador', capabilities: ['pinta'], upcoming: [], catalog: 'earned' },
    studioAvailable: false,
    tier: { freeStudio: true },
    showPythonCreation: false,
  }
  expect(await (await requisitar('pinta')).json()).toEqual({
    situacao: 'disponivel',
    viewerId: 'adulto',
    creatorBand: 'realizador',
    studioAvailable: false,
  })
  expect(await (await requisitar('molda')).json()).toEqual({
    situacao: 'bloqueada',
    creatorBand: 'realizador',
  })
  state.tools.capabilities.push('molda', 'molda-intermediate', 'molda-professional')
  expect(await (await requisitar('molda')).json()).toEqual({
    situacao: 'disponivel',
    viewerId: 'adulto',
    toolAccess: null,
    creatorBand: 'realizador',
    studioAvailable: false,
  })
  expect(await (await requisitar('estudio')).json()).toEqual({
    situacao: 'bloqueada',
    creatorBand: 'realizador',
  })
  state.studioAvailable = true
  expect(await (await requisitar('estudio')).json()).toMatchObject({
    situacao: 'disponivel',
    studioConfig: { viewerId: 'adulto', tier: { freeStudio: true } },
  })
  state.session.act = { sub: 'equipe', mode: 'write' }
  expect(await (await requisitar('estudio')).json()).toEqual({ situacao: 'bloqueada' })
})
