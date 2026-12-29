import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { cleanup, fireEvent, waitFor, within } from '@testing-library/react'
import {
  canal,
  EU,
  type HubDeMentira,
  hubDeMentira,
  publicacao,
  resposta,
} from './support/convivio'
import './support/editor'
import { renderNaFaixa } from './support/plataforma'
import { fingirNavegacao } from './support/rota'

// O Clube do Explorador em diante. No Explorador, os assuntos têm figura e dá para responder sem
// digitar; do Construtor em diante, os assuntos são abas e a pessoa escreve.

await fingirNavegacao({
  useRouter: () => ({ push() {}, replace() {}, refresh() {}, back() {} }),
})
const { KidsSpaceViewClient } = await import('../src/components/kids/kids-space-view-client')
const { ClubeDesligado, ClubeFechado } = await import('../src/components/kids/convivio/fechado')
const { semMarcas } = await import('../src/components/kids/convivio/mensagem')
const { figuraDoCanal, novidadeDoCanal } = await import('../src/components/kids/clube/canais')
const { SinoDoClube } = await import('../src/components/kids/clube/sino')
const render = renderNaFaixa('explorador')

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
  const { faixa = 'explorador' } = hub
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
  const view = renderNaFaixa(faixa)(
    <KidsSpaceViewClient
      slug="clube-dos-criadores"
      viewerId={EU}
      lockedView={null}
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
  await view.findByText('A equipe ainda não escreveu aqui')
  expect(view.queryByRole('button', { name: 'Mostrar um jogo' }) === null).toBe(true)
  expect(novidadeDoCanal({ hasUnread: true, unreadCount: 3 })).toBe('3 novas')
  expect(novidadeDoCanal({ hasUnread: true, unreadCount: 1 })).toBe('1 nova')
  expect(novidadeDoCanal({ hasUnread: true })).toBe('Tem novidade')
  expect(figuraDoCanal('criado-pela-equipe', 7).icone).toBeTruthy()
})

test('a conversa em balões: o jogo citado, os meus à direita e o escudo para avisar a equipe', async () => {
  const { view, escritas } = clube()
  fireEvent.click(await view.findByRole('button', { name: 'Meu peixe não para de pular!' }))
  await view.findByText('Que legal!', { selector: '.kz-fala *' })
  expect(view.getByRole('link', { name: 'Jogar O sapo feliz' }).getAttribute('href')).toBe(
    `/jogar/${JOGO}`,
  )
  // A mensagem da criança não tem escudo; as das outras duas têm.
  const escudos = view.getAllByRole('button', { name: 'Algo me incomodou na mensagem de Bia' })
  expect(escudos).toHaveLength(2)
  fireEvent.click(escudos[1]!)
  const janela = view.getByRole('dialog')
  expect(janela.textContent).toContain('Quem escreveu não fica sabendo que foi você.')
  fireEvent.click(within(janela).getByRole('button', { name: 'Falou de um jeito ruim' }))
  fireEvent.click(within(janela).getByRole('button', { name: 'Avisar a equipe' }))
  await view.findByRole('dialog', { name: 'Obrigado por avisar' })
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
  expect(within(janela).queryByRole('button', { name: 'Recados da equipe' }) === null).toBe(true)
  fireEvent.click(within(janela).getByRole('button', { name: 'Ideias' }))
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
  await view.findByText('Ninguém começou ainda')
  fireEvent.click(view.getByRole('button', { name: 'Começar uma conversa' }))
  expect(view.getByRole('dialog').textContent).toContain('Sobre o que você quer falar?')
})

test('canal vazio no Inventor tem só uma ação de começar e mantém os combinados', async () => {
  const { view } = clube({ faixa: 'inventor', publicacoes: [] })
  await view.findByText('Nenhuma conversa ainda')
  expect(view.getByRole('button', { name: 'Combinados' })).toBeTruthy()
  expect(view.getByRole('tab', { name: /Papo geral/ })).toBeTruthy()
  fireEvent.click(view.getByRole('button', { name: 'Começar conversa' }))
  expect(view.getByRole('dialog', { name: 'Sobre o que você quer falar?' })).toBeTruthy()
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

test('do Construtor em diante os assuntos são abas, e cada conversa diz quem começou', async () => {
  const { view } = clube({ faixa: 'construtor' })
  await view.findByRole('tab', { name: /Papo geral/ })
  const linha = await view.findByRole('button', { name: /Meu peixe não para de pular!/ })
  expect(linha.textContent).toContain('Bia, ')
  expect(linha.textContent).toContain('2 respostas')
  expect(view.getByRole('heading', { level: 2, name: 'Os combinados do Clube' })).toBeTruthy()
  // No canal da equipe só se lê.
  fireEvent.click(view.getByRole('tab', { name: /Recados da equipe/ }))
  await view.findByText('A equipe ainda não escreveu aqui')
})

test('do Construtor em diante a resposta é escrita, e a conversa nova pede o título e o resto', async () => {
  const { view, escritas } = clube({ faixa: 'arquiteto' })
  fireEvent.click(await view.findByRole('button', { name: /Meu peixe não para de pular!/ }))
  await view.findByText(/Bia começou esta conversa/)
  fireEvent.change(await view.findByRole('textbox', { name: 'Sua resposta' }), {
    target: { value: 'Tenta com 4 passos.' },
  })
  fireEvent.click(view.getByRole('button', { name: 'Responder' }))
  await waitFor(() =>
    expect(escritas().find((item) => item.caminho.endsWith('/comments'))?.corpo).toEqual({
      body: 'Tenta com 4 passos.',
      attachmentIds: [],
    }),
  )
  fireEvent.click(view.getByRole('button', { name: 'Voltar para o Clube' }))
  fireEvent.click(await view.findByRole('button', { name: 'Começar conversa' }))
  const janela = view.getByRole('dialog', { name: 'Sobre o que você quer falar?' })
  fireEvent.click(within(janela).getByRole('button', { name: 'Pedir uma ajuda' }))
  const comecar = within(janela).getByRole('button', {
    name: 'Começar conversa',
  }) as HTMLButtonElement
  expect(comecar.disabled).toBe(true)
  fireEvent.change(await within(janela).findByRole('textbox', { name: 'Mensagem da conversa' }), {
    target: { value: 'O pulo não funciona.' },
  })
  fireEvent.click(comecar)
  await view.findByRole('dialog', { name: 'Sua conversa foi!' })
  expect(
    escritas().find((item) => item.caminho === '/api/hub/channels/geral/threads')?.corpo,
  ).toEqual({
    title: 'Preciso de uma ajuda com o meu projeto',
    body: 'O pulo não funciona.',
    playId: null,
    attachmentIds: [],
  })
})

test('a conversa fechada só se lê', async () => {
  const { view } = clube({
    faixa: 'construtor',
    publicacoes: [{ ...conversa, isLocked: true }],
  })
  fireEvent.click(await view.findByRole('button', { name: /Meu peixe não para de pular!/ }))
  await view.findByText('Esta conversa está fechada para novas respostas')
  expect(view.queryByRole('textbox') === null).toBe(true)
  expect(view.getByRole('button', { name: 'Ver outras conversas' })).toBeTruthy()
})

const minha = (id: string, title: string, commentCount: number) => ({
  id,
  title,
  slug: id,
  channelId: 'geral',
  commentCount,
  lastActivityAt: '2026-09-11T12:00:00Z',
  playId: null,
})
const VISTO = `sz:kids:clube:seen:${EU}`

test('o sino mostra as respostas novas e só depois as marca como vistas', async () => {
  const { responder } = hubDeMentira({
    canais: [],
    publicacoes: [],
    meus: [
      minha('t1', 'Meu jogo espacial', 3),
      minha('t2', 'Pong da vovó', 1),
      { ...minha('t3', 'Jogo do Mural', 9), channelId: 'parede' },
    ],
  })
  globalThis.fetch = Object.assign(responder, { preconnect: originalFetch.preconnect })
  localStorage.setItem(VISTO, JSON.stringify({ t1: 1, t2: 1 }))
  const abriu = mock((_id: string) => {})
  const view = render(<SinoDoClube viewerId={EU} channelIds={['geral']} onOpenThread={abriu} />)
  fireEvent.click(await view.findByRole('button', { name: '1 resposta' }))
  const novas = view.getByRole('dialog', { name: 'Novas respostas' })
  expect(within(novas).getAllByRole('listitem')).toHaveLength(1)
  expect(JSON.parse(localStorage.getItem(VISTO) ?? '{}')).toEqual({ t1: 3, t2: 1 })
  fireEvent.click(within(novas).getByRole('button', { name: 'Meu jogo espacial' }))
  expect(abriu).toHaveBeenCalledWith('t1')
  // Sem nada novo, a lista volta a ser a das conversas dela.
  fireEvent.click(await view.findByRole('button', { name: 'Suas conversas' }))
  expect(within(view.getByRole('dialog')).getAllByRole('listitem')).toHaveLength(2)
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
