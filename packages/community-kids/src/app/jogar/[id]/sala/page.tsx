import { SalaDoJogoPublicado } from '@sistemazero/member-shell/components/multiplayer/sala-do-jogo-publicado'
import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { Suspense } from 'react'
import { SessionBoundary } from '@/components/kids/session-boundary'
import { UsageChrome } from '@/components/kids/usage-chrome'
import { multiplayerOpenForFamilies } from '@/server/multiplayer-kids'
import { childMayOpenPublicationRoom } from '@/server/multiplayer-publication'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Jogar junto · Sistema Zero',
  robots: { index: false, follow: false },
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * MP-45: a sala do jogo publicado no Mural, aberta pela criança autora a partir da página do jogo
 * (`/jogar/<id>`, botão "Jogar junto"). A tela é a da aba "Jogar junto" do Estúdio; o convite leva à
 * página do convite deste app (`/sala#<código>`). O tempo de uso do dia continua contando aqui.
 * Sem o Multiplayer aberto para as famílias, a página não existe; quem não é a criança autora (ou
 * não tem a chave dos responsáveis) volta para o jogo.
 */
export default async function SalaDoJogoPage({ params }: { params: Promise<{ id: string }> }) {
  if (!multiplayerOpenForFamilies()) notFound()
  const { id } = await params
  if (!UUID.test(id)) notFound()
  const playId = id.toLowerCase()
  const session = await getSession().catch(() => null)
  if (!session) redirect('/login')
  if (session.kids?.kind !== 'student' || session.act) notFound()
  if (!(await childMayOpenPublicationRoom(session, playId))) redirect(`/jogar/${playId}`)
  return (
    <>
      <meta name="sz-session" content={session.kids.sessionId} />
      <SessionBoundary kind="student" />
      <SalaDoJogoPublicado playId={playId} />
      <Suspense fallback={null}>
        <UsageChrome session={session} />
      </Suspense>
    </>
  )
}
