import type { SceneState } from '../state'
import {
  CENA_JEITO_APARENCIA_REGRA,
  type JeitoAparenciaRegraAction,
  type SceneJeitoAparenciaRegra,
} from './aparencia-regra'
import { GUIA_JEITO_APARENCIA_REGRA } from './aparencia-regra-guia'
import { CENA_JEITO_CAMADAS, type JeitoCamadasAction, type SceneJeitoCamadas } from './camadas'
import { GUIA_JEITO_CAMADAS } from './camadas-guia'
import {
  CENA_JEITO_FOLHA_QUADROS,
  type JeitoFolhaQuadrosAction,
  type SceneJeitoFolhaQuadros,
} from './folha-quadros'
import { GUIA_JEITO_FOLHA_QUADROS } from './folha-quadros-guia'
import { isJeitoSceneId, JEITO_SCENE_IDS, type JeitoSceneId } from './ids'
import {
  CENA_JEITO_PEDRAS_ANIMADAS,
  type JeitoPedrasAnimadasAction,
  type SceneJeitoPedrasAnimadas,
} from './pedras-animadas'
import { GUIA_JEITO_PEDRAS_ANIMADAS } from './pedras-animadas-guia'
import {
  CENA_JEITO_PIXEL_GRADE,
  type JeitoPixelGradeAction,
  type SceneJeitoPixelGrade,
} from './pixel-grade'
import { GUIA_JEITO_PIXEL_GRADE } from './pixel-grade-guia'
import { CENA_JEITO_QUADROS, type JeitoQuadrosAction, type SceneJeitoQuadros } from './quadros'
import { GUIA_JEITO_QUADROS } from './quadros-guia'
import type { JeitoCena, JeitoObserva } from './tipos'
import {
  CENA_JEITO_VERSAO_PUBLICADA,
  type JeitoVersaoPublicadaAction,
  type SceneJeitoVersaoPublicada,
} from './versao-publicada'
import { GUIA_JEITO_VERSAO_PUBLICADA } from './versao-publicada-guia'
import {
  CENA_JEITO_VETOR_FORMAS,
  type JeitoVetorFormasAction,
  type SceneJeitoVetorFormas,
} from './vetor-formas'
import { GUIA_JEITO_VETOR_FORMAS } from './vetor-formas-guia'

/**
 * ⭐⭐ O REGISTRO das cenas de O Jogo do Meu Jeito reescrito (29/11/2026).
 *
 * Cada cena `jeito-*` mora num arquivo próprio desta pasta e declara TUDO num objeto `JeitoCena`
 * (`tipos.ts`): o grupo de estado, o motor, o catálogo, as perguntas, as pistas, a faixa, a frase,
 * as falas do Zappy e os botões. Os registros antigos do core (`SCENE_IDS`, `PORTS`, `SCENE_MODELS`,
 * `SCENE_QUESTIONS`, `SCENE_PREDICTION_CONTEXTS`, `PISTA_DA_META`, `SCENE_ROLES`,
 * `SCENE_FIXED_CENARIOS`, `GUIAS_LIVRES`, `isSceneAction`, `stepScene`, `sceneReadout`,
 * `sceneSituation`, `isSceneSetup`, `gruposComPadrao`, `initialScene`, `cloneScene`, `isSceneState`)
 * leem DAQUI, cada um numa linha só, que não muda mais.
 *
 * ── Receita da cena nova ────────────────────────────────────────────────────────────────────────
 * 1. `ids.ts`: o id no fim de `JEITO_SCENE_IDS`.
 * 2. `jeito/<nome>.ts`: o grupo de estado (tipo + padrão + `valida` + `clona`), as ações (prefixo
 *    próprio, como `jeito-folha-`), o motor (`passo`, com as metas pela régua "a meta só cai quando
 *    a criança VIU"), o modelo, as perguntas, o contexto, as pistas, os papéis, a faixa, a frase, os
 *    botões e o `distingue`. Copie `folha-quadros.ts`.
 * 3. `jeito/<nome>-guia.ts`: as falas do Zappy (copie `folha-quadros-guia.ts`).
 * 4. AQUI, uma linha em cada lista marcada com ⭐: `JeitoStates`, `JeitoSceneAction`, `JEITO_CENAS`
 *    (e o `export *` do arquivo novo).
 * 5. Fora do core: o DTO das ações no members (`learning.dtos.ts`, lista marcada), a tela no
 *    member-shell (`scene-jeito.tsx`, `scene-livre/jeito.ts`, `scene-jeito-amostras.ts`), e os
 *    testes (caminhos em `tests/fixtures/caminhos-livres/jeito.ts`, a tabela `CENAS` do
 *    `pedidos-no-motor.test.ts`, um `livre-jeito-<nome>.test.ts`). O editor de ações do admin lê os
 *    `botoes` daqui e não muda.
 * 6. As cenas de previsão do quiz: `jeito/previsoes.ts` e o registro `quiz-jeito-scene.tsx` do
 *    member-shell.
 */

// ⭐ Um grupo de estado por cena (o nome vira chave de `SceneState` e formato gravado).
export interface JeitoStates {
  jeitoFolhaQuadros: SceneJeitoFolhaQuadros
  jeitoAparenciaRegra: SceneJeitoAparenciaRegra
  jeitoVersaoPublicada: SceneJeitoVersaoPublicada
  jeitoPixelGrade: SceneJeitoPixelGrade
  jeitoQuadros: SceneJeitoQuadros
  jeitoPedrasAnimadas: SceneJeitoPedrasAnimadas
  jeitoVetorFormas: SceneJeitoVetorFormas
  jeitoCamadas: SceneJeitoCamadas
}

// ⭐ As ações de todas as cenas `jeito-*`.
export type JeitoSceneAction =
  | JeitoFolhaQuadrosAction
  | JeitoAparenciaRegraAction
  | JeitoVersaoPublicadaAction
  | JeitoPixelGradeAction
  | JeitoQuadrosAction
  | JeitoPedrasAnimadasAction
  | JeitoVetorFormasAction
  | JeitoCamadasAction

// ⭐ Uma linha por cena.
export const JEITO_CENAS: Readonly<Record<JeitoSceneId, JeitoCena>> = {
  'jeito-folha-quadros': { ...CENA_JEITO_FOLHA_QUADROS, guia: GUIA_JEITO_FOLHA_QUADROS },
  'jeito-aparencia-regra': { ...CENA_JEITO_APARENCIA_REGRA, guia: GUIA_JEITO_APARENCIA_REGRA },
  'jeito-versao-publicada': { ...CENA_JEITO_VERSAO_PUBLICADA, guia: GUIA_JEITO_VERSAO_PUBLICADA },
  'jeito-pixel-grade': { ...CENA_JEITO_PIXEL_GRADE, guia: GUIA_JEITO_PIXEL_GRADE },
  'jeito-quadros': { ...CENA_JEITO_QUADROS, guia: GUIA_JEITO_QUADROS },
  'jeito-pedras-animadas': { ...CENA_JEITO_PEDRAS_ANIMADAS, guia: GUIA_JEITO_PEDRAS_ANIMADAS },
  'jeito-vetor-formas': { ...CENA_JEITO_VETOR_FORMAS, guia: GUIA_JEITO_VETOR_FORMAS },
  'jeito-camadas': { ...CENA_JEITO_CAMADAS, guia: GUIA_JEITO_CAMADAS },
}

export * from './aparencia-regra'
export * from './aparencia-regra-guia'
export * from './camadas'
export * from './camadas-guia'
export * from './folha-quadros'
export * from './folha-quadros-guia'
export * from './ids'
export * from './partida-nave'
export * from './pedras-animadas'
export * from './pedras-animadas-guia'
export * from './pixel-grade'
export * from './pixel-grade-guia'
export * from './quadros'
export * from './quadros-guia'
export type { JeitoCena, JeitoObserva } from './tipos'
export * from './versao-publicada'
export * from './versao-publicada-guia'
export * from './vetor-formas'
export * from './vetor-formas-guia'

/** As cenas na ordem de `JEITO_SCENE_IDS`. */
const cenas = () => JEITO_SCENE_IDS.map((id) => JEITO_CENAS[id])

/** Um registro do core indexado pelas cenas `jeito-*` (o `...` de cada `Record<SceneId, …>`). */
export function porCenaDoJeito<T>(valor: (cena: JeitoCena) => T): Record<JeitoSceneId, T> {
  return Object.fromEntries(cenas().map((c) => [c.id, valor(c)])) as Record<JeitoSceneId, T>
}

/** A ação tem o prefixo das cenas do Meu Jeito? (as de outra cena nunca começam com `jeito-`) */
export function isJeitoActionType(type: unknown): boolean {
  return typeof type === 'string' && type.startsWith('jeito-')
}

/** A ação `jeito-*` vale nesta cena? (`isSceneAction`) */
export function isJeitoAction(valor: Record<string, unknown>, scene: string): boolean {
  return isJeitoSceneId(scene) && JEITO_CENAS[scene].acao(valor)
}

/** O passo do motor da cena (`stepScene`); `false` quando o gesto não mudou nada. */
export function stepJeito(
  scene: JeitoSceneId,
  s: SceneState,
  action: JeitoSceneAction,
  observe: JeitoObserva,
): boolean {
  return JEITO_CENAS[scene].passo(s, action, observe)
}

/** Os grupos com o padrão de fábrica (`gruposComPadrao`). */
export function jeitoGruposComPadrao(): (readonly [keyof JeitoStates, unknown])[] {
  return cenas().map((c) => [c.grupo, c.padrao] as const)
}

/** O mundo de fábrica de todos os grupos (`initialScene`), cada um copiado. */
export function jeitoEstadosIniciais(): JeitoStates {
  return Object.fromEntries(
    cenas().map((c) => [c.grupo, c.clona(c.padrao)]),
  ) as unknown as JeitoStates
}

/** A cópia à mão de todos os grupos (`cloneScene`). */
export function jeitoClonarEstados(state: JeitoStates): JeitoStates {
  return Object.fromEntries(
    cenas().map((c) => [c.grupo, c.clona(state[c.grupo])]),
  ) as unknown as JeitoStates
}

/** Todos os grupos válidos (`isSceneState`). */
export function jeitoEstadosValidos(value: Record<string, unknown>): boolean {
  return cenas().every((c) => c.valida(value[c.grupo]))
}
