import 'server-only'
import type { AgeBand } from '@sistemazero/core/age-bands'
import { isVoiceInputConfigured } from '@sistemazero/member-shell/server/voice-transcribe'
import type { getSession } from './session'
import { shell } from './shell-context'

/**
 * O "Falar" do nome de uma criação nas galerias do Explorador (24/12/2026): a MESMA régua do Pensa,
 * da aula e dos Recados (criança, sem sessão de suporte, fala ligada no servidor e a escolha da
 * família relida no próprio perfil). Só no Explorador; nas outras faixas, nenhuma leitura a mais.
 */
export async function vozDoNome(
  band: AgeBand | null | undefined,
  session: Awaited<ReturnType<typeof getSession>>,
): Promise<boolean> {
  if (band !== 'explorador' || session?.kids?.kind !== 'student' || session.act) return false
  if (!isVoiceInputConfigured()) return false
  const mine = await shell.auth.getMyProfileReadonly().catch(() => null)
  const profile = mine?.status === 200 ? mine.body?.profile : null
  return profile?.id === session.id && profile.voiceInputEnabled === true
}
