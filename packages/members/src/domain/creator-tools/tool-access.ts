import type { AgeBand } from '@sistemazero/core/age-bands'
import type { CreatorCapability } from '@sistemazero/core/creator-tools'

/** Trilhas por faixa (T8): a política de ferramentas de cada faixa (sem linha = padrão do core). */
export interface ToolPolicyRepository {
  policy(): Promise<Map<AgeBand, CreatorCapability[]>>
  entries(): Promise<
    readonly { band: AgeBand; capabilities: readonly CreatorCapability[]; revision: string }[]
  >
  history(
    band: AgeBand,
  ): Promise<
    readonly { capabilities: readonly CreatorCapability[]; actorId: string; revision: string }[]
  >
  save(
    band: AgeBand,
    capabilities: readonly CreatorCapability[],
    actorId: string,
    expectedRevision: string | null,
  ): Promise<{ capabilities: readonly CreatorCapability[]; revision: string }>
}

/** O que a criança já tem fora da faixa de agora. */
export interface LearnerToolsRepository {
  /**
   * O que a faixa da idade já liberou (guardado), só o que foi guardado até a faixa da idade de
   * agora (`ageBand`), pela ordem das `AGE_BANDS`; nada sem ela. A régua na leitura protege da linha
   * gravada por uma faixa acima (a turma, por um members antigo): ela nunca libera nada. O que a idade
   * deu nunca sai, porque a idade só cresce.
   */
  retained(profileId: string, ageBand: AgeBand | null): Promise<CreatorCapability[]>
  /**
   * Guarda o que a faixa liberou (só acrescenta). Nunca grava para perfil apagado ou cercado para
   * apagar.
   */
  retain(
    profileId: string,
    band: AgeBand,
    capabilities: readonly CreatorCapability[],
  ): Promise<void>
  /**
   * O que a Jornada do Criador concedeu, congelado na migração `0300_legacy_journey_tools`
   * (`learner_legacy_journey_capabilities`): a Jornada viva não libera mais nada.
   */
  legacyJourney(profileId: string): Promise<CreatorCapability[]>
  /**
   * Lote FA: o que a Jornada adulta tinha dado à conta (`adult_journey_grants`). Nenhuma leitura
   * grava mais ali: é o "já ganho" do adulto, que nunca é retirado.
   */
  adultGranted(userId: string): Promise<CreatorCapability[]>
}

/**
 * Lote FA: o portão das ferramentas do adulto (a faixa Realizador ∪ o que a conta já tinha
 * ganhado). Recusa com 403 a ferramenta que o adulto não tem. Equipe segue a mesma política.
 */
export interface AdultToolGate {
  assert(userId: string, capability: CreatorCapability, privileged?: boolean): Promise<void>
}
