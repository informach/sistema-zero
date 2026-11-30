import type { ParentControls, ParentControlsPatch } from '@sistemazero/core/parent-controls'

/** Janela curta já validada com o Auth, preservada até a persistência local. */
export type ParentControlsAuthorization = Readonly<{
  validUntil: string
  authorizationVersion: number
}>

/** Estado por perfil; o serviço deve autorizar guarda atual antes de consultar ou gravar. */
export interface ParentControlsRepository {
  get(userId: string): Promise<ParentControls | null>
  save(
    profileId: string,
    patch: ParentControlsPatch,
    updatedBy: string,
    now: Date,
    authorization: ParentControlsAuthorization,
  ): Promise<ParentControls>
}
