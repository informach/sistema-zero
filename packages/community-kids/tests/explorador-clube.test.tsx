import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { cleanup, fireEvent, waitFor, within } from '@testing-library/react'
import {
  canal,
  EU,
  type HubDeMentira,
  hubDeMentira,
  publicacao,
  resposta,
} from './support/convivio-explorador'
import { renderNoExplorador as render } from './support/no-explorador'

// O Clube próprio do Explorador (proposta de 24/12/2026): os assuntos com figura, a conversa em
// balões com o Ouvir, e responder com uma frase pronta ou um jogo, sem precisar digitar.

const navigation = await import('next/navigation')
mock.module('next/navigation', () => ({
  ...navigation,
  useRouter: () => ({ push() {}, replace() {}, refresh() {}, back() {} }),
}))
const { KidsSpaceViewClient } = await import('../src/components/kids/kids-space-view-client')
const { ClubeDesligado, ClubeFechado } = await import(
  '../src/components/kids/explorador/convivio-fechado'
)
const { figuraDoCanal, novidadeDoCanal, semMarcas } = await import(
  '../src/components/kids/explorador/convivio-clube'
)

const originalFetch = globalThis.fetch
const MARCA = `sz:kids:clube:onboarded:${EU}`
beforeEach(() => {
  window.history.replaceState(null, '', '/clube-dos-criadores')
  localStorage.setItem(MARCA, '1')
})
afterEach(() => {
  cleanup()
  localStorage.clear()
  globalThis.fetch = originalFetch
})

const conversa = publicacao('conversa', {
  channelId: 'geral',
  title: 'Meu peixe não para de pular!',
  body: 'Meu peixe não para de pular!',
  isShowcase: false,
  playId: null,
  reactions: [],
  commentCount: 2,
})
const JOGO = '10000000-0000-4000-8000-000000000001'

function clube(hub: Partial<HubDeMentira> = {}) {
  const { chamadas, responder } = hubDeMentira({
    canais: [
      canal('geral', { name: 'Papo geral', hasUnread: true, unreadCount: 3 }),
      canal('ideias', { name: 'Ideias' }),
      canal('recados-da-equipe', { name: 'Recados da equipe', postingPolicy: 'staff_only' }),
    ],
    publicacoes: [conversa],
    respostas: [
      resposta('r1', { jogo: { playId: JOGO, titulo: 'O sapo feliz', capa: null } }),
      resposta('r2', { authorId: EU, authorDisplayName: 'Lia', isOwn: true, body: 'Obrigada!' }),
    ],
    meus: [{ id: 'm1', title: 'O sapo feliz', playId: JOGO, commentCount: 0, channelId: 'x' }],
    ...hub,
  })
  globalThis.fetch = Object.assign(responder, { preconnect: originalFetch.preconnect })
  const view = render(
    <KidsSpaceViewClient
      slug="clube-dos-criadores"
      viewerId={EU}
      faixa="explorador"
      convivio={{ voz: false, abrir: {} }}
    />,
  )
  return { view, escritas: () => chamadas.filter((item) => item.metodo === 'POST') }
}

test('os assuntos com o que há de novo; o da equipe só se lê', async () => {
  const { view } = clube()
  await view.findByRole('heading', { level: 1, name: 'Clube dos Criadores' })
  expect(view.getByRole('button', { name: /Ideias/ }).textContent).toContain('Nada novo')
  fireEvent.click(view.getByRole('button', { name: /Recados da equipe/ }))
  await view.findByText('A equipe ainda não escreveu aqui.')
  expect(view.queryByRole('button', { name: 'Mostrar um jogo' }) === null).toBe(true)
  expect(novidadeDoCanal({ hasUnread: true, unreadCount: 3 })).toBe('3 novas')
  expect(novidadeDoCanal({ hasUnread: true, unreadCount: 1 })).toBe('1 nova')
  expect(novidadeDoCanal({ hasUnread: true })).toBe('Tem novidade')
  expect(figuraDoCanal('criado-pela-equipe', 7).icone).toBeTruthy()
})

test('a conversa em balões: o jogo citado, os meus à direita e avisar a equipe no menu', async () => {
  const { view, escritas } = clube()
  fireEvent.click(await view.findByRole('button', { name: 'Meu peixe não para de pular!' }))
  await view.findByText('Que legal!', { selector: '.cv-fala *' })
  expect(view.getByRole('link', { name: 'Jogar O sapo feliz' }).getAttribute('href')).toBe(
    `/jogar/${JOGO}`,
  )
  // A mensagem da criança não tem menu; as das outras duas têm.
  expect(view.getAllByRole('button', { name: /Opções da mensagem/ })).toHaveLength(2)
  fireEvent.click(view.getAllByRole('button', { name: 'Opções da mensagem de Bia' })[1]!)
  fireEvent.click(view.getByRole('button', { name: 'Avisar a equipe' }))
  const janela = view.getByRole('dialog')
  expect(janela.textContent).toContain('Quem escreveu não fica sabendo que foi você.')
  fireEvent.click(within(janela).getByRole('radio', { name: 'Falou de um jeito ruim' }))
  fireEvent.click(within(janela).getByRole('button', { name: 'Avisar a equipe' }))
  await view.findByText('Obrigado por avisar.')
  expect(escritas().find((item) => item.caminho.endsWith('/report'))?.caminho).toBe(
    '/api/hub/comments/r1/report',
  )
})

test('a frase pronta vai com um toque e não apaga o que estava escrito', async () => {
  const { view, escritas } = clube()
  fireEvent.click(await view.findByRole('button', { name: 'Meu peixe não para de pular!' }))
  const caixa = (await view.findByLabelText('Sua mensagem')) as HTMLTextAreaElement
  fireEvent.change(caixa, { target: { value: 'Tenta com 4 passos' } })
  fireEvent.click(view.getByRole('button', { name: 'Eu também!' }))
  await waitFor(() =>
    expect(escritas().filter((item) => item.caminho.endsWith('/comments'))).toHaveLength(1),
  )
  expect(escritas().find((item) => item.caminho.endsWith('/comments'))?.corpo).toEqual({
    body: 'Eu também!',
    attachmentIds: [],
  })
  expect(caixa.value).toBe('Tenta com 4 passos')
})

test('mostrar um jogo na resposta leva o jogo escolhido', async () => {
  const { view, escritas } = clube()
  fireEvent.click(await view.findByRole('button', { name: 'Meu peixe não para de pular!' }))
  fireEvent.change(await view.findByLabelText('Sua mensagem'), { target: { value: 'Olha!' } })
  fireEvent.click(view.getByRole('button', { name: 'Mostrar um jogo' }))
  const escolha = await view.findByRole('group', { name: 'Escolha um jogo seu' })
  fireEvent.click(within(escolha).getByRole('button', { name: 'O sapo feliz' }))
  fireEvent.click(view.getByRole('button', { name: 'Enviar' }))
  await waitFor(() =>
    expect(escritas().find((item) => item.caminho.endsWith('/comments'))?.corpo).toEqual({
      body: 'Olha!',
      attachmentIds: [],
      playId: JOGO,
    }),
  )
})

test('começar com uma frase pronta: sem o canal da equipe, e o título basta', async () => {
  const { view, escritas } = clube()
  await view.findByRole('button', { name: 'Meu peixe não para de pular!' })
  fireEvent.click(view.getByRole('button', { name: 'Usar uma frase pronta' }))
  const janela = view.getByRole('dialog')
  expect(within(janela).queryByRole('radio', { name: 'Recados da equipe' }) === null).toBe(true)
  fireEvent.click(within(janela).getByRole('radio', { name: 'Ideias' }))
  fireEvent.click(within(janela).getByRole('button', { name: 'Qual é o seu jogo favorito?' }))
  fireEvent.click(within(janela).getByRole('button', { name: 'Começar a conversa' }))
  await view.findByText(/Sua conversa foi!/)
  const criada = escritas().find((item) => item.caminho === '/api/hub/channels/ideias/threads')
  expect(criada?.corpo).toEqual({
    title: 'Qual é o seu jogo favorito?',
    body: 'Qual é o seu jogo favorito?',
    playId: null,
    attachmentIds: [],
  })
})

test('a recusa do hub aparece na janela, e a conversa escrita continua lá', async () => {
  const { view } = clube({
    antes: (chamada) =>
      chamada.metodo === 'POST' && chamada.caminho.endsWith('/threads')
        ? Response.json({ error: { code: 'USER_MUTED', message: 'Pausado.' } }, { status: 403 })
        : null,
  })
  await view.findByRole('button', { name: 'Meu peixe não para de pular!' })
  fireEvent.click(view.getByRole('button', { name: 'Usar uma frase pronta' }))
  const titulo = view.getByLabelText('O título') as HTMLTextAreaElement
  fireEvent.change(titulo, { target: { value: 'Oi' } })
  fireEvent.click(view.getByRole('button', { name: 'Começar a conversa' }))
  await view.findByRole('alert')
  expect(titulo.value).toBe('Oi')
})

test('canal vazio: começar ou ver outro assunto', async () => {
  const { view } = clube({ publicacoes: [] })
  await view.findByText('Ninguém começou ainda.')
  fireEvent.click(view.getByRole('button', { name: 'Começar uma conversa' }))
  expect(view.getByRole('dialog').textContent).toContain('Sobre o que você quer falar?')
})

test('os combinados abrem sozinhos só na primeira visita', async () => {
  localStorage.removeItem(MARCA)
  const { view } = clube()
  fireEvent.click(await view.findByRole('button', { name: 'Vamos lá!' }))
  expect(localStorage.getItem(MARCA)).toBe('1')
  expect(view.queryByRole('dialog') === null).toBe(true)
  fireEvent.click(view.getByRole('button', { name: 'Combinados' }))
  expect(view.getByRole('dialog').textContent).toContain('Não combine encontros')
})

test('desligado pela família e fechado: os caminhos continuam, sem compra', () => {
  const desligado = render(<ClubeDesligado />)
  expect(desligado.getByText('É um combinado da sua família.', { exact: false })).toBeTruthy()
  expect(desligado.getByRole('link', { name: 'Ir para o Mural' }).getAttribute('href')).toBe(
    '/mural-dos-criadores',
  )
  cleanup()
  expect(render(<ClubeFechado />).getByRole('link', { name: 'Ver meus jogos' })).toBeTruthy()
})

test('o Ouvir recebe o texto sem os sinais de formatação', () => {
  expect(semMarcas('**Oi**, veja [o jogo](https://x.test)  _agora_')).toBe('Oi , veja o jogo agora')
})
