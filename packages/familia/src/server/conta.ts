import 'server-only'
import { isReadonlyImpersonation } from '@sistemazero/member-shell/lib/act'
import { learnerTools } from '@sistemazero/member-shell/lib/learner-tools'
import { paletteValueOf } from '@sistemazero/member-shell/lib/palette-cookie'
import { isVoiceInputConfigured } from '@sistemazero/member-shell/server/voice-transcribe'
import { cookies } from 'next/headers'
import type { ContaDados } from '@/lib/conta'
import { PALETTE_COOKIE } from '@/lib/cookies'
import { FALHOU, lido } from '@/lib/home-data'
import { getMeReadonly } from '@/server/auth'
import { getAvatarReadonly } from '@/server/members'
import { isOwnAdultAccountSession } from '@/server/own-account'
import { readPublicIdentityReadonly } from '@/server/public-identity'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell-context'

/** Só a disponibilidade das ferramentas condiciona o saldo. O avatar, o cadastro e as
 * indicações podem demorar sem atrasar o início dessa consulta. */
async function readContaAi(): Promise<ContaDados['ai']> {
  const progress = await shell.members.getGamificationReadonly().catch(() => null)
  const tools = progress?.status === 200 ? learnerTools(progress.body) : null
  if (!tools?.capabilities.includes('ai')) return null
  const credits = await shell.members.getAiCreditsReadonly().catch(() => null)
  return {
    credits: credits?.status === 200 ? (credits.body ?? null) : null,
    voiceConfigured: isVoiceInputConfigured(),
    pensaUnlocked: tools.capabilities.includes('pensa'),
  }
}

/**
 * A Conta (Mesa da família, lote 6, 16/12/2026): tudo em paralelo e em melhor esforço. Sem
 * cadastro do Auth valem as claims da sessão (sem o telefone); sem sessão, `null` (o layout já
 * mandou para o login). As respostas das boas-vindas só na conta própria: a leitura que falhou é
 * `falhou`, nunca "sem resposta".
 *
 * SOMENTE-LEITURA: a página é Server Component (refresh/escrita de cookie aqui lança); o proxy já
 * renovou o access antes do render e um 401 residual degrada.
 */
export async function readConta(): Promise<ContaDados | null> {
  const session = await getSession()
  const contaPropria = isOwnAdultAccountSession(session)
  const [me, preferences, ai, avatar, ambassador, identity, cookieStore] = await Promise.all([
    getMeReadonly().catch(() => null),
    shell.members.getAdultProfileReadonly().catch(() => null),
    session ? readContaAi() : null,
    getAvatarReadonly().catch(() => null),
    // Indicações (o Embaixador, 20/10/2026): só a conta adulta própria lê. Numa sessão de suporte
    // a resposta traria o `pageUrl`, a capability-URL que troca a chave Pix.
    contaPropria ? shell.members.getAmbassadorEnrollmentReadonly().catch(() => null) : null,
    contaPropria ? readPublicIdentityReadonly() : null,
    cookies(),
  ])
  const user =
    me?.status === 200 && me.body?.user
      ? me.body.user
      : session
        ? { ...session, phone: undefined }
        : null
  if (!user) return null

  const indicacoes =
    ambassador?.status === 200 && ambassador.body && typeof ambassador.body.enrolled === 'boolean'
      ? ambassador.body
      : null

  return {
    user,
    avatarUrl: avatar?.status === 200 ? (avatar.body?.photoUrl ?? null) : null,
    apelido: identity?.nickname ?? null,
    boasVindas: contaPropria
      ? identity
        ? lido({
            welcomeAudience: identity.welcomeAudience,
            ...(identity.welcomePurposes ? { welcomePurposes: identity.welcomePurposes } : {}),
          })
        : FALHOU
      : null,
    // ⚠️ `session.id` (o `sub` do JWT), NUNCA o `user.id` do /auth/me: é contra o `sub` que o BFF
    // compara o `x-sz-viewer`.
    viewerId: session?.id ?? user.id,
    readOnly: Boolean(session && isReadonlyImpersonation(session)),
    impersonating: Boolean(session?.act),
    contaPropria,
    // A cor vem do MESMO espelho que o layout raiz leu: é o que pinta a tela no primeiro quadro.
    paleta: paletteValueOf(cookieStore.get(PALETTE_COOKIE)?.value),
    preferencias: preferences?.status === 200 ? (preferences.body ?? null) : null,
    ai,
    indicacoes,
    cadastroIndisponivel: !(me?.status === 200 && me.body?.user),
    passwordSet: user.passwordSet !== false,
  }
}
