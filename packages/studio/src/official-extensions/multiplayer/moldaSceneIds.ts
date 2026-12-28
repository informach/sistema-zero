/**
 * Os nomes do cenário do Molda nas regras da partida (MP-36), SEM o índice do Core: a apresentação
 * vai ao editor e à prévia. Quem monta as regras é `moldaScene.ts`.
 */

/** O prefixo das definições do cenário nas regras compiladas. */
export const MOLDA_SCENE_PREFIX = 'cenario-molda-'

/** A definição é do cenário do Molda (o jogo o desenha; a apresentação não cria réplica dele). */
export function isMoldaSceneDefinition(definitionId: unknown): boolean {
  return typeof definitionId === 'string' && definitionId.startsWith(MOLDA_SCENE_PREFIX)
}
