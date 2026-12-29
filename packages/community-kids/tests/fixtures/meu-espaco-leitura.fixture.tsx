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

test('a posição do mês só completa a frase depois que as portas já chegaram', async () => {
  contexto.mockResolvedValue({ presentationBand: 'construtor' })
  gamificacao.mockResolvedValue({ status: 503 })
  liga.mockResolvedValue({ status: 200, body: { myPosition: 2 } })
  const pagina = await abrir()
  expect(mes).not.toHaveBeenCalled()
  const portas = Children.toArray(pagina.props.children).find(
    (item) => isValidElement(item) && item.type === Portas,
  )
  if (!isValidElement<{ ranking: ReactNode }>(portas)) throw new Error('Portas ausentes')
  const ranking = portas.props.ranking
  if (!isValidElement<{ fallback: string }>(ranking))
    throw new Error('Posição não separada da abertura')
  expect(ranking.type).toBe(Suspense)
  expect(ranking.props.fallback).toBe('2º lugar')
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
