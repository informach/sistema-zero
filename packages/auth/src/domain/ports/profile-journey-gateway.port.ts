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
    institution?: ProfileAdmissionInstitution
  }): Promise<'admitted' | 'not_ready'>
}
