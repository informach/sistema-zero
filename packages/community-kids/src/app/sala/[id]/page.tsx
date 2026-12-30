import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { Suspense } from 'react'
import { SalaDeJogo } from '@/components/kids/multiplayer/sala-de-jogo'
import { PlatformFrame } from '@/components/kids/platform-frame'
import { SessionBoundary } from '@/components/kids/session-boundary'
import { UsageChrome } from '@/components/kids/usage-chrome'
import { multiplayerOpenForFamilies } from '@/server/multiplayer-kids'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Sala de jogo · Sistema Zero',
  robots: { index: false, follow: false },
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * MP-45: a sala de jogo da criança que entrou pelo convite (`/sala/<id>?g=<geração>`), em tela
 * cheia como o Estúdio. O jogo vem da sala. O tempo de uso do dia continua contando aqui e, quando
 * acaba, só a criança sai da sala.
 */
export default async function SalaDeJogoPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ g?: string }>
}) {
  if (!multiplayerOpenForFamilies()) notFound()
  const [{ id }, { g }] = await Promise.all([params, searchParams])
  const generation = Number(g)
  if (!UUID.test(id) || !Number.isSafeInteger(generation) || generation < 1) notFound()
  const session = await getSession().catch(() => null)
  if (!session) redirect('/login')
  if (session.kids?.kind !== 'student' || session.act) notFound()
  return (
    <>
      <meta name="sz-session" content={session.kids.sessionId} />
      <SessionBoundary />
      <PlatformFrame salaDeJogo>
        <SalaDeJogo roomId={id.toLowerCase()} generation={generation} />
      </PlatformFrame>
      <Suspense fallback={null}>
        <UsageChrome session={session} />
      </Suspense>
    </>
  )
}
