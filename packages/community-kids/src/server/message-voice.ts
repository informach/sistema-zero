import 'server-only'
import type { ProfileView, SessionUser } from '@sistemazero/member-shell/lib/types'
import { allowsVoiceMessage } from '@sistemazero/member-shell/lib/voice/transcription'
import { isVoiceInputConfigured } from '@sistemazero/member-shell/server/voice-transcribe'
import { shell } from './shell-context'

/** A mesma leitura do próprio perfil usada pelo layout. Nada de microfone no suporte. */
export async function messageVoiceFor(session: SessionUser | null, profile?: ProfileView | null) {
  if (session?.kids?.kind !== 'student' || session.act || !isVoiceInputConfigured()) return false
  if (profile === undefined) {
    const mine = await shell.auth.getMyProfileReadonly().catch(() => null)
    profile = mine?.status === 200 ? mine.body?.profile : null
  }
  return profile?.id === session.id && allowsVoiceMessage(profile)
}
