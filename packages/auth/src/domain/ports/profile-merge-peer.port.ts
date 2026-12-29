import type {
  ProfileMergePeer,
  ProfileMergePeerApplyRequest,
  ProfileMergePeerPreview,
  ProfileMergePeerReceipt,
  ProfileMergePeerRequest,
  ProfileMergePeerRevertRequest,
} from '@sistemazero/core/profile-merge'

/**
 * Um par da junção (lote M): o Members, o Hub ou o serviço das escolas. `preview` só lê; `apply` e
 * `revert` devolvem o recibo que confere com o pedido. Falhas: `ProfileMergePeerUnavailableError`
 * (a prévia não pode sair, com o motivo), `ProfileMergePeerRefusedError` (recusa definitiva no
 * passo) e `ProfileMergePeerPendingError` (tentar de novo).
 */
export interface ProfileMergePeerClient {
  readonly peer: ProfileMergePeer
  preview(
    request: Extract<ProfileMergePeerRequest, { action: 'preview' }>,
  ): Promise<ProfileMergePeerPreview>
  apply(request: ProfileMergePeerApplyRequest): Promise<ProfileMergePeerReceipt>
  revert(request: ProfileMergePeerRevertRequest): Promise<ProfileMergePeerReceipt>
}
