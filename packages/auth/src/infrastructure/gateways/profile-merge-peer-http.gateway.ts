import {
  PROFILE_MERGE_ERROR_CODES,
  type ProfileMergePeer,
  type ProfileMergePeerApplyRequest,
  ProfileMergePeerPreviewSchema,
  type ProfileMergePeerReceipt,
  ProfileMergePeerReceiptSchema,
  type ProfileMergePeerRequest,
  ProfileMergePeerRequestSchema,
  type ProfileMergePeerRevertRequest,
  type ProfileMergeReason,
  profileMergePeerReceiptMatches,
} from '@sistemazero/core/profile-merge'
import type { ProfileMergePeerClient } from '../../domain/ports/profile-merge-peer.port'
import {
  ProfileMergePeerPendingError,
  ProfileMergePeerRefusedError,
  ProfileMergePeerUnavailableError,
} from '../../domain/profile-merge/errors'

const PATHS: Record<ProfileMergePeer, string> = {
  members: '/members/internal/profile-merge',
  hub: '/hub/internal/profile-merge',
  institutions: '/institutions/internal/profile-merge',
}

/** Os códigos que fecham a prévia com um motivo (o resto é `peer_unavailable`). */
const UNAVAILABLE: Record<string, ProfileMergeReason> = {
  [PROFILE_MERGE_ERROR_CODES.creationSourceRequired]: 'creation_source_not_canonical',
  [PROFILE_MERGE_ERROR_CODES.storageUnavailable]: 'storage_unavailable',
  [PROFILE_MERGE_ERROR_CODES.targetNotReady]: 'target_not_ready',
  [PROFILE_MERGE_ERROR_CODES.quotaExceeded]: 'quota_exceeded',
  [PROFILE_MERGE_ERROR_CODES.tooManyItems]: 'too_many_items',
}
/** Os códigos que recusam um passo de vez: a junção volta sozinha. */
const REFUSED: Record<string, ProfileMergeReason> = {
  ...UNAVAILABLE,
  [PROFILE_MERGE_ERROR_CODES.changed]: 'changed',
  [PROFILE_MERGE_ERROR_CODES.purposeMismatch]: 'changed',
}

async function errorCode(response: Response): Promise<string | null> {
  try {
    const body = (await response.json()) as { error?: { code?: unknown } }
    return typeof body?.error?.code === 'string' ? body.error.code : null
  } catch {
    return null
  }
}

/**
 * Cliente S2S de um par da junção (lote M), direto na rede interna com o token interno do serviço
 * (`x-internal-token`, o `INTERNAL_API_TOKEN` dele). Só aceita o recibo que repete o pedido, com o
 * hash íntegro. O par relê o propósito no Auth antes de agir: o pedido sozinho não basta.
 */
export function createProfileMergePeerHttpGateway(options: {
  peer: ProfileMergePeer
  baseUrl: string
  internalToken: string
  /** O prazo de `apply` e `revert` (padrão 120 s; o arrendamento do trabalhador dura mais). */
  timeoutMs?: number
  /**
   * O prazo da prévia (padrão 20 s): o começo espera a prévia por pouco tempo e a que passar disso
   * fecha a junção como `peer_unavailable`, sem prender o par.
   */
  previewTimeoutMs?: number
  fetchImpl?: (url: URL, init?: RequestInit) => Promise<Response>
}): ProfileMergePeerClient {
  const base = new URL(PATHS[options.peer], options.baseUrl)
  if (!['http:', 'https:'].includes(base.protocol)) throw new Error('URL do par inválida.')
  const send = options.fetchImpl ?? fetch
  const post = (action: ProfileMergePeerRequest['action'], request: ProfileMergePeerRequest) =>
    send(new URL(`${base.pathname}/${action}`, base), {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-internal-token': options.internalToken,
        // O serviço das escolas confere o consumidor também nas chamadas diretas.
        'x-consumer-id': 'auth',
      },
      body: JSON.stringify(request),
      signal: AbortSignal.timeout(
        action === 'preview'
          ? (options.previewTimeoutMs ?? 20_000)
          : (options.timeoutMs ?? 120_000),
      ),
    })

  async function step(
    request: ProfileMergePeerApplyRequest | ProfileMergePeerRevertRequest,
  ): Promise<ProfileMergePeerReceipt> {
    const parsed = ProfileMergePeerRequestSchema.parse(request) as typeof request
    if (parsed.peer !== options.peer) throw new ProfileMergePeerPendingError()
    let response: Response
    try {
      response = await post(parsed.action, parsed)
    } catch {
      throw new ProfileMergePeerPendingError()
    }
    if (response.status === 409 || response.status === 503) {
      const reason = REFUSED[(await errorCode(response)) ?? '']
      if (reason && !(response.status === 503 && reason === 'storage_unavailable'))
        throw new ProfileMergePeerRefusedError(reason)
      throw new ProfileMergePeerPendingError()
    }
    if (response.status !== 200) throw new ProfileMergePeerPendingError()
    try {
      const receipt = ProfileMergePeerReceiptSchema.parse(await response.json())
      if (!profileMergePeerReceiptMatches(receipt, parsed))
        throw new Error('recibo de outro pedido')
      return receipt
    } catch {
      throw new ProfileMergePeerPendingError()
    }
  }

  return {
    peer: options.peer,
    async preview(request) {
      const parsed = ProfileMergePeerRequestSchema.parse(request)
      if (parsed.action !== 'preview' || parsed.peer !== options.peer)
        throw new ProfileMergePeerUnavailableError('peer_unavailable')
      let response: Response
      try {
        response = await post('preview', parsed)
      } catch {
        throw new ProfileMergePeerUnavailableError('peer_unavailable')
      }
      if (response.status !== 200)
        throw new ProfileMergePeerUnavailableError(
          UNAVAILABLE[(await errorCode(response)) ?? ''] ?? 'peer_unavailable',
        )
      try {
        const preview = ProfileMergePeerPreviewSchema.parse(await response.json())
        if (
          preview.peer !== parsed.peer ||
          preview.runId !== parsed.runId ||
          preview.pair.sourceProfileId !== parsed.pair.sourceProfileId ||
          preview.pair.targetProfileId !== parsed.pair.targetProfileId ||
          preview.items.some((item) => !item.key.startsWith(`${parsed.peer}:`))
        )
          throw new Error('prévia de outro pedido')
        return preview
      } catch {
        throw new ProfileMergePeerUnavailableError('peer_unavailable')
      }
    },
    apply: step,
    revert: step,
  }
}
