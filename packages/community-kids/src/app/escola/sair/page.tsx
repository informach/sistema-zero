import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { SchoolExit } from '@/components/escola/school-exit'
import { SchoolSessionProvider } from '@/components/escola/school-session'
import { SchoolTabletWatch } from '@/components/escola/school-tablet-watch'
import { readSchoolDevice, readSchoolNickname, readSchoolSession } from '@/server/school-tablet'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Sair do tablet · Sistema Zero Kids' }

/**
 * Lote K (K6): sair do tablet da escola, com o salvamento conferido antes de encerrar.
 *
 * Revisão do K: esta página fica fora da moldura do tablet, então tem o relógio próprio, só de
 * saída (`renew={false}`). O "Ainda não está tudo salvo" esquecido aberto não fica com o apelido e
 * a lista para o próximo colega: com 10 minutos parado, encerra a sessão (se ainda vale), apaga os
 * cookies do crachá, esquece a lista e carrega o crachá de novo.
 */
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
      <SchoolTabletWatch renew={false} />
    </SchoolSessionProvider>
  )
}
