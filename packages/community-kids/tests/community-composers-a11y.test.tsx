import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import { Profiler } from 'react'
import './support/editor'
import { naFaixa } from './support/plataforma'
import { fingirNavegacao } from './support/rota'

// Mantém o módulo completo: outros testes do mesmo processo usam exports adicionais.
const push = mock(() => {})
await fingirNavegacao({ useRouter: () => ({ push }) })

const { RecadoAberto } = await import('../src/components/kids/recados/conversa')
const { KidsSpaceViewClient } = await import('../src/components/kids/kids-space-view-client')

const { combinadosDoClubeKey } = await import('../src/components/kids/clube/combinados')
const marca = combinadosDoClubeKey('profile-1')

const Clube = () => (
  <KidsSpaceViewClient
    slug="clube"
    viewerId="profile-1"
    lockedView={null}
    convivio={{ voz: false, abrir: {} }}
  />
)

const originalFetch = globalThis.fetch

function installFetch() {
  globalThis.fetch = Object.assign(
    mock(async (input: RequestInfo | URL, init?: RequestInit) => {
      const path = String(input)
      if (path === '/api/hub/spaces/clube') {
        return Response.json({
          id: 'space-1',
          slug: 'clube',
          name: 'Clube dos Criadores',
          description: null,
          iconUrl: null,
          audience: 'kids',
          locked: false,
          canInteract: true,
        })
      }
      if (path === '/api/hub/spaces/clube/channels') {
        return Response.json({
          items: [
            {
              id: 'channel-1',
              spaceId: 'space-1',
              slug: 'geral',
              name: 'Geral',
              topic: null,
              postingPolicy: 'members',
              requiresApproval: false,
              hasUnread: false,
            },
          ],
        })
      }
      if (path === '/api/hub/channels/channel-1/threads') {
        return Response.json({ items: [], nextCursor: null, hasMore: false })
      }
      if (path === '/api/members/teacher-threads/thread-1') {
        return Response.json({
          id: 'thread-1',
          userId: 'profile-1',
          accountId: 'account-1',
          audience: 'kids',
          contextType: 'general',
          contextRef: null,
          courseId: null,
          lessonId: null,
          title: 'Conversa com o professor',
          lastMessageAt: '2026-08-16T12:00:00.000Z',
          createdAt: '2026-08-16T12:00:00.000Z',
          messages: [],
          nextCursor: null,
        })
      }
      if (init?.method === 'POST') return Response.json({ ok: true })
      throw new Error(`fetch de teste não previsto: ${path}`)
    }),
    { preconnect: originalFetch.preconnect },
  )
}

beforeEach(() => {
  installFetch()
  localStorage.setItem(marca, '1')
})
afterEach(() => {
  localStorage.removeItem(marca)
  globalThis.fetch = originalFetch
})

/** Rede de segurança para os dois fetches e o diálogo, não orçamento de latência. */
const ESPERA = { timeout: 5_000 } as const

// O prazo do caso inclui o carregamento do canal e a espera pelo editor.
const TETO_DO_CASO_MS = 45_000
const ESPERA_EDITOR = { timeout: 30_000 } as const

async function abrirNovaConversa() {
  render(<Clube />, { wrapper: naFaixa('construtor') })
  // A lista vazia substitui o botão inicial por outro com o mesmo nome.
  await screen.findByText('Nenhuma conversa ainda', {}, ESPERA)
  fireEvent.click(screen.getByRole('button', { name: 'Começar conversa' }))
}

describe('nomes acessíveis dos compositores da comunidade', () => {
  test(
    'o primeiro clique não é desfeito pelo carregamento inicial do canal',
    async () => {
      let clicked = false
      render(
        <Profiler
          id="initial-channel-composer"
          onRender={() => {
            const [button] = screen.queryAllByRole('button', { name: 'Começar conversa' })
            if (!button || clicked) return
            clicked = true
            // Exercita o intervalo entre o botão entrar no DOM e os efeitos passivos
            // da carga inicial: o reset atrasado não pode desfazer um clique novo.
            button.click()
          }}
        >
          <Clube />
        </Profiler>,
        { wrapper: naFaixa('construtor') },
      )
      await screen.findByRole('textbox', { name: 'Título da conversa' }, ESPERA)
      expect(clicked).toBe(true)
    },
    TETO_DO_CASO_MS,
  )

  test(
    'o campo de resposta dos recados tem label persistente',
    async () => {
      render(<RecadoAberto threadId="thread-1" viewerId="profile-1" voz={false} figura={null} />, {
        wrapper: naFaixa('construtor'),
      })

      await screen.findByRole('textbox', { name: 'Resposta para a equipe' })
    },
    TETO_DO_CASO_MS,
  )

  test(
    'o título da nova conversa tem label persistente',
    async () => {
      await abrirNovaConversa()
      expect(
        await screen.findByRole('textbox', { name: 'Título da conversa' }, ESPERA_EDITOR),
      ).toBeTruthy()
    },
    TETO_DO_CASO_MS,
  )

  test(
    'o corpo da nova conversa expõe o editor rico como campo nomeado',
    async () => {
      await abrirNovaConversa()
      expect(
        await screen.findByRole('textbox', { name: 'Mensagem da conversa' }, ESPERA_EDITOR),
      ).toBeTruthy()
    },
    TETO_DO_CASO_MS,
  )
})
