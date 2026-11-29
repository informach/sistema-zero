import type { UsageStatus } from '@sistemazero/core/usage-time'
import { getUsageTodayReadonly } from '@/server/members'
import type { getSession } from '@/server/session'
import { UsageGuard } from './usage-guard'

type Session = NonNullable<Awaited<ReturnType<typeof getSession>>>

const NEUTRAL: UsageStatus = {
  todaySeconds: 0,
  limitMinutes: null,
  remainingSeconds: null,
  warn: false,
  blocked: false,
  counted: false,
}

/**
 * O tempo de uso da criança (Famílias e Escolas, lote 4), no servidor: só na sessão da criança,
 * nunca na sessão de suporte. A leitura de hoje vem antes, para a tela já abrir fechada quando o
 * limite dos pais chegou; sem resposta, o relógio começa neutro e o primeiro batimento acerta.
 * Usado pelo layout da área da criança e pela página dos jogos do Mural (`/jogar`).
 */
export async function UsageChrome({ session }: { session: Session }) {
  if (!session.activeProfile || session.kids?.kind !== 'student' || session.act) return null
  const res = await getUsageTodayReadonly().catch(() => null)
  const initial = res?.status === 200 && res.body ? res.body : NEUTRAL
  return <UsageGuard key={session.id} profileId={session.id} initial={initial} />
}
