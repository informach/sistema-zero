import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { SchoolExit } from '@/components/escola/school-exit'
import { SchoolSessionProvider } from '@/components/escola/school-session'
import { readSchoolDevice, readSchoolNickname, readSchoolSession } from '@/server/school-tablet'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Sair do tablet · Sistema Zero Kids' }

/** Lote K (K6): sair do tablet da escola, com o salvamento conferido antes de encerrar. */
export default async function SchoolExitPage() {
  const session = await readSchoolSession()
  if (!session) redirect('/escola/entrar')
  const [device, nickname] = await Promise.all([
    readSchoolDevice(),
    readSchoolNickname(session.sessionId),
  ])
  const known = device && device !== 'unavailable' ? device : null
  return (
    <SchoolSessionProvider
      session={{
        sessionId: session.sessionId,
        nickname: nickname ?? 'você',
        idleExpiresAt: session.expiresAt,
      }}
    >
      <SchoolExit
        nickname={nickname ?? 'você'}
        institutionName={known?.institutionName ?? null}
        deviceLabel={known?.label ?? null}
      />
    </SchoolSessionProvider>
  )
}
