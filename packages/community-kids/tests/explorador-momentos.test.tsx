import { afterEach, beforeEach, expect, mock, spyOn, test } from 'bun:test'
import type { BandCelebrationView, TrackRewardView } from '@sistemazero/core/age-bands'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import * as navigation from 'next/navigation'

const push = mock((_href: string) => {})
let caminho = '/mural-dos-criadores'
mock.module('next/navigation', () => ({
  ...navigation,
  usePathname: () => caminho,
  useRouter: () => ({ push }),
}))
const {
  ChegouAoExplorador,
  CursoFeitoDoExplorador,
  FoiAlemDoExplorador,
  TrilhaCompletaDoExplorador,
} = await import('../src/components/kids/explorador/momentos')
const { ExploradorAulaConcluida } = await import(
  '../src/components/kids/explorador/explorador-aula'
)
const { ehPaginaAntiga, nomeDaParte, PaginaNaoAbriu, PerfilMudouDoExplorador } = await import(
  '../src/components/kids/explorador/estados'
)
const { ExploradorEsqueleto } = await import('../src/components/kids/explorador/esqueleto')
const { UsageGuard } = await import('../src/components/kids/usage-guard')
const { CelebrationWatcher } = await import('../src/components/kids/celebration-watcher')

/** As telas dos momentos do Explorador (proposta de 24/12/2026, página 15 do canvas). */

const originalFetch = globalThis.fetch
beforeEach(() => {
  localStorage.clear()
  push.mockClear()
  caminho = '/mural-dos-criadores'
})
afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
})
const responder = (handler: () => Response) => {
  globalThis.fetch = Object.assign(
    mock(async () => handler()),
    { preconnect: originalFetch.preconnect },
  )
}

const faixa = (over: Partial<BandCelebrationView>) =>
  ({
    band: 'explorador',
    source: 'age',
    coins: 100,
    at: new Date().toISOString(),
    ...over,
  }) as BandCelebrationView
const premio = (over: Partial<TrackRewardView>): TrackRewardView => ({
  kind: 'track_complete',
  id: 'trilha-1',
  xp: 100,
  coins: 60,
  at: new Date().toISOString(),
  ...over,
})
const amarelos = (raiz: HTMLElement) => raiz.querySelectorAll('.fx-botao--amarelo').length

test('no aniversário, os parabéns com o presente vêm antes da faixa nova e do que chegou', () => {
  const fechar = mock(() => {})
  const { container } = render(
    <ChegouAoExplorador faixa={faixa({})} nome="Bia" mostraLiga onClose={fechar} />,
  )
  expect(screen.getByRole('heading', { name: 'Parabéns, Bia!' })).toBeTruthy()
  expect(screen.queryByText(/100 moedas/) === null).toBe(true)
  fireEvent.click(screen.getByRole('button', { name: 'Abrir o presente' }))
  expect(screen.getByRole('heading', { name: 'Agora você é Explorador!' })).toBeTruthy()
  expect(screen.getByText('+100 moedas de presente')).toBeTruthy()
  const chegou = within(screen.getByRole('list', { name: 'O que chegou' }))
  expect(chegou.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
    'Mural',
    'Liga',
    'Blocos novos',
  ])
  expect(amarelos(container)).toBe(1)
  expect(fechar).not.toHaveBeenCalled()
})

test('pela turma não há aniversário, e a Liga escondida pela família não é anunciada', () => {
  render(
    <ChegouAoExplorador
      faixa={faixa({ source: 'class' as BandCelebrationView['source'], coins: 0 })}
      nome="Bia"
      mostraLiga={false}
      onClose={() => {}}
    />,
  )
  expect(screen.getByRole('heading', { name: 'Agora você é Explorador!' })).toBeTruthy()
  expect(screen.queryByText('Liga') === null).toBe(true)
  expect(screen.queryByText(/moedas/) === null).toBe(true)
})

test('a trilha completa leva ao troféu do quarto; sem troféu novo, só à próxima trilha', () => {
  const { container, rerender } = render(
    <TrilhaCompletaDoExplorador reward={premio({})} trilha={null} trofeu onClose={() => {}} />,
  )
  expect(screen.getByRole('link', { name: 'Ver no quarto' }).getAttribute('href')).toBe('/quarto')
  expect(screen.getByText('+100 XP')).toBeTruthy()
  expect(amarelos(container)).toBe(1)
  rerender(
    <TrilhaCompletaDoExplorador
      reward={premio({ coins: 0 })}
      trilha={null}
      trofeu={false}
      onClose={() => {}}
    />,
  )
  expect(screen.queryByRole('link', { name: 'Ver no quarto' }) === null).toBe(true)
  expect(screen.queryByText(/moedas/) === null).toBe(true)
  expect(amarelos(container)).toBe(1)
})

test('foi além: diz de que faixa era o desafio só quando dá para saber', () => {
  const { rerender } = render(
    <FoiAlemDoExplorador
      reward={premio({ kind: 'challenge' as TrackRewardView['kind'] })}
      faixaDoDesafio="Construtor"
      conquista={null}
      onClose={() => {}}
    />,
  )
  expect(screen.getByText('Este desafio é da faixa Construtor, e você fez.')).toBeTruthy()
  rerender(
    <FoiAlemDoExplorador
      reward={premio({ kind: 'challenge' as TrackRewardView['kind'] })}
      faixaDoDesafio={null}
      conquista={null}
      onClose={() => {}}
    />,
  )
  expect(screen.getByText('Este desafio é de uma faixa à frente, e você fez.')).toBeTruthy()
})

test('o curso feito oferece o certificado só quando ele existe', () => {
  const props = { titulo: 'O robô explorador', capa: null, onClose: () => {} }
  const { rerender } = render(<CursoFeitoDoExplorador {...props} certificado />)
  expect(screen.getByRole('link', { name: 'Pegar o certificado' })).toBeTruthy()
  rerender(<CursoFeitoDoExplorador {...props} certificado={false} />)
  expect(screen.queryByRole('link', { name: 'Pegar o certificado' }) === null).toBe(true)
  expect(screen.getByRole('link', { name: 'Próximo curso' }).getAttribute('href')).toBe('/trilhas')
})

const concluida = (conquistas: string[], curso: boolean, onFechar: () => void) => (
  <ExploradorAulaConcluida
    ganhos={null}
    previsoes={null}
    proximaHref="/cursos/c/aulas/2"
    cursoHref="/cursos/c"
    depois={{
      conquistas,
      curso: curso
        ? { titulo: 'O robô explorador', entrega: null, capa: null, certificado: false }
        : null,
    }}
    onFechar={onFechar}
  />
)

test('depois da aula: a conquista nova aparece e só então a próxima aula abre', async () => {
  const fechar = mock(() => {})
  render(concluida(['first-lesson'], false, fechar))
  fireEvent.click(screen.getByRole('link', { name: 'Continuar' }))
  expect(push).not.toHaveBeenCalled()
  expect(screen.getByText('Conquista nova')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Legal!' }))
  await waitFor(() => expect(push).toHaveBeenCalledWith('/cursos/c/aulas/2'))
  expect(fechar).toHaveBeenCalledTimes(1)
})

test('na última aula, a festa do curso vem depois da conquista', async () => {
  render(concluida(['first-lesson'], true, () => {}))
  fireEvent.click(screen.getByRole('link', { name: 'Continuar' }))
  fireEvent.click(screen.getByRole('button', { name: 'Legal!' }))
  expect(await screen.findByRole('dialog', { name: 'Curso feito!' })).toBeTruthy()
  expect(push).not.toHaveBeenCalled()
})

test('a ferramenta nova usa a festa do Explorador só no Explorador', async () => {
  const gaveta = (label: string, blockIds: string[]) => ({
    key: `Jogo 2D › ${label}`,
    family: 'Jogo 2D',
    label,
    blockIds,
  })
  localStorage.setItem(
    'sz:kids:tools:p',
    JSON.stringify({ version: 2, revision: 'r1', blockIds: ['a'] }),
  )
  responder(() => Response.json({ drawers: [gaveta('Sprites', ['a']), gaveta('Colisões', ['b'])] }))
  const { container } = render(
    <CelebrationWatcher toolsRevision="r2" ownsStudio profileKey="p" explorador />,
  )
  expect(await screen.findByRole('heading', { name: 'Ferramenta nova!' })).toBeTruthy()
  expect(container.ownerDocument.querySelector('[data-festa-explorador]') !== null).toBe(true)
})

const TEMPO = {
  todaySeconds: 3600,
  limitMinutes: 60,
  remainingSeconds: 0,
  warn: false,
  blocked: true,
  counted: true,
}

test('o tempo acabou: de onde a criança continua, e a saída não encerra a sessão', () => {
  const assign = spyOn(window.location, 'assign').mockImplementation(() => {})
  responder(() => Response.json(TEMPO))
  try {
    render(
      <UsageGuard
        initial={TEMPO}
        profileId="11111111-1111-4111-8111-111111111111"
        explorador={{ continua: { titulo: 'O robô', detalhe: 'Aula 2 de 3', capa: null } }}
      />,
    )
    const tela = within(screen.getByRole('alertdialog', { name: 'O tempo de hoje acabou.' }))
    expect(tela.getByText('Aula 2 de 3')).toBeTruthy()
    fireEvent.click(tela.getByRole('button', { name: 'Tchau, até amanhã!' }))
    expect(assign).toHaveBeenCalledWith('/perfis')
  } finally {
    assign.mockRestore()
  }
})

test('o aviso do tempo fica no canto até o "Certo"', async () => {
  const quase = { ...TEMPO, remainingSeconds: 290, blocked: false, warn: true }
  responder(() => Response.json(quase))
  render(
    <UsageGuard
      initial={quase}
      profileId="11111111-1111-4111-8111-111111111112"
      explorador={{ continua: null }}
    />,
  )
  expect((await screen.findByRole('status')).textContent).toContain('Faltam 5 minutos.')
  fireEvent.click(screen.getByRole('button', { name: 'Certo' }))
  expect(screen.queryByText('Faltam 5 minutos.') === null).toBe(true)
})

test('a página que não abriu diz o nome da parte e tenta de novo', () => {
  expect(nomeDaParte('/')).toBe('O Início')
  expect(nomeDaParte('/estudio/abc')).toBe('O Estúdio')
  expect(nomeDaParte('/estudioso')).toBe('Esta página')
  const tentar = mock(() => {})
  render(<PaginaNaoAbriu tentarDeNovo={tentar} />)
  expect(screen.getByRole('heading', { name: 'O Mural não abriu agora.' })).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
  expect(tentar).toHaveBeenCalledTimes(1)
})

test('só o erro de uma publicação antiga pede para atualizar', () => {
  expect(ehPaginaAntiga({ name: 'ChunkLoadError', message: 'Loading chunk 12 failed.' })).toBe(true)
  expect(ehPaginaAntiga({ name: 'Error', message: 'Failed to find Server Action "x".' })).toBe(true)
  expect(ehPaginaAntiga({ name: 'TypeError', message: 'x is not a function' })).toBe(false)
})

test('a página chegando: a volta de verdade na aula e "Está demorando" depois de 8 segundos', () => {
  caminho = '/cursos/robo/aulas/1'
  const { unmount } = render(<ExploradorEsqueleto />)
  expect(screen.getByRole('link', { name: 'Voltar ao curso' }).getAttribute('href')).toBe(
    '/cursos/robo',
  )
  unmount()
  const relogio = spyOn(window, 'setTimeout')
  try {
    render(<ExploradorEsqueleto />)
    const demora = relogio.mock.calls.find(([, prazo]) => prazo === 8000)?.[0]
    act(() => (demora as () => void)())
    expect(screen.getByRole('heading', { name: 'Está demorando um pouco.' })).toBeTruthy()
  } finally {
    relogio.mockRestore()
  }
})

test('outra criança entrou: cada nome volta à entrada com ela escolhida', async () => {
  const id = (n: number) => `${n}1111111-1111-4111-8111-111111111111`
  responder(() =>
    Response.json({
      profiles: [
        { id: id(1), name: 'Bia', available: true, expiresAt: null, revoked: false },
        { id: id(2), name: 'Davi', available: true, expiresAt: null, revoked: false },
        { id: id(3), name: 'Leo', available: false, expiresAt: null, revoked: false },
      ],
    }),
  )
  render(<PerfilMudouDoExplorador />)
  expect((await screen.findByRole('link', { name: /Davi/ })).getAttribute('href')).toBe(
    `/login/aluno?perfil=${id(2)}`,
  )
  // Quem precisa de código novo não é uma troca rápida.
  expect(screen.queryByText('Leo') === null).toBe(true)
})
