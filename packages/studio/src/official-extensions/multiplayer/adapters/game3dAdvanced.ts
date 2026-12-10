/**
 * Jogo 3D Avançado (MP-37): adaptador fino sobre a base comum. A conciliação canônica guarda as
 * ligações por entidade e geração, a entrada, a privacidade e a deduplicação dos efeitos.
 *
 * Unidades e eixos: `GAME_3D_ADVANCED_PRESENTATION` (1 unidade = 1 bloco, y para cima, origem no
 * centro do mundo). Entrada real: a ação de movimento das regras com os eixos contínuos x e z (e o
 * pulo como pulso de um tick, quando as regras o pedem); as ações sem argumento são botões
 * (`GAME_3D_ADVANCED_BUTTON_KEYS`).
 */
import type { Game3dAdvancedRuntimeBridge } from '../adapter-runtime-contract'
import { simulatorControls } from '../simulator/rulesControls'
import { GAME_3D_ADVANCED_PRESENTATION } from './game3dAdvancedPresentation'
import { createReplicaAdapter } from './replicaAdapter'

export function createGame3dAdvancedAdapter(runtime: Game3dAdvancedRuntimeBridge) {
  return createReplicaAdapter(
    runtime,
    GAME_3D_ADVANCED_PRESENTATION,
    (rules) => simulatorControls(rules).movement,
  )
}
