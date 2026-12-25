import { z } from 'zod'
import { IdentityUuidSchema } from '../identity'
import { PROFILE_REVOCATION_TOKEN_HEADER } from './profile-revocation'

/**
 * Exclusão no Multiplayer (MP-55). Quem apaga a pessoa (o Members, nas três exclusões: a conta pelo
 * painel, a remoção adulta V2 e a exclusão definitiva da criança) pede ao serviço de salas, ANTES
 * de responder que terminou, que:
 * 1. cerque as pessoas para sempre (a lápide: nenhuma sala, lugar, convite, pedido ou vínculo novo
 *    nasce para elas, nem por evento atrasado);
 * 2. feche as salas abertas delas e tire os lugares, convites e pedidos que ainda valem;
 * 3. apague o que é delas no serviço e volte a conferir depois do prazo (segunda varredura).
 *
 * - `accountId`: a conta adulta que sai. Vale para o perfil adulto (o id da conta) e para as
 *   sessões dela (lugares em que uma criança entrou pelo aparelho dessa conta). Os perfis das
 *   crianças NÃO entram por estar na conta: só os listados em `profileIds`.
 * - `profileIds`: os perfis que saem (as crianças apagadas junto, ou a criança da exclusão própria).
 *
 * - `guest_removal` (MP-15, Passo 2): o Auth apaga DE VEZ o convidado gratuito que o responsável
 *   apagou; o id do convidado vai em `profileIds`, sem conta (ele não tem conta própria).
 *
 * Usa o mesmo token do aviso imediato (`MP_REVOCATION_TOKEN` no serviço,
 * `MULTIPLAYER_REVOCATION_TOKEN` no Members): quem o tem já é quem apaga as contas.
 */
export const SUBJECT_PURGE_SOURCES = [
  'account_purge',
  'adult_removal',
  'learner_removal',
  'guest_removal',
] as const
export type SubjectPurgeSource = (typeof SUBJECT_PURGE_SOURCES)[number]

export const SubjectPurgeCommandSchema = z
  .strictObject({
    accountId: IdentityUuidSchema.nullable(),
    profileIds: z.array(IdentityUuidSchema).max(50),
    source: z.enum(SUBJECT_PURGE_SOURCES),
  })
  .refine(
    (command) => command.accountId !== null || command.profileIds.length > 0,
    'A exclusão precisa de uma conta ou de algum perfil.',
  )
export type SubjectPurgeCommand = z.infer<typeof SubjectPurgeCommandSchema>

/**
 * O recibo. `erasure: 'pending'` quer dizer que a cerca e o fechamento já valem, e o apagamento
 * dos registros ficou para a varredura do serviço (que tenta de novo sozinha).
 */
export const SubjectPurgeReceiptSchema = z.strictObject({
  subjects: z.number().int().nonnegative(),
  roomsClosed: z.number().int().nonnegative(),
  seatsRemoved: z.number().int().nonnegative(),
  invitationsRevoked: z.number().int().nonnegative(),
  erasure: z.enum(['done', 'pending']),
  secondSweepAfter: z.iso.datetime({ offset: true }),
})
export type SubjectPurgeReceipt = z.infer<typeof SubjectPurgeReceiptSchema>

/** Rota privada do Multiplayer (sem rota no gateway) e o cabeçalho do token (o mesmo do aviso). */
export const SUBJECT_PURGE_PATH = '/internal/v1/privacy/purge'
export const SUBJECT_PURGE_TOKEN_HEADER = PROFILE_REVOCATION_TOKEN_HEADER

/** O Multiplayer não confirmou a exclusão: quem apaga recusa e tenta de novo depois. */
export class SubjectPurgeUnavailable extends Error {
  constructor(readonly status: number | null) {
    super('O Multiplayer não confirmou a exclusão.')
    this.name = 'SubjectPurgeUnavailable'
  }
}

/**
 * Pede a exclusão e espera o recibo. Ao contrário do aviso imediato, aqui a falha SOBE
 * (`SubjectPurgeUnavailable`): a exclusão não pode terminar com o Multiplayer de fora. Sem URL, o
 * ambiente não tem Multiplayer (a produção, hoje) e não há nada a apagar: `null`. URL sem token é
 * configuração quebrada e também sobe.
 */
export async function sendSubjectPurge(
  target: { url: string | undefined; token: string | undefined },
  command: SubjectPurgeCommand,
  options: { fetch?: typeof fetch; timeoutMs?: number } = {},
): Promise<SubjectPurgeReceipt | null> {
  if (!target.url) return null
  if (!target.token) throw new SubjectPurgeUnavailable(null)
  const parsed = SubjectPurgeCommandSchema.parse(command)
  let url: URL
  try {
    url = new URL(SUBJECT_PURGE_PATH, target.url)
  } catch {
    throw new SubjectPurgeUnavailable(null)
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new SubjectPurgeUnavailable(null)
  let response: Response
  try {
    response = await (options.fetch ?? fetch)(url, {
      method: 'POST',
      cache: 'no-store',
      redirect: 'error',
      headers: {
        'content-type': 'application/json',
        [SUBJECT_PURGE_TOKEN_HEADER]: target.token,
      },
      body: JSON.stringify(parsed),
      signal: AbortSignal.timeout(options.timeoutMs ?? 20_000),
    })
  } catch {
    throw new SubjectPurgeUnavailable(null)
  }
  if (response.status !== 200) throw new SubjectPurgeUnavailable(response.status)
  const receipt = SubjectPurgeReceiptSchema.safeParse(await response.json().catch(() => null))
  if (!receipt.success) throw new SubjectPurgeUnavailable(response.status)
  return receipt.data
}
