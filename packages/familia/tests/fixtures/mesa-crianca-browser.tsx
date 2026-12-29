import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import {
  PathnameContext,
  SearchParamsContext,
} from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { createRoot } from 'react-dom/client'
import { childPlaceOf, childTabOf } from '../../src/app/(app)/minha-familia/parent-routes'
import { CommunityFrame } from '../../src/components/community/community-frame'
import { CriancaPaginaView } from '../../src/components/familia/crianca/crianca-pagina'
import { KidsOriginProvider } from '../../src/components/familia/parents/kids-origin'
import { guardaDoTheo, paginaDoTheo } from './crianca-pagina'

/**
 * A página da criança da Mesa da família (lote 3) com os componentes reais, dentro da moldura,
 * em `/minha-familia/crianca/<id>?aba=semana|limites|autorizacoes|perfil[&pedido=<id>]`. A
 * leitura chega pronta, como `readChildPage` entrega (`paginaDoTheo`); os nomes e números são só
 * exemplo, os das pranchas. O roteador não navega: a prova troca de aba pelo endereço.
 */
const router = { back() {}, forward() {}, refresh() {}, push() {}, replace() {}, prefetch() {} }
const search = new URLSearchParams(window.location.search)
const user = {
  id: '66666666-aaaa-4666-8666-666666666666',
  email: 'mariana@exemplo.com',
  firstName: 'Mariana',
  lastName: 'Lima',
  role: 'customer',
  status: 'active',
  avatarUrl: null,
} as never

const pagina = paginaDoTheo({
  guarda: search.has('guarda')
    ? guardaDoTheo('principal', [
        'read_progress',
        'organize_activities',
        'manage_consents',
        'communicate',
      ])
    : undefined,
  aba: childTabOf(search.get('aba')),
  onde: childPlaceOf(search.get('aba'), search.get('onde')),
  pedido: search.get('pedido') ?? undefined,
})

function Fixture() {
  return (
    <AppRouterContext.Provider value={router as never}>
      <PathnameContext.Provider value={window.location.pathname}>
        <SearchParamsContext.Provider value={search as never}>
          <CommunityFrame
            user={user}
            banner={null}
            temCrianca
            criancas={[
              { id: pagina.crianca.id, name: 'Theo', band: 'explorador' },
              { id: '55555555-aaaa-4555-8555-555555555555', name: 'Sofia', band: 'construtor' },
            ]}
            nickname="Lua Criadora"
          >
            <KidsOriginProvider origin="https://kids.test">
              <CriancaPaginaView pagina={pagina} />
            </KidsOriginProvider>
          </CommunityFrame>
        </SearchParamsContext.Provider>
      </PathnameContext.Provider>
    </AppRouterContext.Provider>
  )
}

const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(<Fixture />)
