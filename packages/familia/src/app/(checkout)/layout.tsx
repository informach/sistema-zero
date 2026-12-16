import { ImpersonationBanner } from '@sistemazero/member-shell/components/impersonation-banner'
import { learnerIdentity } from '@sistemazero/member-shell/lib/learner-identity'
import { parentSessionOf } from '@sistemazero/member-shell/lib/parent-session'
import { redirect } from 'next/navigation'
import { PreferenciasDeUsoNoHtml } from '@/components/familia/account/como-prefiro-usar'
import { FamilyLockListener } from '@/components/familia/parents/family-lock-listener'
import { actorLabel } from '@/lib/act'
import { isOwnAdultAccountSession } from '@/server/own-account'
import { readPublicIdentityReadonly } from '@/server/public-identity'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

/**
 * O checkout fora da moldura (Mesa da família, lote 6, prancha `Assinar`: "sem o menu"). O MESMO
 * guarda do layout de `(app)`: sessão de adulto obrigatória, as boas-vindas antes de qualquer
 * coisa para quem ainda não tem apelido, a sessão documental (`sz-session`), o aviso da sessão de
 * suporte, a saída quando outra aba entrega o aparelho à criança e as escolhas de "Como prefiro
 * usar". Sem `CommunityFrame`: o cabeçalho é o da página.
 */
export default async function CheckoutLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession()
  if (!session || !learnerIdentity(session, 'adult')) redirect('/login')
  const ownAccount = isOwnAdultAccountSession(session)
  const identity = ownAccount ? await readPublicIdentityReadonly() : null
  if (identity && identity.nickname === null) redirect('/boas-vindas')
  const parent = parentSessionOf(session)
  return (
    <div className="sz-app flex min-h-screen flex-col bg-background">
      {session.act ? (
        <ImpersonationBanner
          studentName={`${session.firstName} ${session.lastName}`.trim() || session.email}
          actorName={actorLabel(session.act)}
          mode={session.act.mode}
          readonlyNote="Nada muda na conta sem a pessoa."
        />
      ) : null}
      {parent ? <meta name="sz-session" content={parent.sessionId} /> : null}
      <FamilyLockListener />
      {ownAccount ? <PreferenciasDeUsoNoHtml viewerId={session.id} /> : null}
      {children}
    </div>
  )
}
