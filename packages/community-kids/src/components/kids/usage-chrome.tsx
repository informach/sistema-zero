import type { UsageStatus } from '@sistemazero/core/usage-time'
import { mainTrack, nextItem } from '@/lib/band-tracks'
import { bandVisual } from '@/lib/band-visual'
import { bandTracksReadonly, getUsageTodayReadonly } from '@/server/members'
import { getKidsPlatformContext } from '@/server/platform-context'
import type { getSession } from '@/server/session'
import type { OndeContinua } from './explorador/tempo'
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

/** A etapa de agora da trilha, para a tela do fim do dia (Explorador). Sem resposta, sem o cartão. */
async function ondeContinua(): Promise<OndeContinua | null> {
  const trilhas = await bandTracksReadonly().catch(() => null)
  const trilha = trilhas ? mainTrack(trilhas) : null
  const etapa = trilha ? nextItem(trilha) : null
  if (!etapa) return null
  const { lessons } = etapa
  return {
    titulo: etapa.title,
    detalhe:
      lessons && lessons.total > 0
        ? `Aula ${Math.min(lessons.done + 1, lessons.total)} de ${lessons.total}`
        : null,
    capa: etapa.coverImageUrl,
  }
}

/**
 * O tempo de uso da criança (Famílias e Escolas, lote 4), no servidor: só na sessão da criança,
 * nunca na sessão de suporte. A leitura de hoje vem antes, para a tela já abrir fechada quando o
 * limite dos pais chegou; sem resposta, o relógio começa neutro e o primeiro batimento acerta.
 * Usado pelo layout da área da criança e pela página dos jogos do Mural (`/jogar`).
 */
export async function UsageChrome({ session }: { session: Session }) {
  if (!session.activeProfile || session.kids?.kind !== 'student' || session.act) return null
  const [res, platform] = await Promise.all([
    getUsageTodayReadonly().catch(() => null),
    getKidsPlatformContext(),
  ])
  const initial = res?.status === 200 && res.body ? res.body : NEUTRAL
  // As trilhas só são lidas para quem tem limite de tempo: é a única tela que as usa aqui.
  const explorador =
    bandVisual(platform.presentationBand) === 'explorador'
      ? { continua: initial.limitMinutes === null ? null : await ondeContinua() }
      : null
  return (
    <UsageGuard key={session.id} profileId={session.id} initial={initial} explorador={explorador} />
  )
}
