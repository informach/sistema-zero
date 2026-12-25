import type { StudyProfile } from '@sistemazero/member-shell/lib/study-access'
import { PecasDoKids } from '@sistemazero/ui/kids'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import {
  PathnameContext,
  SearchParamsContext,
} from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import type { ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { AjudaParaEntrar } from '../../src/components/kids/entrada/ajuda'
import { PortaDoKids } from '../../src/components/kids/entrada/porta'
import { StudentEntry } from '../../src/components/kids/student-entry'

/** A entrada, uma tela de cada vez: `?tela=<nome>`. Dados de exemplo. */
const busca = new URLSearchParams(location.search)
const tela = busca.get('tela') ?? 'quem'
const nada = () => {}
const router = {
  bfcacheId: 'entrada-qa',
  back: nada,
  forward: nada,
  refresh: nada,
  hmrRefresh: nada,
  push: nada,
  replace: nada,
  prefetch: nada,
}
const perfil = (n: number, name: string, extra: Partial<StudyProfile> = {}): StudyProfile => ({
  id: `${n}1111111-1111-4111-8111-111111111111`,
  name,
  available: true,
  expiresAt: null,
  revoked: false,
  ...extra,
})
const CRIANCAS = [
  perfil(1, 'Lia', { pinRequired: true, photoUrl: '/ilustra/explorador/helena-rosto.webp' }),
  perfil(2, 'Theo'),
  perfil(3, 'Maria Antonieta', { available: false }),
]
const TELAS: Record<string, () => ReactNode> = {
  quem: () => <StudentEntry profiles={CRIANCAS} />,
  codigo: () => <StudentEntry profiles={[]} />,
  ajuda: () => (
    <AjudaParaEntrar
      familia="https://familia.example/login"
      forgot="https://familia.example/esqueci-senha"
    />
  ),
}

const raiz = document.getElementById('root')
if (raiz)
  createRoot(raiz).render(
    <PecasDoKids>
      <AppRouterContext.Provider value={router as never}>
        <PathnameContext.Provider value="/">
          <SearchParamsContext.Provider value={busca}>
            <div data-tela={tela}>
              <PortaDoKids>{TELAS[tela]?.()}</PortaDoKids>
            </div>
          </SearchParamsContext.Provider>
        </PathnameContext.Provider>
      </AppRouterContext.Provider>
    </PecasDoKids>,
  )
