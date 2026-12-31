import { pilotoMural } from '@sistemazero/core/mural/triagem'
import { PintaAccountSession } from '@sistemazero/member-shell/components/creator/pinta-account-session'
import { VozDaAplicacao } from '@sistemazero/member-shell/components/voz-da-aplicacao'
import { AcessoSchema } from '@sistemazero/member-shell/lib/arquipelago-contracts'
import { getEnv } from '@sistemazero/member-shell/lib/env'
import { learnerIdentity } from '@sistemazero/member-shell/lib/learner-identity'
import { parentSessionOf } from '@sistemazero/member-shell/lib/parent-session'
import { redirect } from 'next/navigation'
import { Suspense } from 'react'
import { CommunityFrame } from '@/components/community/community-frame'
import { AdultGamificationProvider } from '@/components/community/gamification-provider'
import { PreferenciasDeUsoNoHtml } from '@/components/familia/account/como-prefiro-usar'
import { BandNamesProvider } from '@/components/familia/band-names-provider'
import { PilotoDaFamilia } from '@/components/familia/crianca/piloto-da-familia'
import { FaixaDaEquipe } from '@/components/familia/estados/faixa-da-equipe'
import { ContaComKids } from '@/components/familia/home/conta-com-kids'
import { FamilyLockListener } from '@/components/familia/parents/family-lock-listener'
import { actorLabel } from '@/lib/act'
import { readFrameChildren } from '@/server/family-children'
import { getAvatarReadonly } from '@/server/members'
import { isOwnAdultAccountSession } from '@/server/own-account'
import { readPublicIdentityReadonly } from '@/server/public-identity'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell-context'

export const dynamic = 'force-dynamic'

type Sessao = NonNullable<Awaited<ReturnType<typeof getSession>>>

function lerMoldura(session: Sessao) {
  // A imagem da pessoa é a FOTO DO AVATAR 3D, como no Kids (direção de arte de 18/10/2026): a
  // foto enviada saiu. Best-effort e SOMENTE-LEITURA (layout é Server Component: refresh/escrita
  // de cookie aqui LANÇA). Sem avatar, gateway fora ou access expirado → as iniciais.
  return Promise.all([
    getAvatarReadonly().catch(() => null),
    shell.members.getGamificationReadonly({ withRanking: true }).catch(() => null),
    shell.gateway
      .gatewayFetchReadonly<unknown>('/arquipelago/acesso', { signal: AbortSignal.timeout(1500) })
      .catch(() => null),
    // As faixas como a autoria editou (nome, cor, ferramentas): as telas dos filhos e do Aprender.
    shell.members.ageBandsReadonly().catch(() => null),
    // Com ou sem perfil de criança: o menu mostra Minha família só para quem tem filho, e o bloco
    // "Crianças" com cada uma na cor da faixa (Mesa da família).
    readFrameChildren(session).catch(() => ({ temCrianca: true, criancas: [] })),
  ])
}

/** A sessão e o apelido decidem os redirecionamentos antes de transmitir a página. */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession()
  if (!session || !learnerIdentity(session, 'adult')) redirect('/login')
  // Carregar a moldura em paralelo. O navegador já pode buscar o CSS e as fontes
  // enquanto chegam a foto, o placar e as faixas das crianças.
  const leitura = lerMoldura(session)
  const identity = isOwnAdultAccountSession(session) ? await readPublicIdentityReadonly() : null
  if (identity && identity.nickname === null) redirect('/boas-vindas')
  return (
    <Suspense
      fallback={
        <span className="sr-only" role="status">
          Carregando…
        </span>
      }
    >
      <Moldura session={session} nickname={identity?.nickname ?? null} leitura={leitura}>
        {children}
      </Moldura>
    </Suspense>
  )
}

async function Moldura({
  children,
  session,
  nickname,
  leitura,
}: {
  children: React.ReactNode
  session: Sessao
  nickname: string | null
  leitura: ReturnType<typeof lerMoldura>
}) {
  const ownAccount = isOwnAdultAccountSession(session)
  const parent = parentSessionOf(session)
  const [avatar, gamification, acessoJogo, bandCatalog, frame] = await leitura
  const acesso = AcessoSchema.safeParse(acessoJogo?.status === 200 ? acessoJogo.body : null)
  const avatarUrl = avatar?.status === 200 ? (avatar.body?.photoUrl ?? null) : null
  const user = { ...session, avatarUrl }

  return (
    // `sz-app`: gancho do fundo da página (a aula troca para o fundo alternativo pelo CSS).
    <AdultGamificationProvider
      key={session.id}
      initial={gamification?.status === 200 ? (gamification.body ?? null) : null}
    >
      {/* As cores das faixas valem também na moldura: o bloco "Crianças" do menu as usa. */}
      <BandNamesProvider catalog={bandCatalog}>
        <CommunityFrame
          user={user}
          arquipelagoLiberado={acesso.success && acesso.data.liberado}
          temCrianca={frame.temCrianca}
          criancas={frame.criancas}
          nickname={nickname}
          banner={
            session.act ? (
              <FaixaDaEquipe
                primeiroNome={session.firstName || null}
                studentName={`${session.firstName} ${session.lastName}`.trim() || session.email}
                actorName={actorLabel(session.act)}
                mode={session.act.mode}
              />
            ) : null
          }
        >
          {/* Toda página autenticada, inclusive o Início, usa a mesma sessão documental.
            A guarda e as permissões de cada filho continuam sendo conferidas pelo Auth. */}
          {parent ? <meta name="sz-session" content={parent.sessionId} /> : null}
          {/* Outra aba entregou este aparelho à criança: esta sai da área adulta na hora. */}
          <FamilyLockListener />
          {/* "Como prefiro usar" (Realizador): a letra maior e o menos movimento da conta. */}
          {ownAccount ? <PreferenciasDeUsoNoHtml viewerId={session.id} /> : null}
          <PintaAccountSession audience="adult" session={session}>
            <VozDaAplicacao
              fallbackNavegador={process.env.RAILWAY_ENVIRONMENT_NAME === 'staging'}
              ativa={ownAccount && Boolean(getEnv().ELEVENLABS_API_KEY)}
            >
              <PilotoDaFamilia value={ownAccount && pilotoMural(process.env)}>
                <ContaComKids viewer={ownAccount && frame.temCrianca ? session.id : null}>
                  {children}
                </ContaComKids>
              </PilotoDaFamilia>
            </VozDaAplicacao>
          </PintaAccountSession>
        </CommunityFrame>
      </BandNamesProvider>
    </AdultGamificationProvider>
  )
}
