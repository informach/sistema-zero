import { loadLiveRoomInitial } from '@sistemazero/member-shell/server/live-room-initial'
import { isVoiceInputConfigured } from '@sistemazero/member-shell/server/voice-transcribe'
import { bandVisual } from '@/lib/band-visual'
import { getEnv } from '@/lib/env'
import { getKidsPlatformContext } from '@/server/platform-context'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell-context'
import { LiveRoomClient } from './live-room-client'

export const dynamic = 'force-dynamic'

/**
 * A sala da oficina ao vivo (curso ao vivo, 14/10/2026): o layout da aula gravada com a
 * transmissão. ⚠️ Chega-se e sai-se por navegação COMPLETA (`<a>`): a câmera, o microfone e o
 * quadro da prévia são liberados pelos cabeçalhos DESTA rota (`next.config.ts`).
 */
export default async function LiveLessonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  // A sala e a aula já no primeiro quadro (sem "Abrindo…" pulando para a aula).
  const [session, profileRes, initial, platform] = await Promise.all([
    getSession(),
    shell.auth.getMyProfileReadonly(),
    loadLiveRoomInitial(shell.gateway, id),
    getKidsPlatformContext().catch(() => null),
  ])
  const mine = profileRes.status === 200 ? profileRes.body.profile : null
  const activeProfile = mine && mine.id === session?.id ? mine : undefined
  return (
    <LiveRoomClient
      sessionId={id}
      initialRoom={initial.room}
      initialLesson={initial.lesson}
      viewerId={session?.id ?? null}
      viewerWatermark={session?.id ? `Perfil ${session.id.slice(0, 8)}` : null}
      lessonDraftsEnabled={
        getEnv().LESSON_DRAFTS_ENABLED && session?.act?.mode !== 'readonly' && Boolean(session?.id)
      }
      helpRequests={session?.kids?.kind === 'student'}
      // O Inventor pergunta só para quem conduz (prancha P12).
      perguntaParaQuemConduz={bandVisual(platform?.presentationBand) === 'inventor'}
      voiceInput={
        activeProfile?.voiceInputEnabled === true &&
        session?.kids?.kind === 'student' &&
        !session.act &&
        isVoiceInputConfigured()
      }
    />
  )
}
