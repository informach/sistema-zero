import { expect, mock, test } from 'bun:test'
import type { LearnerToolsView } from '@sistemazero/core/creator-tools'
import { STUDIO_UNRELEASED_EXTENSION_IDS } from '@sistemazero/core/studio/unreleased-extensions'
import { allCatalogExtensions } from '@sistemazero/studio/earned-extensions'

const regular = {
  id: crypto.randomUUID(),
  regularSessionId: crypto.randomUUID(),
  app: 'familia',
  status: 'active',
  role: 'admin',
}
let session: object = regular
let reads = 0
const tools: LearnerToolsView = {
  band: 'realizador',
  capabilities: ['studio', 'pinta'],
  upcoming: [],
  catalog: 'earned',
}
mock.module('server-only', () => ({}))
mock.module('../../src/server/session', () => ({ getSession: async () => session }))
mock.module('../../src/server/shell-context', () => ({
  shell: {
    members: {
      checkCreativeToolsAccessReadonly: async () => ({
        status: 200,
        body: { access: { 'estudio-completo': true } },
      }),
      getGamificationReadonly: async () => ({ status: 200, body: { tools } }),
      getStudioUnlocksReadonly: async () => {
        reads++
        return { status: 200, body: { blocks: [] } }
      },
    },
  },
}))
const { getCreativeToolsState } = await import('../../src/server/creative-tools')
test('o passe fica no Estúdio do Família e não sobrevive à mudança de sessão', async () => {
  for (const role of ['admin', 'superadmin']) {
    session = { ...regular, role }
    const state = await getCreativeToolsState()
    expect(state).toMatchObject({
      kind: 'ready',
      studioAvailable: true,
      showJavaScriptCreation: true,
      showPythonCreation: true,
      tier: {
        allowedModes: ['blocks', 'bridge'],
        pro: true,
        presentationPolicy: { catalog: 'all' },
      },
    })
    if (state.kind !== 'ready') throw Error('Estúdio indisponível')
    expect(state.tier.allowBlocks).toBeUndefined()
    expect(state.tier.allowedExtensions).toEqual(
      allCatalogExtensions().filter((id) => !STUDIO_UNRELEASED_EXTENSION_IDS.includes(id)),
    )
    expect(state.tools).toEqual(tools)
    expect(reads).toBe(0)
  }
  for (const extra of [
    { role: 'staff' },
    { role: 'customer' },
    { app: 'escola' },
    { app: 'kids' },
    { regularSessionId: undefined },
    { activeProfile: {} },
    { kids: { kind: 'student' } },
    { status: 'inactive' },
    { act: { mode: 'write' } },
  ]) {
    session = { ...regular, ...extra }
    expect(await getCreativeToolsState()).toMatchObject({
      kind: 'ready',
      studioAvailable: false,
      showJavaScriptCreation: false,
      showPythonCreation: false,
      tier: { allowBlocks: [], pro: false },
    })
  }
})
