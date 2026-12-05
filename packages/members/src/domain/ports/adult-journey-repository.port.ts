import type {
  AdultCourseMilestone,
  AdultCreatorCapability,
  AdultJourneyPolicy,
} from '@sistemazero/core/journey'

export interface AdultJourneyPolicyRecord {
  version: number
  policy: AdultJourneyPolicy
}
export interface AdultJourneyRepository {
  getPolicy(): Promise<AdultJourneyPolicyRecord | null>
  /**
   * Jornada única (J5c): com uma conversão do histórico aplicada, a Jornada adulta cita os cursos
   * canônicos da Jornada compartilhada (antes dela, só as cópias adultas).
   */
  isCurriculumCanonical(): Promise<boolean>
  /**
   * Jornada única (J6): quantos adultos têm conquistas na Jornada (ferramentas congeladas, piso
   * alcançado ou curso liberado). O impacto da publicação no Admin.
   */
  countJourneyAdults(): Promise<number>
  savePolicy(
    policy: AdultJourneyPolicy,
    expectedVersion: number,
    now: Date,
  ): Promise<AdultJourneyPolicyRecord | null>
  /**
   * Insere a política só se não existir nenhuma (sob advisory lock próprio + insert-if-absent);
   * devolve `null` quando já havia política. Nunca atualiza uma existente.
   */
  insertPolicyIfAbsent(
    policy: AdultJourneyPolicy,
    now: Date,
  ): Promise<AdultJourneyPolicyRecord | null>
  listMilestones(userId: string): Promise<AdultCourseMilestone[]>
  /** Os marcos de VÁRIAS pessoas numa consulta só (a etapa nas listas: ranking, Mural, Clube). */
  listMilestonesForUsers(userIds: readonly string[]): Promise<Map<string, AdultCourseMilestone[]>>
  listGranted(userId: string): Promise<AdultCreatorCapability[]>
  listCourseGrants(userId: string): Promise<string[]>
  /** O piso gravado (a posição mais alta já alcançada); `null` sem registro. */
  getReached(userId: string): Promise<number | null>
  /** Os pisos de VÁRIAS pessoas numa consulta só (só leitura, para as listas). */
  listReachedForUsers(userIds: readonly string[]): Promise<Map<string, number>>
  /**
   * Congela as capacidades novas e sobe o piso da posição (`reachedPosition`, monotônico: nunca
   * desce) na MESMA transação, sob a versão da política em que foram calculados. Versão mudou ou
   * conta em exclusão → `false` e nada é gravado.
   */
  freezeGranted(
    userId: string,
    version: number,
    capabilities: readonly AdultCreatorCapability[],
    now: Date,
    reachedPosition?: number | null,
    courseIds?: readonly string[],
  ): Promise<boolean>
}
