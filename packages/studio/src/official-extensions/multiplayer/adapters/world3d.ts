/**
 * Mundo 3D (MP-38): adaptador fino sobre a base comum. A conciliação canônica guarda as ligações
 * por entidade e geração, a entrada, a privacidade e a deduplicação dos efeitos.
 *
 * Unidades e eixos: `WORLD_3D_PRESENTATION` (1 unidade = 1 metro do mundo, y para cima, origem no
 * centro do terreno). Entrada real: a ação de movimento das regras com os eixos contínuos x e z (e
 * o pulo como pulso de um tick); as ações sem argumento são as ferramentas pessoais (E) e os botões
 * (`WORLD_3D_BUTTON_KEYS`). O mapa publicado chega nas regras (`withWorld3dMap`) e a ponte confere a
 * revisão dele.
 */
import type { World3dRuntimeBridge } from '../adapter-runtime-contract'
import { simulatorControls } from '../simulator/rulesControls'
import { createReplicaAdapter } from './replicaAdapter'
import { WORLD_3D_PRESENTATION } from './world3dPresentation'

export function createWorld3dAdapter(runtime: World3dRuntimeBridge) {
  return createReplicaAdapter(
    runtime,
    WORLD_3D_PRESENTATION,
    (rules) => simulatorControls(rules).movement,
  )
}
