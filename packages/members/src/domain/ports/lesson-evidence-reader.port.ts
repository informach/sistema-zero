import type { JourneyLevelSlug } from '@sistemazero/core/journey'
import type {
  LessonEvidenceFacts,
  LessonEvidenceLessonRow,
  LessonEvidenceTimelineRow,
} from '../lesson-sets/lesson-evidence'
import type { SkillFacts } from './learning-repository.port'

/**
 * A leitura das evidências de vários perfis (lote 18, seção 3.3). SÓ LEITURA: a implementação usa
 * apenas `select` e nunca devolve o projeto da criança, as regras dos objetivos nem as respostas do
 * quiz (seção 3.5). Sempre pelo PERFIL (`user_id` = o perfil no Kids).
 */
export interface LessonEvidenceReader {
  /** As aulas pedidas que existem, com o curso, a estrutura publicada e os quizzes ativos. */
  lessons(lessonIds: readonly string[]): Promise<LessonEvidenceLessonRow[]>
  /** Os fatos dos perfis nas aulas, até `until` (a navegação não tem corte). */
  facts(input: {
    profileIds: readonly string[]
    lessonIds: readonly string[]
    quizBlockIds: readonly string[]
    until: Date
  }): Promise<LessonEvidenceFacts>
  /**
   * Lote 19 (`timelineSince`): a linha do tempo de UM perfil nas aulas no ar do pedido, de `since`
   * até `until`. Três leituras (as verificações do projeto com o `bool_and` dos resultados, as
   * conclusões e o quiz dos blocos ativos), cada uma com os `limit + 1` mais novos: `cut` diz que
   * alguma passou do teto. Só a data, a aula, o tipo e o booleano saem do banco.
   */
  timeline(input: {
    profileId: string
    lessonIds: readonly string[]
    quizBlocks: readonly { blockId: string; lessonId: string }[]
    since: Date
    until: Date
    limit: number
  }): Promise<{ rows: LessonEvidenceTimelineRow[]; cut: boolean }>
  /**
   * Lote 19 (`skillsSince`): os fatos do Mapa de habilidades (`skillFactsInLessons`) de UM perfil,
   * só nas aulas pedidas, sem o filtro da conta e da audiência (quem decidiu o perfil e as aulas
   * foi o `institutions`).
   */
  skillFacts(input: {
    profileId: string
    lessonIds: readonly string[]
    since: Date
    until: Date
  }): Promise<SkillFacts>
}

/**
 * Lote 19 (`POST /members/internal/journey-levels`): o posto GANHO e guardado de cada perfil
 * (`kids_journey_earned`), só `select` pela PK. Perfil sem linha não volta. Nada é calculado nem
 * gravado (o `KidsJourneyProfilesService` não entra: ele pode gravar o posto ganho).
 */
export interface JourneyLevelsReader {
  levels(profileIds: readonly string[]): Promise<{ profileId: string; level: JourneyLevelSlug }[]>
}
