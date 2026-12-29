import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import {
  PathnameContext,
  SearchParamsContext,
} from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { createRoot } from 'react-dom/client'
import { ParentPageTitle } from '../../src/app/(app)/minha-familia/_components/parent-ui'
import { ProfileEditor } from '../../src/app/(app)/minha-familia/_components/profile-editor'
import { childTabOf } from '../../src/app/(app)/minha-familia/parent-routes'
import { CriancaPaginaView } from '../../src/components/familia/crianca/crianca-pagina'
import type { CriancaPagina } from '../../src/lib/crianca-data'
import { lido } from '../../src/lib/home-data'
import type { ProfileView } from '../../src/lib/types'
import { paginaDoTheo } from './crianca-pagina'

const profile: ProfileView = {
  id: '44444444-aaaa-4444-8444-444444444444',
  name: 'Lua',
  fullName: 'Lua Teste',
  publicNickname: 'Lua',
  identityConfirmed: true,
  avatarUrl: null,
  whatsapp: null,
  birthDate: '2016-04-10',
  publicProfileEnabled: false,
  sortOrder: 0,
}

/**
 * A página da criança (Mesa da família, lote 3) com a leitura pronta, como o servidor entrega: a
 * aba Autorizações com uma linha esperando a decisão e a aba Limites com as chaves já lidas.
 */
function paginaDaLua(): CriancaPagina {
  const aba = childTabOf(new URLSearchParams(window.location.search).get('aba'))
  const pagina = paginaDoTheo({ aba })
  return {
    ...pagina,
    crianca: { ...pagina.crianca, id: profile.id, name: 'Lua', birthDate: profile.birthDate },
    origem: { kind: 'legado', profile },
    autorizacoesPendentes: null,
    autorizacoes: pagina.autorizacoes
      ? {
          visao: lido({
            profileId: profile.id,
            items: [
              {
                purpose: 'live_camera',
                purposeLabel: 'Câmera na oficina',
                context: { kind: 'platform' },
                contextName: null,
                state: 'pending',
                effective: { state: 'pending', reason: 'missing_consent' },
                policy: null,
                lastDecision: null,
                ownDecision: null,
                versionChanged: false,
                blockedByGeneralDecision: false,
              },
            ],
          }),
          revisao: null,
          responsaveis: null,
        }
      : null,
  }
}

const router = { back() {}, forward() {}, refresh() {}, push() {}, replace() {}, prefetch() {} }
const crianca = window.location.pathname.startsWith('/minha-familia/crianca/')
const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(
  <AppRouterContext.Provider value={router as never}>
    <PathnameContext.Provider value={window.location.pathname}>
      <SearchParamsContext.Provider value={new URLSearchParams(window.location.search) as never}>
        {crianca ? (
          <CriancaPaginaView pagina={paginaDaLua()} />
        ) : (
          <main className="mx-auto max-w-3xl space-y-6 p-4 sm:p-8">
            <ParentPageTitle
              title="Cadastro da criança"
              text="Confira as informações de Lua na área dos responsáveis."
            />
            <ProfileEditor profile={profile} embedded />
          </main>
        )}
      </SearchParamsContext.Provider>
    </PathnameContext.Provider>
  </AppRouterContext.Provider>,
)
