import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import {
  PathnameContext,
  SearchParamsContext,
} from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { createRoot } from 'react-dom/client'
import { FamilyProfileCreationClient } from '../../src/app/(app)/minha-familia/criancas/nova/family-profile-recovery-client'
import { CommunityFrame } from '../../src/components/community/community-frame'
import { AdultosDaCasa } from '../../src/components/familia/minha-familia/adultos-da-casa'
import { FazerJunto } from '../../src/components/familia/minha-familia/fazer-junto'
import { VisaoGeralFamilia } from '../../src/components/familia/minha-familia/visao-geral'
import {
  MARIANA,
  SOFIA,
  THEO,
  type VariacaoDaFamilia,
  visaoDeExemplo,
} from './minha-familia-exemplo'

/**
 * Minha família da Mesa da família (lote 3) com os componentes reais e a moldura: a visão geral
 * (`/minha-familia/criancas?variacao=decisoes|em-dia|uma-crianca|falha`), Adultos da casa
 * (`/minha-familia/responsaveis`), Adicionar uma criança (`/minha-familia/criancas/nova`) e Fazer
 * junto (`/minha-familia/fazer-junto`). A visão geral chega como o `readFamilyOverview` entrega
 * (já lida); as outras telas leem pelo transporte da prova (`mesa-familia-browser.mjs`). Os nomes e
 * números são só exemplo, os mesmos das pranchas.
 */
const router = { back() {}, forward() {}, refresh() {}, push() {}, replace() {}, prefetch() {} }
const pathname = window.location.pathname
const variacao = (new URLSearchParams(window.location.search).get('variacao') ??
  'decisoes') as VariacaoDaFamilia
const user = {
  id: MARIANA,
  email: 'mariana@exemplo.com',
  firstName: 'Mariana',
  lastName: 'Lima',
  role: 'customer',
  status: 'active',
  avatarUrl: null,
} as never
const KIDS = [
  { id: THEO, name: 'Theo' },
  { id: SOFIA, name: 'Sofia' },
]

function Tela() {
  if (pathname === '/minha-familia/responsaveis')
    return <AdultosDaCasa userId={MARIANA} initialProfileId={null} />
  if (pathname === '/minha-familia/criancas/nova')
    return <FamilyProfileCreationClient parentId={MARIANA} />
  if (pathname === '/minha-familia/fazer-junto')
    return <FazerJunto kids={KIDS} viewerId={MARIANA} compraPelaConta />
  return <VisaoGeralFamilia visao={visaoDeExemplo(variacao)} />
}

function Fixture() {
  const criancas =
    pathname === '/minha-familia/criancas' && variacao === 'uma-crianca'
      ? [{ id: THEO, name: 'Theo', band: 'construtor' as const }]
      : [
          { id: THEO, name: 'Theo', band: 'construtor' as const },
          { id: SOFIA, name: 'Sofia', band: 'explorador' as const },
        ]
  return (
    <AppRouterContext.Provider value={router as never}>
      <PathnameContext.Provider value={pathname}>
        <SearchParamsContext.Provider value={new URLSearchParams() as never}>
          <CommunityFrame
            user={user}
            banner={null}
            temCrianca
            criancas={criancas}
            nickname="Lua Criadora"
          >
            <Tela />
          </CommunityFrame>
        </SearchParamsContext.Provider>
      </PathnameContext.Provider>
    </AppRouterContext.Provider>
  )
}

const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(<Fixture />)
