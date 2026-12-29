import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import {
  PathnameContext,
  SearchParamsContext,
} from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { createRoot } from 'react-dom/client'
import RecadosPage from '../../src/app/(app)/recados/page'
import { CommunityFrame } from '../../src/components/community/community-frame'
import { ConversaDaCrianca } from '../../src/components/familia/recados/conversa-da-crianca'
import { RecadoThreadClient } from '../../src/components/familia/recados/recado-thread-client'
import { RecadosView } from '../../src/components/familia/recados/recados-view'
import { type RecadosLeitura, SEM_FALHAS } from '../../src/lib/recados'
import {
  CONTA,
  CONTADOR,
  CRIANCAS,
  conversaDaCrianca,
  conversaDoTheo,
  estudoDoAdulto,
  FAROL,
  leituraDosRecados,
  NOITE,
  pedidoGuardado,
  recadosDaPrancha,
  SOFIA,
  THEO,
} from './recados-exemplo'

/**
 * Os Recados da Mesa da família (lote 6) com os componentes reais e a moldura: a lista
 * (`/recados`, com `?variacao=vazio|falha|sem-crianca|guardado`), a conversa do adulto
 * (`/recados/<id>`, lida pelo transporte da prova) e a conversa de uma criança, só para ler
 * (`/recados/crianca/<id>/<conversa>`). A leitura chega como `readRecados` entrega. Os nomes são
 * os da prancha, só exemplo.
 */
const pathname = window.location.pathname
const params = new URLSearchParams(window.location.search)
const variacao = params.get('variacao')
const router = {
  back() {},
  forward() {},
  refresh() {
    window.location.reload()
  },
  push(href: string) {
    window.location.assign(href)
  },
  replace(href: string) {
    window.location.replace(href)
  },
  prefetch() {},
}
const user = {
  id: CONTA,
  email: 'mariana@exemplo.com',
  firstName: 'Mariana',
  lastName: 'Lima',
  role: 'customer',
  status: 'active',
  avatarUrl: null,
} as never

const soAdulto = ['vivi', 'helena', 'sem-crianca', 'primeira'].includes(variacao ?? '')
function leitura(): RecadosLeitura {
  if (variacao === 'primeira')
    return leituraDosRecados({
      criancas: [],
      itens: [],
      novos: 0,
      cursor: { adulto: null, criancas: {} },
    })
  if (variacao === 'vivi' || variacao === 'helena')
    return leituraDosRecados({
      criancas: [],
      itens: [{ kind: 'adulto', thread: estudoDoAdulto(variacao === 'vivi').thread }],
      cursor: { adulto: null, criancas: {} },
    })

  if (variacao === 'vazio')
    return leituraDosRecados({ itens: [], novos: 0, cursor: { adulto: null, criancas: {} } })
  if (variacao === 'sem-crianca')
    return leituraDosRecados({
      criancas: [],
      itens: recadosDaPrancha().filter((item) => item.kind === 'adulto'),
      cursor: { adulto: null, criancas: {} },
    })
  if (variacao === 'falha')
    return leituraDosRecados({
      novos: null,
      itens: recadosDaPrancha().filter((item) => item.kind === 'crianca' && item.childId === THEO),
      cursor: { adulto: null, criancas: { [THEO]: null } },
      falhas: { ...SEM_FALHAS, adulto: true, criancas: [SOFIA] },
    })
  if (variacao === 'guardado')
    return leituraDosRecados({
      itens: [
        ...recadosDaPrancha(),
        { kind: 'guardado', childId: SOFIA, pedido: pedidoGuardado() },
      ],
    })
  return leituraDosRecados()
}

function Direita() {
  if (pathname === `/recados/crianca/${THEO}/${NOITE}`)
    return (
      <ConversaDaCrianca
        crianca={CRIANCAS[0] as (typeof CRIANCAS)[number]}
        inicial={conversaDoTheo()}
      />
    )
  if (pathname === `/recados/crianca/${SOFIA}/${CONTADOR}`)
    return (
      <ConversaDaCrianca
        crianca={CRIANCAS[1] as (typeof CRIANCAS)[number]}
        inicial={{
          conversation: conversaDaCrianca(CONTADOR, {
            title: 'O contador não para',
            contextType: 'general',
            workflowStatus: 'waiting_teacher',
            lastMessageAt: '2026-12-14T19:30:00.000Z',
            createdAt: '2026-12-14T19:30:00.000Z',
            courseTitle: 'Desafio do Primeiro Jogo',
            lessonLabel: 'aula 3',
            lastMessagePreview: 'O contador não para quando o tempo acaba.',
            lastMessageRole: 'student',
            lastMessageSequence: 1,
            withdrawable: true,
          }),
          messages: [
            {
              id: '50000000-0000-4000-8000-000000000003',
              authorRole: 'student',
              authorName: null,
              body: 'O contador não para quando o tempo acaba. O que eu faço?',
              spoken: false,
              createdAt: '2026-12-14T19:30:00.000Z',
            },
          ],
          hasMore: false,
          nextCursor: null,
        }}
      />
    )
  if (pathname === `/recados/${FAROL}`)
    return <RecadoThreadClient threadId={FAROL} viewerId={CONTA} />
  return <RecadosPage />
}

function Fixture() {
  return (
    <AppRouterContext.Provider value={router as never}>
      <PathnameContext.Provider value={pathname}>
        <SearchParamsContext.Provider value={params as never}>
          <CommunityFrame
            user={user}
            banner={null}
            temCrianca={!soAdulto}
            criancas={soAdulto ? [] : CRIANCAS}
            nickname="Lua Criadora"
          >
            <RecadosView leitura={leitura()} voce="M" viewerId={CONTA}>
              <Direita />
            </RecadosView>
          </CommunityFrame>
        </SearchParamsContext.Provider>
      </PathnameContext.Provider>
    </AppRouterContext.Provider>
  )
}

const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(<Fixture />)
