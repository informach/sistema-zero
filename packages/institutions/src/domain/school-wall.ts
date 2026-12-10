import type {
  InstitutionGrade,
  SchoolWallHubCount,
  SchoolWallHubDecide,
  SchoolWallHubQuery,
  SchoolWallHubSubmit,
  SchoolWallHubWithdraw,
  SchoolWallSourceKey,
} from '@sistemazero/core/institutions'
import type { GatewayResult } from './invitation'
import type { SchoolInstitution } from './school'

// C4 (Sistema Zero Escola, S03): o mural da escola. Este serviço é a autoridade de agora (a
// matrícula ativa, a turma, o ano, a função e as turmas de quem dá aula, lidas no banco a cada
// pedido, com o vínculo da equipe conferido no Auth nas escritas) e o único que fala com o hub (o
// envio e a decisão) e com o Members (a fonte do jogo). Clínica e parceira continuam fechadas.

/** Um aluno com a matrícula ATIVA nesta escola e o perfil de agora (o autor que o mural alcança). */
export interface SchoolWallStudent {
  enrollmentId: string
  profileId: string
  classId: string
  className: string
  grade: InstitutionGrade
  fullName: string
}

/** O que o mural lê numa transação do espaço da escola (a política de linha filtra a escola). */
export interface SchoolWallTx {
  institution(): Promise<SchoolInstitution | null>
  /** As turmas em que a pessoa dá aula nesta escola (`class_teachers`). */
  teacherClassIds(userId: string): Promise<string[]>
  /** A matrícula ATIVA do perfil nesta escola, ou `null` (o perfil da família ainda não ligado). */
  wallStudentOfProfile(profileId: string): Promise<SchoolWallStudent | null>
  /**
   * Os alunos com a matrícula ATIVA e o perfil ligado, nas turmas ou nos anos pedidos (sem filtro:
   * a escola inteira), em ordem de nome. No máximo `SCHOOL_WALL_AUTHORS_MAX`.
   */
  wallStudents(filter: {
    classIds?: readonly string[]
    grades?: readonly InstitutionGrade[]
  }): Promise<SchoolWallStudent[]>
}

/** A borda até o hub e o Members (o consumidor HMAC `institutions`). */
export interface SchoolWallGateway {
  /** `POST /hub/internal/school-wall/submit`. */
  submitSchoolWall(input: SchoolWallHubSubmit): Promise<GatewayResult>
  /** `POST /hub/internal/school-wall/query`. */
  querySchoolWall(input: SchoolWallHubQuery): Promise<GatewayResult>
  /** `POST /hub/internal/school-wall/count` (revisão do C4: a conta exata do P1 e do P2). */
  countSchoolWall(input: SchoolWallHubCount): Promise<GatewayResult>
  /** `POST /hub/internal/school-wall/decide`. */
  decideSchoolWall(input: SchoolWallHubDecide): Promise<GatewayResult>
  /** `POST /hub/internal/school-wall/withdraw`. */
  withdrawSchoolWall(input: SchoolWallHubWithdraw): Promise<GatewayResult>
  /** `POST /members/internal/school-wall/sources`: a fonte de agora de cada jogo. */
  schoolWallSources(input: { items: SchoolWallSourceKey[] }): Promise<GatewayResult>
  /** `POST /members/internal/school-wall/download`: o que o BFF precisa para abrir o jogo. */
  schoolWallDownload(
    input: SchoolWallSourceKey & { revision: number; contentFingerprint: string },
  ): Promise<GatewayResult>
}

/** Uma recusa do mural com o status e o código de borda (a frase vai na resposta). */
export class SchoolWallError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message)
    this.name = 'SchoolWallError'
  }
}

export const SCHOOL_WALL_ERRORS = {
  closed: () =>
    new SchoolWallError(403, 'SCHOOL_WALL_CLOSED', 'O mural da escola não está aberto agora.'),
  paused: () =>
    new SchoolWallError(
      409,
      'SCHOOL_WALL_PAUSED',
      'O mural está pausado. Dá para ver e jogar, mas não publicar agora.',
    ),
  invalid: (message: string) => new SchoolWallError(400, 'SCHOOL_WALL_INVALID', message),
  notFound: () =>
    new SchoolWallError(
      404,
      'SCHOOL_WALL_POST_NOT_FOUND',
      'Este jogo não está no mural que você alcança.',
    ),
  changed: () =>
    new SchoolWallError(
      409,
      'SCHOOL_WALL_SOURCE_CHANGED',
      'O jogo mudou depois do envio. Mande de novo pela aula.',
    ),
  notPublishable: () =>
    new SchoolWallError(
      409,
      'SCHOOL_WALL_NOT_PUBLISHABLE',
      'Este jogo não vai para o mural: a aula não tem a vitrine ou o jogo não está guardado.',
    ),
  unavailable: () =>
    new SchoolWallError(
      503,
      'SCHOOL_WALL_UNAVAILABLE',
      'Não deu para abrir o mural da escola agora. Tente de novo.',
    ),
} as const
