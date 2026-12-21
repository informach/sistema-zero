/** A leased, durable creation job. A lease never authorizes a session by itself. */
export interface ProfileAdmissionJob {
  profileId: string
  accountUserId: string
  leaseId: string
  attempts: number
  /** Criação do perfil pela conta, com a precisão do Auth. */
  authCreatedAtUTC6?: string
  /**
   * C3: o perfil que a família assumiu da escola (`take_provisional`). A origem da matrícula
   * original e o nascimento do perfil, lidos no claim; a admissão vai pela rota institucional do
   * Members e nunca pela da conta.
   */
  institution?: ProfileAdmissionInstitution
  /**
   * Revisão do C3: a origem deste job não pôde ser lida (a leitura é por job, depois do claim e
   * fora da transação dele). O worker só reagenda este job, com espera e o motivo
   * `ORIGIN_UNAVAILABLE`; os outros jobs seguem. Nunca vai ao Members nem fica pronto assim.
   */
  originUnavailable?: true
}

export interface ProfileAdmissionInstitution {
  institutionId: string
  registrationId: string
  authCreatedAtUTC6: string
}

export type ProfileAdmissionFailure =
  | 'MEMBERS_UNAVAILABLE'
  | 'JOURNEY_NOT_READY'
  /** Revisão do C3: a origem da matrícula não foi lida para este job. */
  | 'ORIGIN_UNAVAILABLE'
  /** Revisão do C3: o Members diz que o perfil tem origem institucional; a conta nunca admite. */
  | 'INSTITUTIONAL_ROUTE_REQUIRED'

export interface ProfileAdmissionRepository {
  /** Bounded claim, committed before any call to Members. Expired leases may be replayed. */
  claimPending(now: Date, leaseUntil: Date, limit: number): Promise<readonly ProfileAdmissionJob[]>
  claimProfile(
    profileId: string,
    accountUserId: string,
    now: Date,
    leaseUntil: Date,
  ): Promise<ProfileAdmissionJob | null>
  /** Local account/profile locks + fresh ownership/status check; a late ACK cannot revive a profile. */
  complete(job: ProfileAdmissionJob, now: Date): Promise<'ready' | 'cancelled' | 'lost'>
  /** Only the current lease can reschedule; errors contain no request/child data. */
  retry(
    job: ProfileAdmissionJob,
    now: Date,
    nextAttemptAt: Date,
    failure: ProfileAdmissionFailure,
  ): Promise<boolean>
}
