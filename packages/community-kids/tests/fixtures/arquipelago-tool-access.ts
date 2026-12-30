import { expect, mock, test } from 'bun:test'
import { moldaToolAccessFromTools } from '@sistemazero/member-shell/lib/learner-tools'
import { PINTA_TOOL_PRESETS } from '@sistemazero/pinta/assets'
import { studioRecordedSpeechAllowed } from '../../src/lib/recorded-speech'
import { kidsTools, kidsToolsInBand } from '../learner-tools-fixtures'

let perfil = true
let suporte = false
// A equipe no perfil da própria conta (a prévia da equipe só vale na staging).
let equipe = false
const portaDoEstudio: Array<{ catalog: string }> = []
let learner: ReturnType<typeof kidsTools> | null = null
// Uma criança com o Molda básico: o intermediário e o profissional chegam em faixas à frente.
const comMoldaBasico = kidsTools(['studio', 'pinta', 'molda'])
let tools: Array<{ id: string; state: string; studioCurriculum?: string }> = []
// A chave "Falas gravadas" dos pais na gamificação lida pela rota (proteção do menor, 07/12/2026).
let recordedVoices = false
mock.module('server-only', () => ({}))
mock.module('@/server/session', () => ({
  getSession: async () =>
    perfil
      ? {
          activeProfile: { id: 'crianca', accountId: 'conta' },
          id: 'crianca',
          role: equipe ? 'staff' : 'customer',
          status: 'active',
          kids: { kind: 'student' },
          ...(suporte ? { act: { sub: 'equipe', mode: 'write' } } : {}),
        }
      : null,
}))
mock.module('@/server/creative-tools', () => ({
  getCreativeTools: async () => ({
    tools,
    learner,
    gamification: { parentControls: { recordedVoices } },
  }),
}))
mock.module('@/server/members', () => ({
  getStudioUnlocksReadonly: async () => ({ status: 200, body: { blocks: [] } }),
  // O Members só marca a prévia para a equipe (o `free-options` dela).
  studioFreeOptionsReadonly: async () => ({
    status: 200,
    body: equipe ? { teamPreview: true } : {},
  }),
}))
mock.module('@/server/studio-gate', () => ({
  studioGate: (tools: { catalog: string }) => {
    portaDoEstudio.push({ catalog: tools.catalog })
    return { kind: 'open', tier: { freeStudio: true } }
  },
}))
mock.module('@/server/studio-services', () => ({
  // A regra real do gravador sobre o que a rota repassa (a sessão e a gamificação).
  prepareStudioServices:
    () =>
    async (
      session: Parameters<typeof studioRecordedSpeechAllowed>[0],
      _learner: unknown,
      gamification: Parameters<typeof studioRecordedSpeechAllowed>[1],
    ) => ({
      zappyEnabled: false,
      recordedSpeechAllowed: studioRecordedSpeechAllowed(session, gamification),
    }),
}))
const { GET } = await import('../../src/app/api/arquipelago/ferramentas/[ferramenta]/route')
const requisitar = (ferramenta: string) =>
  GET(new Request('http://local'), { params: Promise.resolve({ ferramenta }) })

test('avatar é livre para o perfil autenticado, mas suporte não edita e resposta não usa cache', async () => {
  perfil = false
  expect((await requisitar('avatar')).status).toBe(401)
  perfil = true
  suporte = false
  tools = []
  const r = await requisitar('avatar')
  expect(await r.json()).toEqual({ situacao: 'disponivel', viewerId: 'crianca' })
  expect(r.headers.get('cache-control')).toBe('private, no-store')
  suporte = true
  expect(await (await requisitar('avatar')).json()).toEqual({ situacao: 'bloqueada' })
  suporte = false
})
test('somente perfil autenticado consulta as ferramentas', async () => {
  perfil = false
  expect((await requisitar('pinta')).status).toBe(401)
  perfil = true
  expect((await requisitar('inexistente')).status).toBe(404)
})
test('respeita as ferramentas da faixa, o produto, a paleta e a indisponibilidade', async () => {
  tools = [
    { id: 'pinta', state: 'available' },
    { id: 'molda', state: 'band-locked' },
    { id: 'estudio-completo', state: 'available', studioCurriculum: 'empty' },
  ]
  // Sem a leitura das ferramentas, o Pinta do jogo não abre completo por engano.
  expect((await requisitar('pinta')).status).toBe(503)
  // A Faísca recebe o Pinta essencial da faixa; o Construtor, a caixa inteira (`null`).
  learner = kidsToolsInBand('faisca')
  expect(await (await requisitar('pinta')).json()).toEqual({
    situacao: 'disponivel',
    viewerId: 'crianca',
    studioAvailable: false,
    pintaAllowTools: [...PINTA_TOOL_PRESETS.essencialDaFaixa],
    creatorBand: 'faisca',
  })
  learner = kidsToolsInBand('construtor')
  expect(await (await requisitar('pinta')).json()).toMatchObject({ pintaAllowTools: null })
  learner = null
  expect(await (await requisitar('molda')).json()).toEqual({
    situacao: 'bloqueada',
    creatorBand: null,
  })
  tools[1]!.state = 'available'
  expect((await requisitar('molda')).status).toBe(503)
  learner = comMoldaBasico
  expect(await (await requisitar('molda')).json()).toEqual({
    situacao: 'disponivel',
    viewerId: 'crianca',
    toolAccess: moldaToolAccessFromTools(comMoldaBasico) ?? null,
    creatorBand: 'construtor',
    studioAvailable: false,
  })
  learner = null
  expect(await (await requisitar('estudio')).json()).toEqual({
    situacao: 'bloqueada',
    creatorBand: null,
  })
  tools = [{ id: 'estudio-completo', state: 'available', studioCurriculum: 'ready' }]
  learner = comMoldaBasico
  expect(await (await requisitar('estudio')).json()).toMatchObject({
    situacao: 'disponivel',
    studioConfig: {
      viewerId: 'crianca',
      tier: { freeStudio: true },
      recordedSpeechAllowed: false,
    },
  })
  // Com a chave dos pais ligada, o Estúdio do jogo recebe o gravador das falas.
  recordedVoices = true
  expect(await (await requisitar('estudio')).json()).toMatchObject({
    studioConfig: { recordedSpeechAllowed: true },
  })
  recordedVoices = false
  learner = null
  tools = [{ id: 'pinta', state: 'unavailable' }]
  expect((await requisitar('pinta')).status).toBe(503)
  suporte = true
  expect(await (await requisitar('pinta')).json()).toEqual({ situacao: 'bloqueada' })
  suporte = false
})
test('a equipe no perfil da própria conta abre o Estúdio do jogo inteiro na staging; a criança não', async () => {
  const antes = process.env.RAILWAY_ENVIRONMENT_NAME
  process.env.RAILWAY_ENVIRONMENT_NAME = 'staging'
  try {
    tools = [{ id: 'estudio-completo', state: 'available', studioCurriculum: 'ready' }]
    learner = kidsTools(['studio', 'pinta'])
    portaDoEstudio.length = 0
    equipe = true
    expect(await (await requisitar('estudio')).json()).toMatchObject({
      situacao: 'disponivel',
      studioConfig: { showExamples: true, showPythonCreation: true },
    })
    expect(portaDoEstudio).toEqual([{ catalog: 'all' }])
    // A criança de qualquer família segue com as conquistas dela (sem Python conquistado).
    equipe = false
    expect(await (await requisitar('estudio')).json()).toMatchObject({
      studioConfig: { showExamples: false, showPythonCreation: false },
    })
    expect(portaDoEstudio.at(-1)).toEqual({ catalog: 'earned' })
  } finally {
    equipe = false
    learner = null
    if (antes === undefined) delete process.env.RAILWAY_ENVIRONMENT_NAME
    else process.env.RAILWAY_ENVIRONMENT_NAME = antes
  }
})
