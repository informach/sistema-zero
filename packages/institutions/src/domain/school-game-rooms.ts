import type {
  SchoolClassSwitchOffInput,
  SchoolRoomCloseInput,
  SchoolRoomRemoveInput,
  SchoolRoomsQuery,
  SchoolRoomsQueryResult,
} from '@sistemazero/core/multiplayer/school-rooms'
import type { GatewayResult } from './invitation'

/**
 * Multiplayer na escola (23/12/2026, contrato `@sistemazero/core/multiplayer/school-rooms`): as salas
 * de jogo da turma. Este serviço é a autoridade da escola (a turma, o combinado "Os alunos jogam
 * juntos online", quem dá aula e o papel de quem age) e o único caminho da equipe até o serviço de
 * salas, pela rota privada com o token próprio do par (`MULTIPLAYER_SCHOOL_TOKEN`).
 */
export interface SchoolRoomsGateway {
  /** As salas abertas e o registro desde `since` de cada turma. */
  query(input: SchoolRoomsQuery): Promise<SchoolRoomsQueryResult>
  close(roomId: string, input: SchoolRoomCloseInput): Promise<void>
  remove(roomId: string, input: SchoolRoomRemoveInput): Promise<void>
  /** O combinado desligado: encerra as salas abertas da turma. Devolve quantas. */
  switchOff(input: SchoolClassSwitchOffInput): Promise<number>
}

/** A borda até o Auth: a sessão do crachá de um aluno (`SCHOOL_PLAY_SESSION_PATH`). */
export interface SchoolPlaySessionGateway {
  /** 200 `{open: true, endsAt}` (o teto: o tempo do tablet) ou `{open: false}`. */
  schoolPlaySession(input: {
    institutionId: string
    profileId: string
    sessionId: string
  }): Promise<GatewayResult>
}

/** O serviço de salas fora do ar, lento, recusando ou com resposta torta (503). */
export class SchoolGameRoomsUnavailableError extends Error {
  constructor(message = 'As salas de jogo não abriram agora. Tente de novo daqui a pouco.') {
    super(message)
    this.name = 'SchoolGameRoomsUnavailableError'
  }
}

/** A sala já fechou, ou não é desta turma (404 do serviço de salas). */
export class SchoolGameRoomGoneError extends Error {
  constructor(message = 'Esta sala já fechou ou não é desta turma.') {
    super(message)
    this.name = 'SchoolGameRoomGoneError'
  }
}
