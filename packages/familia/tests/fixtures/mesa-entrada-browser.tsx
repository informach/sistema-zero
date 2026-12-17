import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import {
  PathnameContext,
  SearchParamsContext,
} from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import type { ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { ParentShell } from '../../src/app/(app)/minha-familia/_components/parent-shell'
import { GuardianInvitationAcceptCard } from '../../src/app/(app)/minha-familia/responsaveis/convite/guardian-invitation-accept-card'
import { BloqueadoTela } from '../../src/app/(auth)/bloqueado/bloqueado-tela'
import { GuardianInvitationEntry } from '../../src/app/(auth)/convite/responsavel/guardian-invitation-entry'
import { LoginTela } from '../../src/app/(auth)/login/login-tela'
import { BoasVindasTopo } from '../../src/app/boas-vindas/boas-vindas-topo'
import { WelcomeClient } from '../../src/app/boas-vindas/welcome-client'
import { CommunityFrame } from '../../src/components/community/community-frame'
import { BilheteFlow } from '../../src/components/familia/school/bilhete-flow'
import { BilheteTopo } from '../../src/components/familia/school/bilhete-top'
// As cenas do "Confirme que é você" (o diálogo e a página reserva), do mesmo lote.
import { CENAS_CONFIRMAR } from './mesa-confirmar-cena'

/**
 * As telas de entrada da Mesa da família (lote 7): Entrar, a área fechada, as boas-vindas, o
 * convite (a entrada pública e o aceite com a prévia) e o bilhete, com os componentes reais, como
 * as páginas montam (cada página do servidor só confere a sessão e entrega a mesma tela). A prova
 * (`tests/mesa-entrada-browser.mjs`) responde às rotas pela API falsa e escolhe o cenário.
 *
 * Para registrar uma cena nova: um item em `CENAS` (o `id` vira o endereço `/cena/<id>`) e o mesmo
 * `id` na lista da prova. Os nomes são só exemplo, os das pranchas.
 */
const MARIANA = '66666666-aaaa-4666-8666-666666666666'
const THEO = '44444444-aaaa-4444-8444-444444444444'
const SOFIA = '55555555-aaaa-4555-8555-555555555555'
const router = { back() {}, forward() {}, refresh() {}, push() {}, replace() {}, prefetch() {} }
const user = {
  id: MARIANA,
  email: 'mariana@exemplo.com.br',
  firstName: 'Mariana',
  lastName: 'Lima',
  role: 'customer',
  status: 'active',
  phone: '11987654321',
  passwordSet: true,
}

type Cena = { id: string; titulo: string; render: () => ReactNode }

function NaMoldura({ children }: { children: ReactNode }) {
  return (
    <CommunityFrame
      user={user as never}
      banner={null}
      temCrianca
      criancas={[
        { id: THEO, name: 'Theo', band: 'explorador' },
        { id: SOFIA, name: 'Sofia', band: 'construtor' },
      ]}
      nickname="Lua Criadora"
    >
      {children}
    </CommunityFrame>
  )
}

function BoasVindas({ acompanhar }: { acompanhar: boolean }) {
  return (
    <div className="min-h-screen bg-background">
      <BoasVindasTopo />
      <main>
        <WelcomeClient
          viewerId={MARIANA}
          firstName="Mariana"
          lastName="Lima"
          identity={{
            nickname: null,
            welcomeAudience: acompanhar ? 'me_and_child_now' : null,
            nicknameModerated: false,
            version: 0,
          }}
        />
      </main>
    </div>
  )
}

function Bilhete() {
  return (
    <div className="min-h-dvh bg-background">
      <BilheteTopo name="Mariana Lima" />
      <main className="mx-auto w-full max-w-[70rem] px-4 pt-8 pb-16 sm:px-6 md:pt-11">
        <BilheteFlow
          parentName="Mariana Lima"
          profiles={[
            { id: THEO, name: 'Theo', nickname: 'Raio Azul', age: 8, birthDate: '2018-03-12' },
            { id: SOFIA, name: 'Sofia', nickname: null, age: 11, birthDate: '2015-06-02' },
          ]}
        />
      </main>
    </div>
  )
}

export const CENAS: Cena[] = [
  { id: 'login', titulo: 'Entrar', render: () => <LoginTela next={null} /> },
  { id: 'bloqueado', titulo: 'A área fechada', render: () => <BloqueadoTela /> },
  {
    id: 'boas-vindas',
    titulo: 'Boas-vindas',
    render: () => <BoasVindas acompanhar={false} />,
  },
  {
    id: 'boas-vindas-acompanhar',
    titulo: 'Boas-vindas com "Acompanhar uma criança"',
    render: () => <BoasVindas acompanhar />,
  },
  {
    id: 'convite-publico',
    titulo: 'O convite, antes de entrar',
    render: () => <GuardianInvitationEntry />,
  },
  {
    id: 'convite-aceite',
    titulo: 'O convite, depois de entrar',
    render: () => (
      <NaMoldura>
        <ParentShell active="familia" parentName="Mariana">
          <GuardianInvitationAcceptCard />
        </ParentShell>
      </NaMoldura>
    ),
  },
  { id: 'bilhete', titulo: 'O bilhete da escola', render: () => <Bilhete /> },
  ...CENAS_CONFIRMAR.map((cena) => ({
    ...cena,
    render: () => <NaMoldura>{cena.render()}</NaMoldura>,
  })),
]

function Fixture() {
  const id = window.location.pathname.replace(/^\/cena\//, '')
  const cena = CENAS.find((item) => item.id === id)
  if (!cena) throw new Error(`Cena desconhecida: ${id}`)
  return (
    <AppRouterContext.Provider value={router as never}>
      <PathnameContext.Provider value={window.location.pathname}>
        <SearchParamsContext.Provider value={new URLSearchParams() as never}>
          {cena.render()}
        </SearchParamsContext.Provider>
      </PathnameContext.Provider>
    </AppRouterContext.Provider>
  )
}
const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(<Fixture />)
