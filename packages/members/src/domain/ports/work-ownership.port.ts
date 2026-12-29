import type { ResourceRef } from '@sistemazero/core/access-rights'

export type CreatedWorkRef = Extract<ResourceRef, { kind: 'created_work' }>

/**
 * Fato do dono do conteúdo: o trabalho existe, não foi apagado e pertence ao perfil. O id ou a
 * data enviados pelo navegador não comprovam propriedade (adendo de contratos da continuidade).
 */
export interface WorkOwnership {
  owns(profileId: string, work: CreatedWorkRef): Promise<boolean>
}
