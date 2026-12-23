import type {
  SchoolRoomStanding,
  SchoolRoomStandingRequest,
} from '@sistemazero/core/multiplayer/school-rooms'

/**
 * Multiplayer na escola (23/12/2026): a situação de agora de um aluno na sessão do crachá, pelo
 * serviço das escolas (a matrícula ATIVA numa turma vigente, o combinado "Os alunos jogam juntos
 * online" da turma e a sessão do crachá aberta no Auth). A regra de entrada da sala da turma
 * (`schoolRoomAdmits`) compara a turma daqui com a da sala.
 */
export interface SchoolPlay {
  /** Lança `SchoolPlayUnavailable` quando o serviço das escolas não responde direito. */
  standing(request: SchoolRoomStandingRequest): Promise<SchoolRoomStanding>
}

/** O serviço das escolas fora do ar, lento ou com resposta torta: nunca vira permitido. */
export class SchoolPlayUnavailable extends Error {
  constructor(readonly detail: string) {
    super(`Serviço das escolas indisponível: ${detail}`)
    this.name = 'SchoolPlayUnavailable'
  }
}
