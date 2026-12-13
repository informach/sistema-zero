import { PintaAccountSession } from '@sistemazero/member-shell/components/creator/pinta-account-session'
import { ImpersonationBanner } from '@sistemazero/member-shell/components/impersonation-banner'
import { LearningDocumentProvider } from '@sistemazero/member-shell/components/learning-document-provider'
import { AcessoSchema } from '@sistemazero/member-shell/lib/arquipelago-contracts'
import { learnerIdentity } from '@sistemazero/member-shell/lib/learner-identity'
import { parentSessionOf } from '@sistemazero/member-shell/lib/parent-session'
import { redirect } from 'next/navigation'
import { CommunityFrame } from '@/components/community/community-frame'
import { AdultGamificationProvider } from '@/components/community/gamification-provider'
import { PreferenciasDeUsoNoHtml } from '@/components/familia/account/como-prefiro-usar'
import { BandNamesProvider } from '@/components/familia/band-names-provider'
import { FamilyLockListener } from '@/components/familia/parents/family-lock-listener'
import { actorLabel } from '@/lib/act'
import { familyHasChildren } from '@/server/family-children'
import { getAvatarReadonly } from '@/server/members'
import { isOwnAdultAccountSession } from '@/server/own-account'
import { readPublicIdentityReadonly } from '@/server/public-identity'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell-context'

export const dynamic = 'force-dynamic'

/** Shell autenticado do aluno: sessão obrigatória (qualquer conta ativa). */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession()
  if (!session || !learnerIdentity(session, 'adult')) redirect('/login')

  // A imagem da pessoa é a FOTO DO AVATAR 3D, como no Kids (direção de arte de 18/10/2026): a
  // foto enviada saiu. Best-effort e SOMENTE-LEITURA (layout é Server Component: refresh/escrita
  // de cookie aqui LANÇA). Sem avatar, gateway fora ou access expirado → as iniciais.
  const ownAccount = isOwnAdultAccountSession(session)
  const parent = parentSessionOf(session)
  const documentScope = parent
    ? { accountId: parent.userId, sessionId: parent.sessionId, profileId: null }
    : null
  const [avatar, gamification, acessoJogo, identity, bandCatalog, temCrianca] = await Promise.all([
    getAvatarReadonly().catch(() => null),
    shell.members.getGamificationReadonly({ withRanking: true }).catch(() => null),
    shell.gateway
      .gatewayFetchReadonly<unknown>('/arquipelago/acesso', { signal: AbortSignal.timeout(1500) })
      .catch(() => null),
    // As boas-vindas (proposta Família, 1.8): o adulto escolhe o apelido antes de usar o app.
    // Só na conta própria; com o Auth fora (`null`), segue sem mandar para lá.
    ownAccount ? readPublicIdentityReadonly() : null,
    // As faixas como a autoria editou (nome, cor, ferramentas): as telas dos filhos e do Aprender.
    shell.members.ageBandsReadonly().catch(() => null),
    // Com ou sem perfil de criança: o menu mostra Minha família só para quem tem filho.
    familyHasChildren(session).catch(() => true),
  ])
  if (identity && identity.nickname === null) redirect('/boas-vindas')
  const acesso = AcessoSchema.safeParse(acessoJogo?.status === 200 ? acessoJogo.body : null)
  const avatarUrl = avatar?.status === 200 ? (avatar.body?.photoUrl ?? null) : null
  const user = { ...session, avatarUrl }

  const content = (
    // `sz-app`: gancho do fundo da página (a aula troca para o fundo alternativo pelo CSS).
    <AdultGamificationProvider
      key={session.id}
      initial={gamification?.status === 200 ? (gamification.body ?? null) : null}
    >
      <CommunityFrame
        user={user}
        arquipelagoLiberado={acesso.success && acesso.data.liberado}
        temCrianca={temCrianca}
        banner={
          session.act ? (
            <ImpersonationBanner
              studentName={`${session.firstName} ${session.lastName}`.trim() || session.email}
              actorName={actorLabel(session.act)}
              mode={session.act.mode}
              readonlyNote="Nada muda na conta sem a pessoa."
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
          <BandNamesProvider catalog={bandCatalog}>{children}</BandNamesProvider>
        </PintaAccountSession>
      </CommunityFrame>
    </AdultGamificationProvider>
  )
  return documentScope ? (
    <LearningDocumentProvider scope={documentScope}>{content}</LearningDocumentProvider>
  ) : (
    content
  )
}
