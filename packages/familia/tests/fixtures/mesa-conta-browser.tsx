import type { CommerceCatalogOffer } from '@sistemazero/core/commerce'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import {
  PathnameContext,
  SearchParamsContext,
} from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { createRoot } from 'react-dom/client'
import { CommunityFrame } from '../../src/components/community/community-frame'
import { PreferenciasDeUsoNoHtml } from '../../src/components/familia/account/como-prefiro-usar'
import { ComprasView } from '../../src/components/familia/account/compras/compras-view'
import { ContaView } from '../../src/components/familia/account/conta-view'
import { AssinarMoldura } from '../../src/components/familia/account/subscribe/assinar-moldura'
import { FamilySubscribeSetup } from '../../src/components/familia/account/subscribe/family-setup'
import { SubscribeClient } from '../../src/components/familia/account/subscribe/subscribe-client'
import { PackageLockView } from '../../src/components/familia/package/package-lock-view'
import type { ContaDados } from '../../src/lib/conta'
import { EMPTY_PAYER, type PayerForm } from '../../src/lib/family-subscribe'
import { FALHOU, lido } from '../../src/lib/home-data'

/**
 * Conta, Compras e assinatura, Assinar e Pacote da Mesa da família (lote 6) com os componentes
 * reais e a moldura, como as páginas montam. A Conta recebe o que o `server/conta.ts` entrega (já
 * lido); Compras, Assinar e Pacote leem no navegador pela API falsa da prova
 * (`tests/mesa-conta-browser.mjs`, que escolhe o cenário de Compras). `?variacao=`: na Conta,
 * `falha` (as respostas das boas-vindas e as preferências públicas não vieram) e `sem-resposta`;
 * no Pacote, `geral` (o cadeado sem curso). Os nomes e números são só exemplo, os das pranchas.
 */
const MARIANA = '66666666-aaaa-4666-8666-666666666666'
const THEO = '44444444-aaaa-4444-8444-444444444444'
const SOFIA = '55555555-aaaa-4555-8555-555555555555'
const router = { back() {}, forward() {}, refresh() {}, push() {}, replace() {}, prefetch() {} }
const pathname = window.location.pathname
const variacao = new URLSearchParams(window.location.search).get('variacao')
const avulso = variacao === 'avulso'
const depois = variacao === 'depois'
const semCriancas = avulso || depois || variacao === 'sem-resposta'
const suporte = variacao === 'suporte'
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
const pagador: PayerForm = { ...EMPTY_PAYER, name: 'Mariana Lima', phone: '11987654321' }

function conta(): ContaDados {
  return {
    user: user as never,
    avatarUrl: null,
    apelido: 'Lua Criadora',
    boasVindas: suporte
      ? null
      : avulso
        ? lido({ welcomeAudience: 'just_me', welcomePurposes: ['aprender'] })
        : depois
          ? lido({
              welcomeAudience: 'child_later',
              welcomePurposes: ['aprender', 'criar', 'acompanhar'],
            })
          : variacao === 'falha'
            ? FALHOU
            : variacao === 'sem-resposta'
              ? lido({ welcomeAudience: null })
              : lido({
                  welcomeAudience: 'me_and_child_now',
                  welcomePurposes: ['acompanhar', 'criar'],
                }),
    viewerId: MARIANA,
    readOnly: suporte,
    cadastroIndisponivel: variacao === 'cadastro',
    impersonating: suporte,
    contaPropria: !suporte,
    paleta: 'blue',
    preferencias:
      variacao === 'falha' || suporte
        ? null
        : { displayName: 'Lua Criadora', publicEnabled: true, voiceEnabled: false },
    ai: avulso
      ? null
      : {
          credits: {
            unlimited: false,
            dayLimit: 10,
            dayRemaining: 6,
            monthLimit: 100,
            monthRemaining: 60,
            monthRenewsOn: '2027-01-01',
          },
          voiceConfigured: true,
          pensaUnlocked: true,
        },
    indicacoes: semCriancas
      ? { enrolled: false }
      : variacao === 'falha' || suporte
        ? null
        : {
            enrolled: true,
            ambassador: {
              code: 'lua-1',
              status: 'active',
              pageUrl: 'https://funil.exemplo/embaixador/tok',
              shareUrl: 'https://funil.exemplo/bolsa/lua-1',
              shareUrls: {
                kids: 'https://funil.exemplo/bolsa/lua-1',
                adult: 'https://funil.exemplo/bolsa/lua-1-adulto',
              },
              pixKeySet: true,
            },
            stats: { redemptionsCompleted: 2, invitesSent: 0 },
            bonus: { amountCents: 3000, eligibleCount: 0, paidCount: 0 },
          },
    passwordSet: !avulso,
  } as ContaDados
}

const oferta: CommerceCatalogOffer = {
  id: '40000000-0000-4000-8000-000000000009',
  slug: 'vilao-em-aliado',
  name: 'Transformando o vilão em aliado',
  status: 'active',
  isAvailable: true,
  priceCents: 6700,
  pricingMode: 'one_time',
  billingIntervalMonths: null,
  installmentsMax: null,
  accessMode: 'fixed',
  accessDurationValue: 6,
  accessDurationUnit: 'months',
  product: {
    id: '50000000-0000-4000-8000-000000000009',
    audience: 'adult',
    sku: 'VILAO-ALIADO',
    name: 'Vilão em aliado',
    status: 'active',
  },
  content: null,
  includes: [],
}

function Pacote() {
  if (variacao === 'geral')
    return (
      <PackageLockView
        title="Isto faz parte do pacote da família"
        courseTitle={null}
        courseSalesUrl={null}
        credit={null}
        back={{ href: '/aprender', label: 'Voltar a Aprender' }}
        muralShortcut={false}
        assinarHref="/conta/assinar?de=%2Fpacote"
      />
    )
  return (
    <PackageLockView
      title="Este curso faz parte do pacote da família"
      courseTitle="Transformando o vilão em aliado"
      course={{ lessonsCount: 12, presenterName: 'Júlio Sousa', coverImageUrl: null }}
      courseSalesUrl={null}
      credit="O valor do seu curso avulso pode virar desconto na primeira cobrança do pacote."
      back={{ href: '/aprender', label: 'Voltar ao curso' }}
      muralShortcut={false}
      courseOffer={{
        offer: oferta,
        courseSlug: 'vilao-em-aliado',
        coverImageUrl: null,
        creditoNoPacote: true,
      }}
      assinarHref="/conta/assinar?de=%2Fpacote%3Fcurso%3Dvilao-em-aliado"
      outroAdulto="Rafael"
    />
  )
}

function Tela() {
  if (pathname === '/conta/compras')
    return (
      <ComprasView
        contaPropria={MARIANA}
        lotacao={depois ? Promise.resolve(false) : undefined}
        criancas={
          semCriancas
            ? { usadas: 0, limite: avulso ? 0 : 2, nomes: [] }
            : { usadas: 2, limite: 2, nomes: ['Theo', 'Sofia'] }
        }
        filhos={
          semCriancas
            ? []
            : [
                { profileId: THEO, nome: 'Theo' },
                { profileId: SOFIA, nome: 'Sofia' },
              ]
        }
        initialPayer={pagador}
        pedidoDaExtra={null}
      />
    )
  if (pathname === '/pacote') return <Pacote />
  return (
    <>
      {!suporte && <PreferenciasDeUsoNoHtml viewerId={MARIANA} />}
      <ContaView dados={conta()} openRouter={!suporte} />
    </>
  )
}

function Fixture() {
  if (pathname === '/conta/assinar')
    // Fora da moldura, como o grupo `(checkout)`: só o `sz-app`, sem o menu.
    return (
      <div className="sz-app flex min-h-screen flex-col bg-background">
        <AssinarMoldura volta="/conta/compras">
          <FamilySubscribeSetup viewerId={MARIANA}>
            <SubscribeClient
              viewerId={MARIANA}
              initialPlan="anual"
              initialOrderId={null}
              initialPayer={pagador}
            />
          </FamilySubscribeSetup>
        </AssinarMoldura>
      </div>
    )
  return (
    <AppRouterContext.Provider value={router as never}>
      <PathnameContext.Provider value={pathname}>
        <SearchParamsContext.Provider value={new URLSearchParams() as never}>
          <CommunityFrame
            user={user as never}
            banner={null}
            temCrianca={!semCriancas}
            criancas={
              semCriancas
                ? []
                : [
                    { id: THEO, name: 'Theo', band: 'explorador' },
                    { id: SOFIA, name: 'Sofia', band: 'construtor' },
                  ]
            }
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
