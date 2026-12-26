import type { StudyProfile } from '@sistemazero/member-shell/lib/study-access'
import { PecasDoKids } from '@sistemazero/ui/kids'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import {
  PathnameContext,
  SearchParamsContext,
} from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import type { ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import JogarNaoAbriu from '../../src/app/jogar/[id]/error'
import { AjudaParaEntrar } from '../../src/components/kids/entrada/ajuda'
import { ContaNoFamilia } from '../../src/components/kids/entrada/conta-no-familia'
import { PortaDoKids } from '../../src/components/kids/entrada/porta'
import { QuemVaiEntrar } from '../../src/components/kids/entrada/quem-vai-entrar'
import { ProfilesUnavailable } from '../../src/components/kids/profiles-unavailable'
import { StudentEntry } from '../../src/components/kids/student-entry'
import { SupportProfileSelector } from '../../src/components/kids/support-profile-selector'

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
  porta: () => <QuemVaiEntrar crianca="/login/aluno" responsavel="https://familia.example/login" />,
  familia: () => (
    <ContaNoFamilia
      titulo="A conta do responsável agora fica no Sistema Zero Família"
      frase="Abra o Sistema Zero Família no navegador e entre com o mesmo e-mail. Lá ficam a senha, os convites e tudo o que é da família."
    />
  ),
  dupla: () => (
    <StudentEntry
      profiles={[
        perfil(1, 'Debinha', { lastUsed: true, photoUrl: '/ilustra/debinha-flat-rosto.webp' }),
        perfil(2, 'Dedé', { photoUrl: '/ilustra/dede-flat-rosto.webp' }),
      ]}
    />
  ),
  prazo: () => (
    <StudentEntry
      profiles={[
        perfil(1, 'Debinha', {
          lastUsed: true,
          photoUrl: '/ilustra/debinha-flat-rosto.webp',
          expiresAt: new Date(Date.now() + 86400000).toISOString(),
        }),
        perfil(2, 'Dedé', {
          available: false,
          expiresAt: new Date(Date.now() - 86400000).toISOString(),
        }),
      ]}
    />
  ),
  quem: () => <StudentEntry profiles={CRIANCAS} />,
  codigo: () => <StudentEntry profiles={[]} />,
  ajuda: () => (
    <AjudaParaEntrar
      familia="https://familia.example/login"
      forgot="https://familia.example/esqueci-senha"
    />
  ),
  suporte: () => (
    <SupportProfileSelector
      profiles={[{ id: 'a', name: 'Lia' }]}
      familyChildren={[
        { id: 'b', name: 'Theo', supportAllowed: true },
        { id: 'c', name: 'Maria Antonieta', supportAllowed: false },
      ]}
      actorName="Equipe"
      familyName="Responsável"
      mode="readonly"
    />
  ),
}
/** As que já trazem a porta. */
const INTEIRAS: Record<string, () => ReactNode> = {
  jogo: () => <JogarNaoAbriu error={new Error('prova')} reset={nada} />,
  perfis: () => <ProfilesUnavailable />,
}

const raiz = document.getElementById('root')
if (raiz)
  createRoot(raiz).render(
    <PecasDoKids>
      <AppRouterContext.Provider value={router as never}>
        <PathnameContext.Provider value="/">
          <SearchParamsContext.Provider value={busca}>
            <div data-tela={tela}>
              {INTEIRAS[tela]?.() ?? <PortaDoKids>{TELAS[tela]?.()}</PortaDoKids>}
            </div>
          </SearchParamsContext.Provider>
        </PathnameContext.Provider>
      </AppRouterContext.Provider>
    </PecasDoKids>,
  )
