import { afterEach, describe, expect, mock, test } from 'bun:test'
import type { AgeBand } from '@sistemazero/core/age-bands'
import type { AiCreditsView } from '@sistemazero/core/ai-credits'
import { creatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import type { PensaProjectListItem } from '@sistemazero/core/pensa'
import { CreatorPresentationProvider } from '@sistemazero/ui/creator-presentation'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { PensaApiError, type PensaHostAdapter } from '../core/types'
import { andamentoDoPlano } from './meus-planos'
import { PensaApp } from './PensaApp'
import { PROJECT_ID, projectFixture } from './pensa.fixture'

afterEach(cleanup)

const { project } = projectFixture()
const plano = (
  extra: Partial<PensaProjectListItem> = {},
  paused = false,
): PensaProjectListItem => ({
  project: { ...project, paused },
  summary: 'Encontre os seis pares de animais.',
  completedMissions: 1,
  totalMissions: 3,
  needsReview: 0,
  lifecycle: 'building',
  memberCount: 0,
  ...extra,
})
const CREDITOS: AiCreditsView = {
  dayLimit: 50,
  dayRemaining: 13,
  monthLimit: 500,
  monthRemaining: 300,
  monthRenewsOn: '2026-11-01',
}

function montar(
  faixa: AgeBand,
  {
    planos = [plano()],
    entrar,
    aoAbrirQuadros,
    ...extra
  }: {
    planos?: PensaProjectListItem[]
    entrar?: () => Promise<unknown>
    aoAbrirQuadros?: () => void
  } & Partial<PensaHostAdapter> = {},
) {
  const pedidos: string[] = []
  let fora = false
  const adapter: PensaHostAdapter = {
    viewerId: 'fixture',
    mode: 'kids',
    onOpenGame: mock(),
    onOpenMission: mock(),
    transport: {
      async request<T>(path: string): Promise<T> {
        pedidos.push(path)
        if (fora) throw new Error('fora do ar')
        if (path === '/credits') return { credits: CREDITOS } as T
        if (path === '/projects/join') return (await entrar?.()) as T
        if (path.startsWith('/projects?status=active')) return planos as T
        if (path.startsWith('/projects?')) return [] as T
        return projectFixture() as T
      },
    },
    ...extra,
  }
  const abrir = () =>
    render(
      <CreatorPresentationProvider value={creatorPedagogicalPresentation('pensa', faixa)}>
        <PensaApp adapter={adapter} onOpenBoards={aoAbrirQuadros} />
      </CreatorPresentationProvider>,
    )
  return {
    pedidos,
    abrir,
    cair: (sim: boolean) => {
      fora = sim
    },
  }
}
const tocar = async (name: string | RegExp) =>
  fireEvent.click(await screen.findByRole('button', { name }))
const escreverCodigo = async (rotulo: string, codigo: string) => {
  fireEvent.change(await screen.findByLabelText(rotulo), { target: { value: codigo } })
  await tocar('Entrar')
}

test('onde o plano está, na frase da faixa', () => {
  const frases = (extra: Partial<PensaProjectListItem>, paused = false) =>
    [true, false].map((crianca) => andamentoDoPlano(plano(extra, paused), crianca))
  expect(frases({})).toEqual(['Passo 2 de 3', '1 de 3 missões prontas'])
  expect(frases({ completedMissions: 3 })).toEqual(['Passo 3 de 3', '3 de 3 missões prontas'])
  expect(frases({ needsReview: 1 })).toEqual([
    'Um passo para conferir de novo',
    'Uma missão para conferir de novo',
  ])
  expect(frases({ lifecycle: 'completed' })).toEqual([
    'Todos os passos prontos!',
    'Todas as missões prontas',
  ])
  expect(frases({ totalMissions: 0 })).toEqual(Array(2).fill('O plano está começando'))
  expect(frases({ lifecycle: 'defining' })).toEqual(Array(2).fill('O plano espera você conferir'))
  expect(frases({}, true)).toEqual(Array(2).fill('Pausado por enquanto'))
})

describe('do Construtor em diante', () => {
  test('a lista, as ideias do dia, e o plano abre pelo botão', async () => {
    const { pedidos, abrir } = montar('construtor', { planos: [plano({ memberCount: 2 })] })
    abrir()
    expect(await screen.findByRole('img', { name: /13 ideias hoje/ })).toBeTruthy()
    expect(screen.getByText('Em equipe, 3 pessoas')).toBeTruthy()
    expect(screen.getByRole('progressbar', { name: '1 de 3 missões prontas' })).toBeTruthy()
    fireEvent.click(screen.getByRole('tab', { name: 'Guardados' }))
    expect(await screen.findByText('Nenhum plano guardado')).toBeTruthy()
    fireEvent.click(screen.getByRole('tab', { name: 'Fazendo' }))
    await tocar('Continuar Memória dos animais')
    await waitFor(() => expect(pedidos).toContain(`/projects/${PROJECT_ID}`))
  })

  test('o código que não abre fica no campo, com o aviso embaixo', async () => {
    montar('realizador', {
      entrar: () => Promise.reject(new PensaApiError('não vale', 404, 'NOT_FOUND')),
    }).abrir()
    await escreverCodigo('Código do jogo', 'ZAP-NADA')
    expect(await screen.findByText('Este código não abriu um projeto.')).toBeTruthy()
    expect(screen.getByLabelText<HTMLInputElement>('Código do jogo').value).toBe('ZAP-NADA')
  })

  test('sem a conversa com o Zappy, o caminho é pelos quadros', async () => {
    const quadros = mock()
    montar('arquiteto', {
      planos: [],
      aiAllowed: false,
      aiOff: 'familia',
      aoAbrirQuadros: quadros,
    }).abrir()
    await tocar('Meus quadros de ideias')
    expect(quadros).toHaveBeenCalledTimes(1)
    expect(screen.queryByText('Nova ideia de jogo') === null).toBe(true)
  })

  test('a lista que não veio volta com "Tentar de novo"', async () => {
    const { abrir, cair } = montar('visionario')
    cair(true)
    abrir()
    await screen.findByText('Seus planos não vieram agora')
    cair(false)
    await tocar('Tentar de novo')
    expect(await screen.findByText('Memória dos animais')).toBeTruthy()
  })
})

describe('no Explorador', () => {
  test('sem nenhum plano, a página vem antes de começar um', async () => {
    montar('explorador', { planos: [] }).abrir()
    expect(await screen.findByText('Você ainda não tem um plano')).toBeTruthy()
    await tocar('Começar')
    expect(await screen.findByLabelText('Sua ideia')).toBeTruthy()
  })

  test('o código que não abre: a janela mostra as letras que se confundem', async () => {
    montar('explorador', {
      entrar: () => Promise.reject(new PensaApiError('não vale', 404, 'NOT_FOUND')),
    }).abrir()
    await escreverCodigo('Escreva o código que o amigo passou', 'ABD 123')
    expect(
      await screen.findByRole('dialog', { name: 'Esse código não abre nenhum jogo' }),
    ).toBeTruthy()
    expect(screen.getByText('Olhe com calma: B e D são parecidos!')).toBeTruthy()
    await tocar('Tentar de novo')
    expect(screen.queryByRole('dialog') === null).toBe(true)
  })

  test('a conversa desligada pela escola explica e leva a outra ideia', async () => {
    const quadros = mock()
    montar('explorador', { aiAllowed: false, aiOff: 'escola', aoAbrirQuadros: quadros }).abrir()
    await tocar('Começar')
    expect(await screen.findByText(/um combinado da sua escola/)).toBeTruthy()
    await tocar('Voltar para Meus planos de jogos')
    await tocar('Começar')
    await tocar('Fazer uma ideia')
    expect(quadros).toHaveBeenCalledTimes(1)
  })

  test('sem o Zappy pela idade, só dá para entrar no jogo de um amigo', async () => {
    montar('explorador', { planos: [], aiAllowed: false }).abrir()
    expect(await screen.findByText('Dá para entrar no jogo de um amigo.')).toBeTruthy()
    expect(screen.queryByText('Um plano meu') === null).toBe(true)
  })
})
