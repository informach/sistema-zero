import { DEFAULT_PARENT_CONTROLS } from '@sistemazero/core/parent-controls'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import {
  PathnameContext,
  SearchParamsContext,
} from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { createRoot } from 'react-dom/client'
import { ChildLimits } from '../../src/app/(app)/minha-familia/_components/child-limits'
import ErrorPage from '../../src/app/error'
import NotFound from '../../src/app/not-found'
import { CommunityFrame } from '../../src/components/community/community-frame'
import { ToolNotice } from '../../src/components/community/tool-notice'
import { Carregando, SucessoCalmo, Vazio } from '../../src/components/familia/estados'
import { FaixaDaEquipe } from '../../src/components/familia/estados/faixa-da-equipe'
import { fraseDoAcessoPreparado } from '../../src/lib/estados'
import { FALHOU, lido } from '../../src/lib/home-data'

/**
 * Os estados da Mesa da família (lote 7, prancha `Estados`) com os componentes reais e a moldura,
 * para `tests/mesa-estados-browser.mjs`. Um endereço por padrão: `/carregando` (as três formas),
 * `/vazio`, `/limites` (o `ChildLimits` de verdade com o tempo de hoje que não veio ao lado do
 * "Sem limite" lido, e o "Salvo, com Desfazer" ao trocar o limite), `/fechado` (o `ToolNotice` do
 * Pinta pelo plano), `/sucesso`, `/faixa?modo=readonly|write` (a faixa da equipe na moldura),
 * `/404` e `/erro` (fora da moldura, como o Next monta). Os nomes são só exemplo, os da prancha.
 */
const MARIANA = '66666666-aaaa-4666-8666-666666666666'
const THEO = '44444444-aaaa-4444-8444-444444444444'
const SOFIA = '55555555-aaaa-4555-8555-555555555555'
const router = { back() {}, forward() {}, refresh() {}, push() {}, replace() {}, prefetch() {} }
const pathname = window.location.pathname
const busca = new URLSearchParams(window.location.search)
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
/** Quantas vezes o "Tentar de novo" da página de erro chamou o `retry`. */
declare global {
  interface Window {
    __tentativas?: number
  }
}

function Pagina({
  titulo,
  className = '',
  children,
}: {
  titulo: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <div className={`sz-page flex flex-col gap-5 py-6 ${className}`}>
      <h1 className="sz-h1">{titulo}</h1>
      {children}
    </div>
  )
}

function Tela() {
  if (pathname === '/carregando')
    return (
      <Pagina titulo="Carregando">
        <div className="grid gap-5 lg:grid-cols-2">
          <Carregando forma="cartao" rotulo="Carregando a semana de Theo…" />
          <section className="sz-card p-5">
            <Carregando forma="linhas" linhas={3} rotulo="Abrindo os recados…" />
          </section>
        </div>
        <section className="sz-card p-5">
          <Carregando forma="tabela" linhas={4} rotulo="Abrindo as compras…" />
        </section>
      </Pagina>
    )
  if (pathname === '/vazio')
    return (
      <Pagina titulo="Recados">
        <Vazio
          cartao
          nivel={2}
          titulo="Ainda não há recados."
          texto="Quando a equipe responder uma dúvida, ou uma criança pedir ajuda, aparece aqui."
          acao={{ rotulo: 'Mandar uma dúvida para a equipe', href: '/ajuda#falar' }}
        />
      </Pagina>
    )
  if (pathname === '/limites')
    return (
      // `sz-crianca`: como a página da criança, que dá a `--parte` (o botão do limite aceso).
      <Pagina titulo="Limites de Theo" className="sz-crianca">
        <ChildLimits
          profileId={THEO}
          name="Theo"
          inicial={{
            controles: lido({
              controls: { ...DEFAULT_PARENT_CONTROLS, dailyLimitMinutes: null },
              rankingDefault: true,
              zappyInTools: true,
              school: null,
            }),
            uso: FALHOU,
          }}
        />
      </Pagina>
    )
  if (pathname === '/fechado') return <ToolNotice tool="pinta" lock={{ reason: 'plan' } as never} />
  if (pathname === '/sucesso')
    return (
      <Pagina titulo="Aparelhos de Theo">
        <SucessoCalmo
          nivel={2}
          titulo="Acesso preparado"
          texto={fraseDoAcessoPreparado({
            aparelho: 'Tablet da sala',
            nome: 'Theo',
            ate: '2027-03-15T15:00:00.000Z',
          })}
          acoes={
            <a href="/minha-familia/crianca/theo?aba=limites" className="sz-btn min-h-11 px-4">
              Ver os aparelhos
            </a>
          }
        />
      </Pagina>
    )
  return (
    <Pagina titulo="Início">
      <p className="text-muted-foreground">
        A área de Mariana, vista pela equipe. O conteúdo da página segue embaixo da faixa.
      </p>
    </Pagina>
  )
}

function Fixture() {
  if (pathname === '/404') return <NotFound />
  if (pathname === '/erro')
    return (
      <ErrorPage
        error={new Error('falha de exemplo da prova')}
        retry={() => {
          window.__tentativas = (window.__tentativas ?? 0) + 1
        }}
      />
    )
  const modo = busca.get('modo')
  return (
    <AppRouterContext.Provider value={router as never}>
      <PathnameContext.Provider value={pathname}>
        <SearchParamsContext.Provider value={new URLSearchParams() as never}>
          <CommunityFrame
            user={user as never}
            banner={
              modo === 'readonly' || modo === 'write' ? (
                <FaixaDaEquipe
                  primeiroNome="Mariana"
                  studentName="Mariana Lima"
                  actorName="Júlio Sousa"
                  mode={modo}
                />
              ) : null
            }
            temCrianca
            criancas={[
              { id: THEO, name: 'Theo', band: 'explorador' },
              { id: SOFIA, name: 'Sofia', band: 'construtor' },
            ]}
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
