import 'server-only'
import type { AgeBand } from '@sistemazero/core/age-bands'
import { INVENTOR_FORMATO } from '@sistemazero/core/creations/named-versions'
import { isVoiceInputConfigured } from '@sistemazero/member-shell/server/voice-transcribe'
import type { getSession } from './session'
import { shell } from './shell-context'

type KidsSession = Awaited<ReturnType<typeof getSession>>

/** O apelido de reserva da claim `pfl` quando o perfil não tem apelido: não é autoria. */
const NICKNAME_FALLBACK = 'Criador(a)'

/**
 * O que a página do Pinta e a do Molda dão à tela do Inventor (plano "Pinta e Molda do Inventor",
 * 17/12/2026). Só na faixa Inventor; nas outras, nada (e nenhuma leitura a mais na abertura).
 *
 * - `authorNickname`: o apelido público da sessão de perfil (claim `pfl`), nunca o nome completo.
 * - `voiceInputEnabled`: a MESMA régua do Pensa, da aula e dos Recados (criança, sem sessão de
 *   suporte, fala ligada no servidor, escolha dos pais relida no próprio perfil). Só lê o perfil com
 *   a tela do Inventor ligada (`INVENTOR_FORMATO.grava`).
 */
export async function inventorHostExtras(
  band: AgeBand | null | undefined,
  session: KidsSession,
): Promise<{ voiceInputEnabled: boolean; authorNickname: string | null }> {
  if (band !== 'inventor' || !session) return { voiceInputEnabled: false, authorNickname: null }
  const nickname = session.activeProfile?.name?.trim() ?? ''
  const authorNickname = nickname && nickname !== NICKNAME_FALLBACK ? nickname : null
  let voiceInputEnabled = false
  if (
    INVENTOR_FORMATO.grava &&
    session.kids?.kind === 'student' &&
    !session.act &&
    isVoiceInputConfigured()
  ) {
    const mine = await shell.auth.getMyProfileReadonly().catch(() => null)
    const profile = mine?.status === 200 ? mine.body?.profile : null
    voiceInputEnabled = profile?.id === session.id && profile.voiceInputEnabled === true
  }
  return { voiceInputEnabled, authorNickname }
}
