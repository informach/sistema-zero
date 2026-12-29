import { SCHOOL_LESSON_API_BASE } from '@sistemazero/member-shell/lib/session-fetch'
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import type { ReactNode } from 'react'
import { SchoolSessionProvider } from '@/components/escola/school-session'
import { SchoolTabletFrame } from '@/components/escola/school-tablet-frame'
import { SchoolTabletWatch } from '@/components/escola/school-tablet-watch'
import {
  readSchoolActivities,
  readSchoolClassRanking,
  readSchoolDevice,
  readSchoolNickname,
  readSchoolSession,
} from '@/server/school-tablet'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Tablet da escola · Sistema Zero Kids' }

/**
 * Lote K (K2): o Kids no tablet da escola. Sem a sessão do crachá (ou com ela vencida, 10 minutos
 * parado), volta para o crachá. O menu é o reduzido do tablet, e o relógio renova a sessão com
 * atividade e sai sozinho parado.
 */
export default async function SchoolTabletLayout({ children }: { children: ReactNode }) {
  const session = await readSchoolSession()
  if (!session) redirect('/escola/entrar')
  const [device, activities, nickname, ranking] = await Promise.all([
    readSchoolDevice(),
    readSchoolActivities(),
    readSchoolNickname(session.sessionId),
    // Trilhas por faixa (U3): o Ranking da turma aparece no menu só ligado e com o aluno nele.
    readSchoolClassRanking(),
  ])
  const name = nickname ?? 'você'
  return (
    <SchoolSessionProvider
      session={{ sessionId: session.sessionId, nickname: name, idleExpiresAt: session.expiresAt }}
    >
      {/* C2: a prova da página e o BFF do player comum (a aula fala com a sessão do crachá). */}
      <meta name="sz-session" content={session.sessionId} />
      <meta name="sz-lesson-api" content={SCHOOL_LESSON_API_BASE} />
      <SchoolTabletFrame
        nickname={name}
        className={activities?.[0]?.className ?? null}
        institutionName={device && device !== 'unavailable' ? device.institutionName : null}
        rankingShown={ranking?.enabled === true}
        counts={{
          activities: activities?.length ?? 0,
          unread: (activities ?? []).reduce((sum, activity) => sum + activity.unreadMessages, 0),
        }}
      >
        {children}
      </SchoolTabletFrame>
      <SchoolTabletWatch />
    </SchoolSessionProvider>
  )
}
