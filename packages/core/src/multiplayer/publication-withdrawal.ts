import { z } from 'zod'
import { IdentityUuidSchema } from '../identity'
import { PROFILE_REVOCATION_TOKEN_HEADER } from './profile-revocation'

/**
 * Aviso imediato ao Multiplayer (MP-25): uma publicação do Estúdio saiu do ar. Quem grava a mudança
 * avisa (o Hub: o autor retirou ou apagou o post, a moderação escondeu ou apagou, a família tirou
 * do Mural). O Multiplayer não decide nada com o aviso: as salas abertas daquela publicação
 * RECONFEREM na hora, pela fonte de sempre (o Members pergunta ao Hub se o post está visível), e
 * fecham se não estiver. Sem dado pessoal: só a publicação e um motivo para o registro.
 */
export const PUBLICATION_WITHDRAWAL_REASONS = ['author_withdrew', 'moderated', 'removed'] as const

export const PublicationWithdrawalSchema = z.strictObject({
  publicationId: IdentityUuidSchema,
  reason: z.enum(PUBLICATION_WITHDRAWAL_REASONS),
})
export type PublicationWithdrawal = z.infer<typeof PublicationWithdrawalSchema>

/** A resposta: quantas salas abertas foram avisadas para reconferir (só para o registro). */
export const PublicationWithdrawalReceiptSchema = z.strictObject({
  rooms: z.number().int().nonnegative(),
})

/** Rota privada do Multiplayer (sem rota no gateway). */
export const PUBLICATION_WITHDRAWAL_PATH = '/internal/v1/publication-withdrawals'
/**
 * O mesmo token próprio do aviso imediato (`MP_REVOCATION_TOKEN` no Multiplayer): quem avisa que
 * um direito mudou é quem avisa que uma publicação saiu. Nenhum segredo novo.
 */
export const PUBLICATION_WITHDRAWAL_TOKEN_HEADER = PROFILE_REVOCATION_TOKEN_HEADER

/**
 * Manda o aviso ao Multiplayer sem nunca travar nem derrubar quem gravou a mudança: prazo curto,
 * nenhuma exceção sai daqui. Falhou: `false`, e a reconferência periódica das salas continua
 * valendo (o aviso só encurta o tempo até o fechamento). Sem URL ou token, não manda.
 */
export async function sendPublicationWithdrawal(
  target: { url: string | undefined; token: string | undefined },
  notice: PublicationWithdrawal,
  options: { fetch?: typeof fetch; timeoutMs?: number } = {},
): Promise<boolean> {
  if (!target.url || !target.token) return false
  const parsed = PublicationWithdrawalSchema.safeParse(notice)
  if (!parsed.success) return false
  try {
    const url = new URL(PUBLICATION_WITHDRAWAL_PATH, target.url)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return false
    const response = await (options.fetch ?? fetch)(url, {
      method: 'POST',
      cache: 'no-store',
      redirect: 'error',
      headers: {
        'content-type': 'application/json',
        [PUBLICATION_WITHDRAWAL_TOKEN_HEADER]: target.token,
      },
      body: JSON.stringify(parsed.data),
      signal: AbortSignal.timeout(options.timeoutMs ?? 3_000),
    })
    return response.status === 200
  } catch {
    return false
  }
}
