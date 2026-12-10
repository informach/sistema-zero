/**
 * Perfil ativo sem titularidade própria nem aviso anterior. Destinatário nominal confirmado;
 * ponte pelo criador somente no legado sem histórico de guarda. Nome é só o apelido público.
 */
export interface AdultNoticeCandidate {
  profileId: string
  profileName: string
  /** `YYYY-MM-DD`. */
  birthDate: string
  accountUserId: string
  guardianEmail: string
  guardianFirstName: string
}

/**
 * Porta do aviso "o perfil completou 18 anos". O registro (`profile_adult_notices`) é o
 * dedupe PARA SEMPRE: no máximo um aviso por perfil. Sai junto com o perfil (FK em cascata).
 */
export interface ProfileAdultNoticeRepository {
  /** Ordem estável por data de nascimento e id; `limit` limita o ciclo. */
  listCandidates(input: {
    birthDateFrom: string
    birthDateTo: string
    limit: number
  }): Promise<AdultNoticeCandidate[]>
  /** Idempotente (conflito no perfil = já registrado). */
  markNotified(input: {
    profileId: string
    accountUserId: string
    /** 18º aniversário (`YYYY-MM-DD`). */
    turnedAdultOn: string
    notifiedAt: Date
  }): Promise<void>
}
