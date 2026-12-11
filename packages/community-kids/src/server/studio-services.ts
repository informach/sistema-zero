import 'server-only'

import type { LearnerToolsView } from '@sistemazero/core/creator-tools'
import type { parentAllowsRecordedVoices } from '@sistemazero/core/parent-controls'
import { aiChatAllowed } from '@sistemazero/member-shell/lib/ai-chat-controls'
import { hasTool } from '@sistemazero/member-shell/lib/learner-tools'
import { isVoiceInputConfigured } from '@sistemazero/member-shell/server/voice-transcribe'
import { getEnv } from '../lib/env'
import { studioRecordedSpeechAllowed } from '../lib/recorded-speech'
import { checkChallengeAccessReadonly, getAiCreditsReadonly, getChallengeReadonly } from './members'
import type { getSession } from './session'
import { shell } from './shell-context'

/** Start optional reads alongside the access gate; consume only after access is confirmed. */
export function prepareStudioServices() {
  const challenge = getChallengeReadonly().catch(() => null)
  const challengeAccess = checkChallengeAccessReadonly().catch(() => null)
  const credits = getAiCreditsReadonly().catch(() => null)
  return async (
    session: Awaited<ReturnType<typeof getSession>>,
    tools: LearnerToolsView,
    /** A gamificação lida pela página: traz as chaves dos pais e a regra da escola (E6). */
    gamification?: Parameters<typeof aiChatAllowed>[0] &
      Parameters<typeof parentAllowsRecordedVoices>[0],
  ) => {
    // Conversa com o Zappy desligada pelos pais ou pela regra da escola (E6): some o Zappy E a
    // descrição com ajuda dele.
    const aiChatOff = !aiChatAllowed(gamification)
    const zappyEnabled = Boolean(session && hasTool(tools, 'ai') && !aiChatOff)
    const [access, creditsResult, voiceProfile] = await Promise.all([
      challengeAccess,
      zappyEnabled ? credits : null,
      zappyEnabled && session?.kids?.kind === 'student' && !session.act && isVoiceInputConfigured()
        ? shell.auth.getMyProfileReadonly().catch(() => null)
        : null,
    ])
    const challengeResult =
      access?.status === 200 &&
      access.body?.access?.['clube-dos-criadores'] === true &&
      access.body?.access?.['estudio-completo'] === true
        ? await challenge
        : null
    const profile = voiceProfile?.status === 200 ? voiceProfile.body?.profile : null
    return {
      zappyEnabled,
      aiChatOff,
      recordedSpeechAllowed: studioRecordedSpeechAllowed(session, gamification),
      aiCredits: creditsResult?.status === 200 ? (creditsResult.body ?? null) : null,
      narrationEnabled: Boolean(getEnv().ELEVENLABS_API_KEY),
      voiceInputEnabled: profile?.id === session?.id && profile?.voiceInputEnabled === true,
      challenge:
        challengeResult?.status === 200 && challengeResult.body
          ? { key: challengeResult.body.challenge.key, title: challengeResult.body.challenge.title }
          : null,
    }
  }
}
