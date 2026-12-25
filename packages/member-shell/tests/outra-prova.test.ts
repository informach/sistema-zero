import { expect, mock, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { ActivityAttemptCard } from '@sistemazero/core/activity-attempts'
import {
  acharOutraProva,
  proximaProva,
  rotuloDaProxima,
} from '../src/components/activity-library/outra-prova'
import type { SessionUser } from '../src/lib/types'

mock.module('server-only', () => ({}))
const { createActivityPlayerRoutes } = await import('../src/routes/activity-player')

const [um, dois, tres] = ['um', 'dois', 'tres'].map((id) => ({ id })) as [
  { id: string },
  { id: string },
  { id: string },
]
const cartao = (
  variantId: string | undefined,
  mais: Partial<ActivityAttemptCard> = {},
): ActivityAttemptCard => ({
  attemptId: `tentativa-${variantId}`,
  activityId: 'atividade',
  libraryId: 'biblioteca',
  activityTitle: 'Simulado final de Computação',
  state: 'completed',
  sharedSessionId: null,
  updatedAt: '2026-12-25T12:00:00.000Z',
  variantId,
  ...mais,
})

test('a próxima é a forma ainda não entregue; com todas entregues, a mais antiga', () => {
  // Com uma forma só, é ela mesma, de novo.
  expect(proximaProva([um], [cartao('um')])).toBe('um')
  expect([[um], [um, dois]].map(rotuloDaProxima)).toEqual(['Fazer de novo', 'Fazer outra prova'])
  expect(proximaProva([um, dois], [])).toBe('um')
  expect(proximaProva([um, dois], [cartao('um')])).toBe('dois')
  expect(proximaProva([um, dois], [cartao('dois')])).toBe('um')
  // O histórico vem da entrega mais nova para a mais antiga.
  expect(proximaProva([um, dois], [cartao('dois'), cartao('um')])).toBe('um')
  expect(proximaProva([um, dois], [cartao('um'), cartao('dois')])).toBe('dois')
  expect(proximaProva([um, dois, tres], [cartao('um'), cartao('dois')])).toBe('tres')
  expect(proximaProva([um, dois, tres], [cartao('tres'), cartao('um'), cartao('dois')])).toBe(
    'dois',
  )
  // Aberta, em dupla ou de uma forma que saiu da atividade não conta como entrega.
  expect(
    proximaProva(
      [um, dois],
      [
        cartao('um', { state: 'paused' }),
        cartao('um', { sharedSessionId: 'dupla' }),
        cartao('antiga'),
      ],
    ),
  ).toBe('um')
})

function api(historico: ActivityAttemptCard[], ficha: Record<string, unknown> = {}) {
  const comecos: unknown[] = []
  return {
    comecos,
    sheet: async () => ({
      current: true,
      withdrawn: false,
      variants: [um, dois],
      libraryAccess: { libraryLicenseId: 'licenca' },
      ...ficha,
    }),
    history: async () => historico,
    start: async (pedido: unknown) => {
      comecos.push(pedido)
      return { attempt: { id: 'nova' } } as never
    },
  }
}
const prova = { activityId: 'atividade', revisionId: 'revisao' }

test('no resultado, a outra prova começa pela forma que falta; a aberta continua; a única se repete', async () => {
  const abertas: string[] = []
  const abrir = (id: string) => void abertas.push(id)
  const nova = api([cartao('um')])
  const outra = await acharOutraProva(nova, prova, abrir)
  expect(outra?.rotulo).toBe('Fazer outra prova')
  await outra?.abrir()
  expect(nova.comecos).toEqual([
    { revisionId: 'revisao', variantId: 'dois', libraryLicenseId: 'licenca' },
  ])
  const aberta = api([cartao('dois', { state: 'paused' }), cartao('um')])
  await (await acharOutraProva(aberta, prova, abrir))?.abrir()
  expect(aberta.comecos).toEqual([])
  const sozinha = api([cartao('um')], { variants: [um] })
  const deNovo = await acharOutraProva(sozinha, prova, abrir)
  expect(deNovo?.rotulo).toBe('Fazer de novo')
  await deNovo?.abrir()
  expect(sozinha.comecos).toEqual([
    { revisionId: 'revisao', variantId: 'um', libraryLicenseId: 'licenca' },
  ])
  expect(abertas).toEqual(['nova', 'tentativa-dois', 'nova'])
})

test('retirada, com edição mais nova ou sem licença, não há como fazer outra vez', async () => {
  for (const ficha of [
    { variants: [] },
    { withdrawn: true },
    { current: false },
    { libraryAccess: null },
  ])
    expect(await acharOutraProva(api([cartao('um')], ficha), prova, () => {})).toBeNull()
})

test('BFF: o histórico só passa junto da atividade', async () => {
  const chamadas: unknown[] = []
  const perfil = randomUUID()
  const aluno: SessionUser = {
    id: perfil,
    email: 'fixture@example.invalid',
    firstName: 'Fixture',
    lastName: '',
    role: 'customer',
    status: 'active',
    kids: {
      kind: 'student',
      sessionId: randomUUID(),
      deviceId: randomUUID(),
      grantId: randomUUID(),
    },
    activeProfile: { accountId: randomUUID() },
  }
  const recusa = async (): Promise<never> => {
    throw new Error('Sem arquivos aqui')
  }
  const rotas = createActivityPlayerRoutes({
    session: { getSession: async () => aluno },
    storage: { read: recusa, create: recusa },
    gateway: async (path, { query }) => {
      chamadas.push([path, query])
      return { status: 200, body: [] }
    },
  })
  const ler = async (query: string) =>
    (await rotas.attempts.GET(new Request(`http://fixture/api/bibliotecas/tentativas${query}`)))
      .status
  const activityId = randomUUID()
  expect(await ler(`?activityId=${activityId}&history=true`)).toBe(200)
  expect(await ler(`?activityId=${activityId}`)).toBe(200)
  expect(chamadas).toEqual([
    ['/members/activity-attempts', { activityId, history: 'true' }],
    ['/members/activity-attempts', { activityId }],
  ])
  for (const query of [
    '?history=true',
    `?libraryId=${randomUUID()}&history=true`,
    `?activityId=${activityId}&history=1`,
  ])
    expect(await ler(query)).toBe(400)
  expect(chamadas).toHaveLength(2)
})
