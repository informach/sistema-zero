/** A turma ao vivo de quem aprende (a única "turma" da criança de casa) e os colegas dela. */
export interface LiveClassroom {
  cohortId: string
  title: string
  /** Os perfis ativos da mesma turma, sem quem pediu. */
  classmateIds: string[]
}

export interface LiveClassmatesReader {
  /** As turmas com matrícula ativa do perfil (as mais recentes primeiro, no máximo 3). */
  classroomsOf(profileId: string): Promise<LiveClassroom[]>
}
