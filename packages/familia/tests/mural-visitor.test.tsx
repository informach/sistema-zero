import { describe, expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { CabecalhoDoMural } from '../src/components/familia/community/mural-telas'
import {
  MURAL_VISITOR_NOTE,
  ThreadDetail,
} from '../src/components/familia/community/space-view-client'
import { muralVisitor } from '../src/lib/mural-visitor'
import type { HubThreadView } from '../src/lib/types'

/**
 * Visitante do Mural adulto (20/10/2026): depois do presente, a pessoa ainda vê e joga, mas o hub
 * devolve `canInteract: false`. A conversa esconde comentar e reagir e mostra a continuidade.
 */

const thread = {
  id: 't1',
  channelId: 'c1',
  authorId: 'u2',
  authorDisplayName: 'Ana',
  authorAvatarUrl: null,
  title: 'Meu primeiro jogo',
  body: 'Jogue e me diga.',
  attachments: [],
  reactions: [{ emoji: '👍', count: 3, reactedByMe: false }],
  isShowcase: true,
  isLocked: false,
  createdAt: '2026-10-20T12:00:00.000Z',
} as unknown as HubThreadView

const render = (canInteract: boolean, attachmentsAllowed = true) =>
  renderToStaticMarkup(
    <ThreadDetail
      thread={thread}
      comments={[]}
      newComments={[]}
      hasMoreComments={false}
      loadingMoreComments={false}
      onLoadMoreComments={() => {}}
      busy={false}
      commentBody=""
      setCommentBody={() => {}}
      commentAttachments={[]}
      setCommentAttachments={() => {}}
      onBack={() => {}}
      backLabel="Voltar aos jogos"
      paned={false}
      onSend={() => {}}
      onReact={() => {}}
      onReport={() => {}}
      authorLabel={() => 'Ana'}
      canInteract={canInteract}
      attachmentsAllowed={attachmentsAllowed}
    />,
  )

describe('conversa do Mural para o visitante', () => {
  test('comunidade parental preserva a conversa e retira o envio de arquivos', () => {
    const html = render(true, false)
    expect(html).toContain('Escreva um comentário')
    expect(html).toContain('Compartilhe texto e links internos, sem anexos.')
    expect(html).not.toContain('Anexar arquivo')
    expect(render(true)).toContain('Anexar arquivo')
  })
  test('sem interação: nada de comentar ou reagir, e o recado leva ao pacote da família', () => {
    const html = render(false)
    expect(html).not.toContain('Escreva um comentário')
    expect(html).not.toContain('Comentar')
    expect(html).not.toContain('aria-pressed')
    // As contagens seguem à vista, só para ler.
    expect(html).toContain('aria-label="Reações"')
    expect(html).toContain(MURAL_VISITOR_NOTE)
    expect(html).toContain('href="/pacote?de=mural"')
    expect(html).not.toContain('comunidade-dos-criadores')
  })

  test('com interação: o comentário e as reações voltam', () => {
    const html = render(true)
    expect(html).toContain('Escreva um comentário')
    expect(html).toContain('aria-pressed')
    expect(html).not.toContain(MURAL_VISITOR_NOTE)
  })
})

describe('cabeçalho do Mural adulto para o visitante', () => {
  test('só é visitante quando o hub responde canInteract: false', () => {
    expect(muralVisitor({ status: 200, body: { canInteract: false } })).toBe(true)
    expect(muralVisitor({ status: 200, body: { canInteract: false, locked: true } })).toBe(false)
    expect(muralVisitor({ status: 200, body: { canInteract: true } })).toBe(false)
    // Hub fora ou resposta sem o campo: a página segue como sempre (o hub decide no clique).
    expect(muralVisitor(null)).toBe(false)
    expect(muralVisitor({ status: 503, body: null })).toBe(false)
    expect(muralVisitor({ status: 200, body: {} })).toBe(false)
  })

  test('a página esconde "Publicar um jogo meu" e o "comente" do visitante', async () => {
    const source = await Bun.file(
      new URL('../src/app/(app)/comunidade/mural/page.tsx', import.meta.url),
    ).text()
    expect(source).toContain('shell.hub.getSpaceReadonly(CREATOR_SHOWCASE_SLUGS.adult)')
    expect(source).toContain('visitor: muralVisitor(space)')
    expect(source).toMatch(/<CabecalhoDoMural[\s\S]*visitor=\{remix\.visitor\}/)

    // O cabeçalho (Mesa da família, lote 5) com e sem o visitante.
    const cabecalho = (visitor: boolean) =>
      renderToStaticMarkup(<CabecalhoDoMural locked={false} visitor={visitor} studioReady />)
    const membro = cabecalho(false)
    expect(membro).toContain('Publicar um jogo meu')
    expect(membro).toContain('faça a sua versão no Estúdio quando o jogo permitir.')
    const visitante = cabecalho(true)
    expect(visitante).not.toContain('Publicar um jogo meu')
    expect(visitante).not.toContain('comente')
    expect(visitante).toContain('Jogue no navegador.')
  })
})
