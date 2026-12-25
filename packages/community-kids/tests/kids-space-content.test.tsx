import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import {
  KidsSpaceContent,
  type KidsSpaceContentProps,
} from '../src/components/kids/kids-space-content'
import type {
  HubChannelView,
  HubCommentView,
  HubMyModerationView,
  HubThreadView,
} from '../src/lib/types'
import { renderNaFaixa } from './support/plataforma'

const render = renderNaFaixa('construtor')
const originalFetch = globalThis.fetch

const channel: HubChannelView = {
  id: 'channel-1',
  spaceId: 'space-1',
  slug: 'geral',
  name: 'Geral',
  topic: 'Converse com a turma',
  postingPolicy: 'members',
  requiresApproval: false,
  hasUnread: false,
}

const thread: HubThreadView = {
  id: 'thread-1',
  version: 1,
  channelId: channel.id,
  authorId: 'profile-2',
  authorProfileId: 'profile-2',
  title: 'Meu jogo espacial',
  slug: 'meu-jogo-espacial',
  body: 'Desvie dos meteoros!',
  isPinned: false,
  isLocked: false,
  status: 'visible',
  pending: false,
  commentCount: 2,
  isShowcase: false,
  authorDisplayName: 'Bia',
  authorPublic: true,
  coverImageUrl: null,
  playId: null,
  challengeKey: null,
  reactions: [],
  attachments: [],
  lastActivityAt: '2026-08-16T12:00:00.000Z',
  createdAt: '2026-08-16T12:00:00.000Z',
  editedAt: null,
}

const comment: HubCommentView = {
  id: 'comment-1',
  version: 1,
  threadId: thread.id,
  authorId: 'profile-3',
  authorDisplayName: 'Caio',
  body: 'Ficou muito legal!',
  status: 'visible',
  pending: false,
  reactions: [],
  attachments: [],
  replyToId: null,
  createdAt: '2026-08-16T12:05:00.000Z',
  editedAt: null,
}

function contentProps(): KidsSpaceContentProps {
  const noop = () => {}
  return {
    context: {
      isWall: false,
      isStaff: false,
      space: {
        id: 'space-1',
        slug: 'clube',
        name: 'Clube dos Criadores',
        description: 'Um lugar para criar junto.',
        iconUrl: null,
        audience: 'kids',
        locked: false,
        canInteract: true,
      },
      viewerId: 'profile-1',
      spaceChannelIds: [channel.id],
      onOpenThreadById: noop,
    },
    navigation: { channels: [channel], channel, onSelectChannel: noop },
    discussion: {
      thread: null,
      comments: [],
      replyBody: '',
      onReplyBodyChange: noop,
      replyAttachments: [],
      onReplyAttachmentsChange: noop,
      commentsHasMore: false,
      loadingMoreComments: false,
      onLoadMoreComments: noop,
      onBackFromThread: noop,
      onSendReply: noop,
      onReact: noop,
      onReport: noop,
      authorLabel: () => 'Colega',
      onRemix: null,
      remixLockFor: () => null,
      canReply: true,
    },
    composer: {
      canComposeInChannel: true,
      showNew: false,
      onToggleNew: noop,
      onCancelNew: noop,
      newTitle: '',
      onNewTitleChange: noop,
      newBody: '',
      onNewBodyChange: noop,
      newAttachments: [],
      onNewAttachmentsChange: noop,
      myGames: null,
      newPlayId: null,
      onLoadMyGames: noop,
      onNewPlayIdChange: noop,
      onCreateThread: noop,
    },
    feed: {
      threads: [thread],
      challengeThreads: [],
      challenge: null,
      sort: 'activity',
      onSortChange: noop,
      onOpenThread: noop,
      threadsHasMore: true,
      loadingMoreThreads: false,
      onLoadMoreThreads: noop,
    },
    report: {
      reportOpen: false,
      reportReason: '',
      reportBusy: false,
      onReportReasonChange: noop,
      onCloseReport: noop,
      onSubmitReport: noop,
    },
    busy: false,
  }
}

function installActivityFetch() {
  const activityFetch = mock(async (_input: RequestInfo | URL, _init?: RequestInit) =>
    Response.json({ items: [] }),
  )
  const moderation: HubMyModerationView = {
    unseen: 0,
    reportsState: 'protected_hold',
    reports: [],
    removed: [],
  }
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = input instanceof Request ? input.url : String(input)
      if (new URL(url, 'https://kids.test').pathname === '/api/hub/my-moderation')
        return Response.json(moderation)
      return activityFetch(input, init)
    },
    { preconnect: originalFetch.preconnect },
  )
  localStorage.setItem('sz:kids:clube:onboarded:profile-1', '1')
  return activityFetch
}

let activityFetch: ReturnType<typeof installActivityFetch>
beforeEach(() => {
  activityFetch = installActivityFetch()
})

afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
  localStorage.clear()
})

describe('KidsSpaceContent — comportamento do boundary de apresentação', () => {
  test('encaminha navegação, abertura, composição e paginação do fórum', async () => {
    const props = contentProps()
    const onSelectChannel = mock(() => {})
    const onOpenThread = mock(() => {})
    const onToggleNew = mock(() => {})
    const onLoadMoreThreads = mock(() => {})

    render(
      <KidsSpaceContent
        {...props}
        navigation={{ ...props.navigation, onSelectChannel }}
        composer={{ ...props.composer, onToggleNew }}
        feed={{ ...props.feed, onOpenThread, onLoadMoreThreads }}
      />,
    )
    await waitFor(() => expect(activityFetch).toHaveBeenCalledTimes(1))

    fireEvent.click(screen.getByRole('button', { name: /Geral/ }))
    fireEvent.click(screen.getByRole('button', { name: /Começar conversa/ }))
    fireEvent.click(screen.getByRole('button', { name: /Meu jogo espacial/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Carregar mais conversas' }))

    expect(onSelectChannel).toHaveBeenCalledWith(channel)
    expect(onToggleNew).toHaveBeenCalledTimes(1)
    expect(onOpenThread).toHaveBeenCalledWith(thread)
    expect(onLoadMoreThreads).toHaveBeenCalledTimes(1)
  })

  test('encaminha motivo, cancelamento e envio do relato protegido', async () => {
    const props = contentProps()
    const onReportReasonChange = mock(() => {})
    const onCloseReport = mock(() => {})
    const onSubmitReport = mock(() => {})

    render(
      <KidsSpaceContent
        {...props}
        report={{
          reportOpen: true,
          reportReason: '',
          reportBusy: false,
          onReportReasonChange,
          onCloseReport,
          onSubmitReport,
        }}
      />,
    )
    await waitFor(() => expect(activityFetch).toHaveBeenCalledTimes(1))

    fireEvent.change(screen.getByRole('textbox', { name: 'Motivo do aviso' }), {
      target: { value: 'Mensagem inadequada' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    fireEvent.click(screen.getByRole('button', { name: 'Enviar relato' }))

    expect(onReportReasonChange).toHaveBeenCalledWith('Mensagem inadequada')
    expect(onCloseReport).toHaveBeenCalledTimes(1)
    expect(onSubmitReport).toHaveBeenCalledTimes(1)
  })

  test('encaminha retorno, denúncia, resposta e paginação dentro de uma conversa', () => {
    const props = contentProps()
    const onBackFromThread = mock(() => {})
    const onLoadMoreComments = mock(() => {})
    const onReport = mock(() => {})
    const onSendReply = mock(() => {})

    render(
      <KidsSpaceContent
        {...props}
        context={{ ...props.context, isWall: true }}
        discussion={{
          ...props.discussion,
          thread,
          comments: [comment],
          replyBody: 'Adorei!',
          commentsHasMore: true,
          onBackFromThread,
          onLoadMoreComments,
          onReport,
          onSendReply,
        }}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Voltar aos projetos' }))
    fireEvent.click(screen.getByRole('button', { name: 'Carregar mais respostas' }))
    fireEvent.click(screen.getAllByRole('button', { name: 'Avisar a equipe' })[0]!)
    fireEvent.click(screen.getByRole('button', { name: 'Comentar' }))

    expect(onBackFromThread).toHaveBeenCalledTimes(1)
    expect(onLoadMoreComments).toHaveBeenCalledTimes(1)
    expect(onReport).toHaveBeenCalledWith('threads', thread.id)
    expect(onSendReply).toHaveBeenCalledTimes(1)
  })

  test('os filtros do Mural pedem a ordem ao orquestrador e marcam a escolhida', () => {
    const props = contentProps()
    const onSortChange = mock((_sort: string) => {})
    render(
      <KidsSpaceContent
        {...props}
        context={{ ...props.context, isWall: true }}
        feed={{ ...props.feed, sort: 'recent', onSortChange }}
      />,
    )
    const grupo = screen.getByRole('group', { name: 'Ordem dos jogos' })
    expect(grupo).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Novidades' }).getAttribute('aria-pressed')).toBe(
      'true',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Mais jogados' }))
    fireEvent.click(screen.getByRole('button', { name: 'Atividade' }))
    expect(onSortChange.mock.calls).toEqual([['plays'], ['activity']])
    // "Da minha turma" da imagem não existe no sistema: não pode aparecer como filtro.
    expect(screen.queryByRole('button', { name: /minha turma/i })).toBeNull()
  })

  test('separa a prateleira do desafio e encaminha abertura e remix no Mural', () => {
    const props = contentProps()
    const showcase = {
      ...thread,
      isShowcase: true,
      playId: 'play-1',
      challengeKey: 'm:2026-08',
    }
    const onOpenThread = mock(() => {})
    const onRemix = mock(() => {})

    render(
      <KidsSpaceContent
        {...props}
        context={{ ...props.context, isWall: true }}
        discussion={{ ...props.discussion, onRemix }}
        feed={{
          ...props.feed,
          threads: [showcase],
          challengeThreads: [showcase],
          challenge: { key: 'm:2026-08', title: 'Aventura espacial', emoji: '🚀' },
          onOpenThread,
        }}
      />,
    )

    expect(screen.getByRole('region', { name: 'Tema do mês' })).toBeTruthy()
    fireEvent.click(screen.getByText('Meu jogo espacial').closest('button') as HTMLButtonElement)
    fireEvent.click(screen.getByRole('button', { name: 'Fazer a minha versão' }))

    expect(onOpenThread).toHaveBeenCalledWith(showcase)
    expect(onRemix).toHaveBeenCalledWith(showcase)
  })

  test('jogo com ferramenta ainda não conquistada: cadeado sem nível e o clique segue vivo', () => {
    const props = contentProps()
    const showcase = { ...thread, isShowcase: true, playId: 'play-1' }
    const onRemix = mock(() => {})
    render(
      <KidsSpaceContent
        {...props}
        context={{ ...props.context, isWall: true }}
        discussion={{
          ...props.discussion,
          thread: showcase,
          onRemix,
          remixLockFor: () => ({ bandName: null }),
        }}
      />,
    )

    // O nome acessível diz que está trancado (o cadeado é só ícone) e por quê, sem prometer nível.
    const botao = screen.getByRole('button', {
      name: 'Fazer a minha versão (trancado: as ferramentas deste jogo chegam nas trilhas)',
    })
    expect(screen.queryByText(/no nível/)).toBeNull()
    fireEvent.click(botao)
    expect(onRemix).toHaveBeenCalledWith(showcase)
  })

  test('jogo feito com código: o cadeado diz a faixa em que o código chega (prancha GK-Mural)', () => {
    const props = contentProps()
    const showcase = { ...thread, isShowcase: true, playId: 'play-1' }
    render(
      <KidsSpaceContent
        {...props}
        context={{ ...props.context, isWall: true }}
        discussion={{
          ...props.discussion,
          thread: showcase,
          onRemix: mock(() => {}),
          remixLockFor: () => ({ bandName: 'Arquiteto' }),
        }}
      />,
    )
    expect(
      screen.getByRole('button', {
        name: 'Fazer a minha versão · na faixa Arquiteto (trancado: o código deste jogo chega nessa faixa)',
      }),
    ).toBeTruthy()
  })

  test('visitante do Mural pode ver e jogar, sem controles sociais ou de cópia', () => {
    const props = contentProps()
    const showcase = { ...thread, isShowcase: true, playId: 'play-1' }
    render(
      <KidsSpaceContent
        {...props}
        context={{
          ...props.context,
          isWall: true,
          space: { ...props.context.space, canInteract: false },
        }}
        discussion={{
          ...props.discussion,
          thread: showcase,
          comments: [comment],
          onReact: null,
          canReply: false,
        }}
      />,
    )

    expect(screen.getByRole('link', { name: /Jogar/i })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Comentar' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Fazer a minha versão' })).toBeNull()
    expect(screen.queryByRole('button', { name: '👍' })).toBeNull()
    expect(screen.getByText(/Seu presente permite ver e jogar os projetos/)).toBeTruthy()
    expect(screen.getByText('Inspire-se com os jogos da turma')).toBeTruthy()
    expect(screen.getByText(props.context.space.description!)).toBeTruthy()
  })
})

describe('KidsSpaceContent — o Clube no celular não rola de lado', () => {
  // Medido na conferência (11/09/2026): a 390px a página rolava 62px de lado. A fileira de
  // canais rola por dentro do painel, mas a coluna `auto` da grade crescia até ela inteira,
  // e o "com novidades" (sr-only, absoluto) escapava do recorte da fileira. happy-dom não
  // faz layout: travam-se as duas classes que resolvem.
  test('a coluna dos canais encolhe e a fileira contém o que é absoluto dentro dela', async () => {
    await act(async () => {
      render(<KidsSpaceContent {...contentProps()} />)
    })
    const painel = screen.getByRole('navigation', { name: 'Canais do clube' })
    expect((painel.parentElement as HTMLElement).className.split(' ')).toContain('grid-cols-1')
    const fileira = painel.querySelector('ul') as HTMLElement
    expect(fileira.className.split(' ')).toEqual(
      expect.arrayContaining(['relative', 'overflow-x-auto']),
    )
  })
})

test('falha de consulta do mural oferece retry sem afirmar que a turma ainda não publicou', () => {
  const props = contentProps(),
    retry = mock(() => {})
  const view = render(
    <KidsSpaceContent
      {...props}
      context={{ ...props.context, isWall: true }}
      feed={{ ...props.feed, threads: [], state: 'unavailable', onRetry: retry }}
    />,
  )
  expect(view.getByRole('status').textContent).toContain('Não conseguimos trazer')
  fireEvent.click(view.getByRole('button', { name: 'Tentar novamente' }))
  expect(retry).toHaveBeenCalledTimes(1)
})
