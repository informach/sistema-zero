import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import {
  PathnameContext,
  SearchParamsContext,
} from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { createRoot } from 'react-dom/client'
import { CommunityFrame } from '../../src/components/community/community-frame'
import { AjudaView } from '../../src/components/familia/ajuda/ajuda-view'
import { type AjudaLeitura, abertoDoEndereco } from '../../src/lib/ajuda'
import { FALHOU } from '../../src/lib/home-data'
import { leituraDaAjuda, suporteDaPrancha } from './ajuda-exemplo'
import { CONTA, CRIANCAS } from './recados-exemplo'

/**
 * A Ajuda da Mesa da família (lote 6) com os componentes reais e a moldura: `/ajuda` (a prancha),
 * `?variacao=ligado|falha|vazio` e os endereços que abrem "Falar com a equipe" (`?fila=`,
 * `?canal=privacidade`, `?chamado=`). A leitura chega como `readAjuda` entrega. Só exemplo.
 */
const pathname = window.location.pathname
const params = new URLSearchParams(window.location.search)
const variacao = params.get('variacao')
const router = { back() {}, forward() {}, refresh() {}, push() {}, replace() {}, prefetch() {} }
const user = {
  id: CONTA,
  email: 'mariana@exemplo.com',
  firstName: 'Mariana',
  lastName: 'Lima',
  role: 'customer',
  status: 'active',
  avatarUrl: null,
} as never

function leitura(): AjudaLeitura {
  if (variacao === 'anteriores') {
    const base = leituraDaAjuda()
    if (base.chamados.state === 'ok')
      base.chamados.value = {
        ...base.chamados.value,
        items: base.chamados.value.items.slice(0, 1),
        hasMore: true,
        nextCursor: 'mais',
      }
    return base
  }
  if (variacao === 'falha')
    return leituraDaAjuda({
      chamados: FALHOU,
      colecoes: FALHOU,
      tutoriais: FALHOU,
      criancas: FALHOU,
    })
  if (variacao === 'vazio')
    return leituraDaAjuda({
      chamados: {
        state: 'ok',
        value: { items: [], total: 0, hasMore: false, nextCursor: null } as never,
      },
      criancas: { state: 'ok', value: [] },
    })
  if (variacao === 'ligado') {
    const [theo, sofia] = suporteDaPrancha()
    if (!theo || !sofia) throw new Error('Crianças da prova ausentes.')
    return leituraDaAjuda({
      criancas: {
        state: 'ok',
        value: [
          {
            ...theo,
            estado: 'ligado',
            ultimaVisita: {
              at: '2026-12-15T13:00:00.000Z',
              until: '2026-12-15T13:30:00.000Z',
              staffName: 'Ana',
            },
          },
          { ...sofia, estado: 'sem-permissao' },
        ],
      },
    })
  }
  return leituraDaAjuda()
}

function Fixture() {
  const query = Object.fromEntries(params.entries())
  return (
    <AppRouterContext.Provider value={router as never}>
      <PathnameContext.Provider value={pathname}>
        <SearchParamsContext.Provider value={params as never}>
          <CommunityFrame
            user={user}
            banner={null}
            temCrianca={variacao !== 'vazio'}
            criancas={variacao === 'vazio' ? [] : CRIANCAS}
            nickname="Lua Criadora"
          >
            <AjudaView leitura={leitura()} aberto={abertoDoEndereco(query)} />
          </CommunityFrame>
        </SearchParamsContext.Provider>
      </PathnameContext.Provider>
    </AppRouterContext.Provider>
  )
}

const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(<Fixture />)
