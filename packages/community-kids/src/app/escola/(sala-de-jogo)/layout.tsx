import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import type { ReactNode } from 'react'
import { SchoolSessionProvider } from '@/components/escola/school-session'
import { SchoolTabletWatch } from '@/components/escola/school-tablet-watch'
import { readSchoolNickname, readSchoolSession } from '@/server/school-tablet'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'Sala de jogo · Tablet da escola',
  robots: { index: false, follow: false },
}

/**
 * Multiplayer na escola (23/12/2026): a sala de jogo da turma no tablet, em tela cheia (sem o menu
 * do tablet, como o Estúdio). A sessão do crachá e o relógio do tablet continuam: jogar conta como
 * atividade, e o fim do tempo do tablet avisa 2 minutos antes e tira o aluno da sala.
 */
export default async function SchoolGameRoomLayout({ children }: { children: ReactNode }) {
  const session = await readSchoolSession()
  if (!session) redirect('/escola/entrar')
  const nickname = await readSchoolNickname(session.sessionId)
  return (
    <SchoolSessionProvider
      session={{
        sessionId: session.sessionId,
        nickname: nickname ?? 'você',
        idleExpiresAt: session.expiresAt,
      }}
    >
      <meta name="sz-session" content={session.sessionId} />
      {children}
      <SchoolTabletWatch />
    </SchoolSessionProvider>
  )
}
