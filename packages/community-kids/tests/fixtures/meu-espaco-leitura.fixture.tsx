import { beforeEach, expect, mock, test } from 'bun:test'
import { Children, isValidElement, type ReactNode, Suspense } from 'react'

const contexto = mock()
const perfil = mock()
const liga = mock()
const mes = mock()
const acesso = mock()
const trilhas = mock()
const gamificacao = mock()

mock.module('server-only', () => ({}))
mock.module('next/headers', () => ({ cookies: async () => ({ get: () => undefined }) }))
mock.module('@/server/session', () => ({
  getSession: async () => ({ id: 'qa', activeProfile: { name: 'QA' } }),
}))
mock.module('@/server/shell-context', () => ({ shell: { auth: { getMyProfileReadonly: perfil } } }))
mock.module('@/server/platform-context', () => ({ getKidsPlatformContext: contexto }))
mock.module('@/server/members', () => ({
  getGamificationReadonly: gamificacao,
  getLeagueReadonly: liga,
  getRankingReadonly: mes,
  checkCreativeToolsAccessReadonly: acesso,
  getStudioUnlocksReadonly: async () => ({ status: 200, body: { blocks: ['sz_cv_andar'] } }),
  ageBandsReadonly: async () => null,
  getAvatarReadonly: async () => ({ status: 503 }),
  bandTracksReadonly: trilhas,
}))
const { default: abrirRanking } = await import('../../src/app/(app)/ranking/page')
const { default: abrir } = await import('../../src/app/(app)/perfil/page')
const { BlocosDoPerfil, lerBlocosDoPerfil } = await import('../../src/app/(app)/perfil/blocos')
const { Portas } = await import('../../src/components/kids/espaco/portas')

beforeEach(() => {
  for (const leitura of [contexto, perfil, liga, mes, acesso, trilhas, gamificacao])
    leitura.mockReset()
  contexto.mockResolvedValue({ presentationBand: 'faisca' })
  perfil.mockResolvedValue({ status: 200, body: { profile: { id: 'qa', name: 'QA' } } })
  gamificacao.mockResolvedValue({
    status: 200,
    body: {
      xp: 10,
      badges: [],
      streak: { current: 1, best: 1 },
      parentControls: { ranking: false },
    },
  })
  trilhas.mockResolvedValue(null)
  liga.mockResolvedValue({ status: 503 })
  mes.mockResolvedValue({ status: 503 })
  acesso.mockResolvedValue({ status: 200, body: { access: { pinta: true } } })
})

test('o perfil já começa com a faixa pendente e o ranking desligado da Faísca dispensa a liga', async () => {
  let informarFaixa!: () => void
  contexto.mockReturnValue(
    new Promise((resolve) => {
      informarFaixa = () => resolve({ presentationBand: 'faisca' })
    }),
  )
  const pagina = abrir()
  await Bun.sleep(0)
  expect(perfil).toHaveBeenCalledTimes(1)
  expect(gamificacao).toHaveBeenCalledTimes(1)
  expect(trilhas).not.toHaveBeenCalled()
  informarFaixa()
  await pagina
  expect(trilhas).toHaveBeenCalledTimes(1)
  expect(liga).not.toHaveBeenCalled()
  expect(mes).not.toHaveBeenCalled()
})

async function abrirComLiga() {
  contexto.mockResolvedValue({ presentationBand: 'construtor' })
  gamificacao.mockResolvedValue({
    status: 200,
    body: { xp: 10, streak: { current: 1, best: 1 }, parentControls: { ranking: true } },
  })
  const pagina = await abrir()
  const portas = Children.toArray(pagina.props.children).find(
    (item) => isValidElement(item) && item.type === Portas,
  )
  if (!isValidElement<{ portaDoRanking: ReactNode }>(portas)) throw new Error('Portas ausentes')
  const ranking = portas.props.portaDoRanking
  if (!isValidElement<{ children: ReactNode }>(ranking))
    throw new Error('Ranking bloqueou o perfil')
  expect(ranking.type).toBe(Suspense)
  const filho = ranking.props.children
  if (!isValidElement(filho) || typeof filho.type !== 'function') throw new Error('Porta ausente')
  return () => (filho.type as (props: unknown) => Promise<ReactNode>)(filho.props)
}

test('as portas já chegaram com a liga pendente e a posição do mês só completa a frase', async () => {
  let entregar!: () => void
  liga.mockReturnValue(
    new Promise((resolve) => {
      entregar = () => resolve({ status: 200, body: { myPosition: 2 } })
    }),
  )
  const leitura = abrirComLiga()
  try {
    const renderizar = await Promise.race([leitura, Bun.sleep(500).then(() => null)])
    if (!renderizar) throw new Error('A liga reteve o perfil')
    expect(gamificacao).toHaveBeenCalledWith({ purpose: 'required' })
    expect(liga).toHaveBeenCalledTimes(1)
    entregar()
    const porta = await renderizar()
    if (!isValidElement<{ frase: ReactNode }>(porta)) throw new Error('Sem porta')
    const frase = porta.props.frase
    if (!isValidElement<{ fallback: string }>(frase)) throw new Error('Sem posição')
    expect(frase.type).toBe(Suspense)
    expect(frase.props.fallback).toBe('2º lugar')
    expect(mes).not.toHaveBeenCalled()
  } finally {
    entregar()
  }
})

test('sem placar no plano a porta some e o mês não é consultado', async () => {
  liga.mockResolvedValue({ status: 403, body: { error: { code: 'RANKING_NOT_IN_PLAN' } } })
  const renderizar = await abrirComLiga()
  expect(await renderizar()).toBeNull()
  expect(mes).not.toHaveBeenCalled()
})

test('outra ferramenta liberada no menu não dá acesso aos blocos do Estúdio', async () => {
  const cartao = await BlocosDoPerfil({
    faixa: 'faisca',
    leitura: lerBlocosDoPerfil(),
    gamification: null,
  })
  expect(acesso).toHaveBeenCalledTimes(1)
  expect(cartao).toBeNull()
})

test('faixa indisponível oferece nova leitura sem montar o perfil de outra faixa', async () => {
  contexto.mockResolvedValue({ presentationBand: null, state: 'unavailable' })
  const pagina = await abrir()
  expect(pagina.props.pagina).toBe('Meu espaço')
  expect(liga).not.toHaveBeenCalled()
  expect(trilhas).not.toHaveBeenCalled()
  expect(acesso).not.toHaveBeenCalled()
})

test('falha temporária no perfil mantém a criança na página com nova tentativa', async () => {
  perfil.mockResolvedValue({ status: 503 })
  expect((await abrir()).props.pagina).toBe('Meu espaço')
})

test('falha no serviço de blocos permite tentar de novo sem exibir a coleção ou mudar o acesso', async () => {
  acesso.mockResolvedValue({ status: 503 })
  const cartao = await BlocosDoPerfil({
    faixa: 'faisca',
    gamification: null,
    leitura: lerBlocosDoPerfil(),
  })
  expect(cartao?.props.titulo).toBe('Os blocos não abriram agora')
  acesso.mockResolvedValue({ status: 403 })
  expect(
    await BlocosDoPerfil({
      faixa: 'faisca',
      gamification: null,
      leitura: lerBlocosDoPerfil(),
    }),
  ).toBeNull()
})

for (const faixa of ['faisca', 'construtor']) {
  test(`Meu espaço abre em ${faixa} mesmo se as trilhas ainda não responderam`, async () => {
    contexto.mockResolvedValue({ presentationBand: faixa })
    let entregar!: () => void
    trilhas.mockReturnValue(
      new Promise((resolve) => {
        entregar = () => resolve(null)
      }),
    )
    const pagina = abrir()
    try {
      expect(
        await Promise.race([pagina.then(() => 'abriu'), Bun.sleep(200).then(() => 'esperou')]),
      ).toBe('abriu')
      expect(trilhas).toHaveBeenCalledTimes(1)
    } finally {
      entregar()
    }
  })
}

test('a liga espera os controles da família, sem esperar o Estúdio ou consultar o mês', async () => {
  const liberarEstudio = Promise.withResolvers<null>()
  const liberarPerfil = Promise.withResolvers<unknown>()
  acesso.mockReturnValue(liberarEstudio.promise)
  gamificacao.mockReturnValue(liberarPerfil.promise)
  const pagina = abrirRanking()
  await Bun.sleep(0)
  expect(acesso).toHaveBeenCalledTimes(1)
  expect(liga).not.toHaveBeenCalled()
  liberarPerfil.resolve({ status: 200, body: { parentControls: { ranking: true } } })
  await Bun.sleep(0)
  expect(liga).toHaveBeenCalledTimes(1)
  liberarEstudio.resolve(null)
  await pagina
  expect(mes).not.toHaveBeenCalled()
})

test('o acesso direto ao ranking desligado não consulta os placares', async () => {
  await abrirRanking()
  expect(liga).not.toHaveBeenCalled()
  expect(mes).not.toHaveBeenCalled()
})
