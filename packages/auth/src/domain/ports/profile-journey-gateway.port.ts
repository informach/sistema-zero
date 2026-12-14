import type { ProfileAdmissionInstitution } from './profile-admission-repository.port'

/** Auth-only initialization. Ownership is captured by Auth, never inferred from a public profile. */
export interface ProfileJourneyGateway {
  /**
   * Com `institution` (C3, o perfil assumido da escola), a admissão institucional: a origem da
   * matrícula fica nos fatos e a dona de agora só correlaciona o recibo.
   */
  initialize(owner: {
    profileId: string
    accountUserId: string
    authCreatedAtUTC6?: string
    institution?: ProfileAdmissionInstitution
  }): Promise<ProfileJourneyAdmission>
}

/**
 * Revisão do C3: `institutional_origin` é a recusa tipada do Members na rota da conta
 * (`PROFILE_ADMISSION_INSTITUTIONAL_ORIGIN`): o perfil tem a origem da escola e só a rota
 * institucional admite. Nunca é sucesso; o worker reagenda e relê a origem no próximo claim.
 */
export type ProfileJourneyAdmission = 'admitted' | 'not_ready' | 'institutional_origin'
