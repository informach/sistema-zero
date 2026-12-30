import { afterEach, expect, mock, test } from 'bun:test'

/**
 * MP-44 (defeito 2 do aceite MP-22 de 30/12/2026): a rota do Pro (`/estudio/pro/[id]`) liga o
 * Multiplayer pelo MESMO portão do `/estudio` clássico: o laboratório ("Quatro jogadores") só com a
 * prévia da equipe (`studioToolsForSession` + `studioGalleryOptions`) e a aba "Jogar junto" só com
 * `childMayOpenRooms`. Roda à parte (`tests/estudio-pro-multiplayer.test.ts`): os mocks do Bun
 * valem para a suíte inteira.
 */
const crianca = {
  id: 'perfil-crianca',
  role: 'student',
  status: 'active',
  activeProfile: { accountId: 'conta-familia' },
  kids: { kind: 'student' },
}
const equipe = {
  id: 'perfil-equipe',
  role: 'staff',
  status: 'active',
  activeProfile: { accountId: 'conta-equipe' },
  kids: { kind: 'student' },
}
let session: Record<string, unknown> = crianca
let multiplayerHost = false
let freeOptionsReads = 0

mock.module('server-only', () => ({}))
mock.module('next/navigation', () => ({
  notFound: () => {
    throw new Error('not-found')
  },
  redirect: (path: string) => {
    throw new Error(`redirect:${path}`)
  },
  useRouter: () => ({ refresh() {}, push() {}, replace() {}, prefetch() {} }),
  usePathname: () => '/estudio/pro/jogo-pro',
  useSearchParams: () => new URLSearchParams(),
}))
mock.module('@/server/members', () => ({
  checkCreativeToolsAccessReadonly: async () => ({
    status: 200,
    body: { access: { 'estudio-completo': true } },
  }),
  // A equipe e a criança têm o mesmo catálogo da faixa: é a prévia do Members que abre o da equipe.
  getGamificationReadonly: async () => ({
    status: 200,
    body: {
      tools: {
        band: 'inventor',
        capabilities: ['studio', 'bridge', 'pro'],
        upcoming: [],
        catalog: 'earned',
      },
      parentControls: { multiplayerHost },
    },
  }),
  getStudioUnlocksReadonly: async () => ({
    status: 200,
    body: { blocks: ['sz_js_array_push'] },
  }),
  // A prova da prévia da equipe (`studio-preview.ts` lê `./members` por import dinâmico).
  studioFreeOptionsReadonly: async () => {
    freeOptionsReads++
    return { status: 200, body: { teamPreview: true } }
  },
}))
mock.module('@/server/session', () => ({ getSession: async () => session }))
mock.module('@/server/studio-services', () => ({
  prepareStudioServices: () => async () => ({}),
}))
// A página só monta o elemento; o editor de verdade é conferido em `studio-pro-editor.test.tsx`.
mock.module('@/components/kids/studio-pro-client', () => ({ StudioProClient: () => null }))

const page = (await import('../../src/app/(app)/estudio/pro/[id]/page')).default
const env = {
  railway: process.env.RAILWAY_ENVIRONMENT_NAME,
  family: process.env.MULTIPLAYER_FAMILY_CONTROLS,
}
afterEach(() => {
  session = crianca
  multiplayerHost = false
  for (const [key, value] of [
    ['RAILWAY_ENVIRONMENT_NAME', env.railway],
    ['MULTIPLAYER_FAMILY_CONTROLS', env.family],
  ] as const) {
    if (value === undefined) delete process.env[key]
    else process.env[key] = value
  }
})

type ProProps = { multiplayerLab?: unknown; multiplayerRooms?: unknown; projectId?: unknown }

async function proProps(): Promise<ProProps> {
  const element = (await page({
    params: Promise.resolve({ id: 'jogo-pro' }),
    searchParams: Promise.resolve({}),
  })) as { props: ProProps }
  return element.props
}

test('a equipe na staging recebe o laboratório na rota do Pro, como no Clássico', async () => {
  process.env.RAILWAY_ENVIRONMENT_NAME = 'staging'
  delete process.env.MULTIPLAYER_FAMILY_CONTROLS
  session = equipe
  const props = await proProps()
  expect(props.projectId).toBe('jogo-pro')
  expect(props.multiplayerLab).toBe(true)
  expect(props.multiplayerRooms).toBeUndefined()
})

test('a criança comum não recebe nada do Multiplayer na rota do Pro', async () => {
  process.env.RAILWAY_ENVIRONMENT_NAME = 'staging'
  session = crianca
  delete process.env.MULTIPLAYER_FAMILY_CONTROLS
  multiplayerHost = true
  freeOptionsReads = 0
  let props = await proProps()
  expect(props.multiplayerLab).toBe(false)
  expect(props.multiplayerRooms).toBeUndefined()
  // Aberto para as famílias, mas sem a chave do responsável: nada.
  process.env.MULTIPLAYER_FAMILY_CONTROLS = 'on'
  multiplayerHost = false
  props = await proProps()
  expect(props.multiplayerLab).toBe(false)
  expect(props.multiplayerRooms).toBeUndefined()
  // A prévia da equipe nem é pedida para quem não é da equipe.
  expect(freeOptionsReads).toBe(0)
})

test('a aba "Jogar junto" segue a mesma chave do Clássico (MP-45)', async () => {
  process.env.RAILWAY_ENVIRONMENT_NAME = 'staging'
  process.env.MULTIPLAYER_FAMILY_CONTROLS = 'on'
  session = crianca
  multiplayerHost = true
  const props = await proProps()
  expect(props.multiplayerLab).toBe(false)
  expect(props.multiplayerRooms).toBe('child')
})

test('suporte e produção não ligam o laboratório da equipe', async () => {
  process.env.RAILWAY_ENVIRONMENT_NAME = 'staging'
  process.env.MULTIPLAYER_FAMILY_CONTROLS = 'on'
  multiplayerHost = true
  // A sessão de suporte leva o papel do alvo; a prévia e as salas da criança ficam de fora.
  session = { ...equipe, act: { sub: 'suporte', mode: 'write' } }
  let props = await proProps()
  expect(props.multiplayerLab).toBe(false)
  expect(props.multiplayerRooms).toBeUndefined()
  process.env.RAILWAY_ENVIRONMENT_NAME = 'production'
  delete process.env.MULTIPLAYER_FAMILY_CONTROLS
  session = equipe
  props = await proProps()
  expect(props.multiplayerLab).toBe(false)
  expect(props.multiplayerRooms).toBeUndefined()
})
