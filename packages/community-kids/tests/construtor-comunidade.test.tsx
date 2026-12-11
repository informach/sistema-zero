import { afterEach, expect, test } from 'bun:test'
import { cleanup, render } from '@testing-library/react'
import { ComunidadeAbas } from '../src/components/kids/construtor/comunidade-abas'
import {
  ComunidadeConstrutorContext,
  comComeco,
  rotuloDoComentario,
  ShowcaseCard,
} from '../src/components/kids/kids-space-detail'
import type { HubThreadView } from '../src/lib/types'

afterEach(cleanup)

const post = {
  id: 't1',
  version: 1,
  channelId: 'mural',
  authorId: null,
  title: 'Porta secreta',
  slug: 'porta-secreta',
  body: 'Minha escolha: a porta só abre com a chave.',
  isPinned: false,
  isLocked: false,
  status: 'published',
  pending: false,
  commentCount: 3,
  isShowcase: true,
  authorDisplayName: 'Léo',
  coverImageUrl: null,
  playId: null,
  playsCount: 0,
  reactions: [
    { emoji: '❤️', count: 9, reactedByMe: false },
    { emoji: '🔥', count: 5, reactedByMe: true },
  ],
} as unknown as HubThreadView

test('no Construtor o cartão do Mural mostra as reações que o post recebeu', () => {
  const view = render(
    <ComunidadeConstrutorContext.Provider value>
      <ShowcaseCard thread={post} viewerId="v" onOpen={() => {}} />
    </ComunidadeConstrutorContext.Provider>,
  )
  expect(view.getByText('Reações:').parentElement?.textContent).toContain('14')
})

test('fora do Construtor o cartão continua como era', () => {
  const view = render(<ShowcaseCard thread={post} viewerId="v" onOpen={() => {}} />)
  expect(view.queryByText('Reações:') === null).toBe(true)
})

test('o começo do comentário entra depois do que já está escrito', () => {
  expect(comComeco('', 'Gostei de ')).toBe('Gostei de ')
  expect(comComeco('Ficou lindo!  ', 'Uma ideia: ')).toBe('Ficou lindo! Uma ideia: ')
})

test('as abas marcam a página atual', () => {
  const view = render(<ComunidadeAbas atual="/mural-dos-criadores" />)
  expect(view.getByRole('link', { name: 'Mural dos Criadores' }).getAttribute('aria-current')).toBe(
    'page',
  )
  expect(view.getAllByRole('link')).toHaveLength(3)
})

test('na faixa, o cartão do Mural é um fx-carta', async () => {
  const { ComunidadeFaixaContext } = await import('../src/components/kids/kids-space-detail')
  const view = render(
    <ComunidadeFaixaContext.Provider value="explorador">
      <ShowcaseCard thread={post} viewerId="v" onOpen={() => {}} />
    </ComunidadeFaixaContext.Provider>,
  )
  expect(view.container.querySelector('article')?.className).toContain('fx-carta')
})

test('o detalhe do post mostra o "De onde veio" guardado no post, e o post antigo fica como era', async () => {
  const { ThreadDetail } = await import('../src/components/kids/kids-space-detail')
  const props = {
    comments: [],
    busy: false,
    isWall: true,
    canReply: false,
    replyBody: '',
    setReplyBody: () => {},
    replyAttachments: [],
    setReplyAttachments: () => {},
    commentsHasMore: false,
    loadingMoreComments: false,
    onLoadMoreComments: () => {},
    onBack: () => {},
    onSend: () => {},
    onReact: null,
    onReport: () => {},
    authorLabel: () => 'Léo',
  }
  const novo = render(
    <ThreadDetail
      {...props}
      thread={{
        ...post,
        attachments: [],
        origem: [
          { tipo: 'pinta', quantidade: 2 },
          { tipo: 'recorded', quantidade: 1 },
        ],
      }}
    />,
  )
  expect(novo.getByText('De onde veio:').parentElement?.textContent).toBe(
    'De onde veio: desenhos meus do Pinta (2); sons que gravei (1)',
  )
  cleanup()
  const tudoAqui = render(
    <ThreadDetail {...props} thread={{ ...post, attachments: [], origem: [] }} />,
  )
  expect(tudoAqui.getByText('De onde veio:').parentElement?.textContent).toContain(
    'Tudo foi feito aqui no Estúdio.',
  )
  cleanup()
  // O post antigo: a frase está dentro da descrição e não aparece duas vezes.
  const antigo = render(
    <ThreadDetail
      {...props}
      thread={{
        ...post,
        attachments: [],
        body: 'Meu jogo.\n\nDe onde veio: desenhos meus do Pinta (1)',
      }}
    />,
  )
  expect(antigo.queryAllByText('De onde veio:').length).toBe(0)
  expect(antigo.container.textContent).toContain('De onde veio: desenhos meus do Pinta (1)')
})

test('no Construtor o cartão mostra o primeiro comentário com o nome curto', () => {
  const comComentario = {
    ...post,
    primeiroComentario: {
      id: 'c1',
      authorId: null,
      authorKind: 'learner_profile' as const,
      authorDisplayName: 'Ana',
      authorPublic: false,
      isOwn: false,
      texto: 'Gostei da porta escondida. Uma ideia: um som quando ela abre.',
    },
  }
  const view = render(
    <ComunidadeConstrutorContext.Provider value>
      <ShowcaseCard thread={comComentario} viewerId="v" onOpen={() => {}} />
    </ComunidadeConstrutorContext.Provider>,
  )
  expect(view.getByText('Comentário de Ana:').parentElement?.textContent).toBe(
    'Comentário de Ana: Gostei da porta escondida. Uma ideia: um som quando ela abre.',
  )
  cleanup()
  // Fora do Construtor, e no post sem comentário (lista antiga, sem o campo), nada muda.
  const fora = render(<ShowcaseCard thread={comComentario} viewerId="v" onOpen={() => {}} />)
  expect(fora.queryByText('Comentário de Ana:') === null).toBe(true)
  cleanup()
  const semCampo = render(
    <ComunidadeConstrutorContext.Provider value>
      <ShowcaseCard thread={post} viewerId="v" onOpen={() => {}} />
    </ComunidadeConstrutorContext.Provider>,
  )
  expect(semCampo.queryByText('Comentário de', { exact: false }) === null).toBe(true)
})

test('o rótulo do comentário: o nome curto, o próprio e o sem nome', () => {
  expect(rotuloDoComentario({ authorDisplayName: ' Ana ' })).toBe('Comentário de Ana:')
  expect(rotuloDoComentario({ authorDisplayName: 'Léo', isOwn: true })).toBe('Seu comentário:')
  expect(rotuloDoComentario({ authorDisplayName: null })).toBe('Comentário:')
})
