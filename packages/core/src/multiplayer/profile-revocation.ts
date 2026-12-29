import { z } from 'zod'
import { IdentityUuidSchema } from '../identity'

/**
 * Aviso imediato ao Multiplayer (Etapa 5.5): algo que pode tirar o direito de alguém acabou de
 * mudar. Quem grava a mudança avisa (o Members: chaves dos pais e fim do direito do Estúdio; o
 * Auth: conta suspensa, bloqueada ou removida, perfil arquivado, guarda retirada, sessão
 * encerrada). O Multiplayer não decide nada com o aviso: ele RECONFERE na hora, pela regra de
 * sempre (`./hosting-decision`), as salas e os lugares dessas pessoas. Por isso o aviso não
 * carrega o que mudou nem dado pessoal, só quem reconferir e um motivo para o registro.
 *
 * - `accountId`: a conta inteira (todas as salas que ela abriu e todos os lugares em que uma
 *   sessão dela entrou, inclusive os perfis das crianças);
 * - `profileIds`: perfis específicos (no adulto, a própria conta).
 */
export const PROFILE_REVOCATION_REASONS = [
  'parent_controls',
  'access_ended',
  'account_status',
  'account_removed',
  'profile_archived',
  'guardian_changed',
  'session_ended',
] as const

export const ProfileRevocationSchema = z
  .strictObject({
    accountId: IdentityUuidSchema.nullable(),
    profileIds: z.array(IdentityUuidSchema).max(50),
    reason: z.enum(PROFILE_REVOCATION_REASONS),
  })
  .refine(
    (notice) => notice.accountId !== null || notice.profileIds.length > 0,
    'O aviso precisa de uma conta ou de algum perfil.',
  )
export type ProfileRevocation = z.infer<typeof ProfileRevocationSchema>

/** A resposta: quantas salas abertas foram avisadas para reconferir (só para o registro). */
export const ProfileRevocationReceiptSchema = z.strictObject({
  rooms: z.number().int().nonnegative(),
})

/** Rota privada do Multiplayer (sem rota no gateway) e o cabeçalho do token próprio do aviso. */
export const PROFILE_REVOCATION_PATH = '/internal/v1/revocations'
export const PROFILE_REVOCATION_TOKEN_HEADER = 'x-multiplayer-revocation-token'

/**
 * Manda o aviso ao Multiplayer sem nunca travar nem derrubar quem gravou a mudança: prazo curto,
 * nenhuma exceção sai daqui. Falhou: `false`, e a reconferência periódica das salas continua
 * valendo (o aviso só encurta o tempo até o corte). Sem URL ou token configurados, não manda.
 */
export async function sendProfileRevocation(
  target: { url: string | undefined; token: string | undefined },
  notice: ProfileRevocation,
  options: { fetch?: typeof fetch; timeoutMs?: number } = {},
): Promise<boolean> {
  if (!target.url || !target.token) return false
  const parsed = ProfileRevocationSchema.safeParse(notice)
  if (!parsed.success) return false
  try {
    const url = new URL(PROFILE_REVOCATION_PATH, target.url)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return false
    const response = await (options.fetch ?? fetch)(url, {
      method: 'POST',
      cache: 'no-store',
      redirect: 'error',
      headers: {
        'content-type': 'application/json',
        [PROFILE_REVOCATION_TOKEN_HEADER]: target.token,
      },
      body: JSON.stringify(parsed.data),
      signal: AbortSignal.timeout(options.timeoutMs ?? 3_000),
    })
    return response.status === 200
  } catch {
    return false
  }
}
