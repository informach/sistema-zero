import type { LearningPredictionContext } from '../../prediction-context'
import type { SceneAction } from '../actions'
import type { SceneRole } from '../cast'
import type { SceneModel } from '../catalog'
import type { GuiaLivre } from '../guia-livre/tipos'
import type { PistaMeta } from '../pistas'
import type { SceneQuestionDefinition } from '../questions'
import type { SceneReading } from '../readout'
import type { SceneState } from '../state'
import type { JeitoSceneId } from './ids'
import type { JeitoSceneAction, JeitoStates } from './index'

/** O `observe` do `state.ts`, passado pelo motor (importá-lo daqui fecharia um ciclo de módulos). */
export type JeitoObserva = (state: SceneState, id: string, label: string) => void

/**
 * ⭐ Tudo o que uma cena `jeito-*` declara, num lugar só (29/11/2026).
 *
 * As cenas antigas espalhavam cada cena por uns quinze registros (`SCENE_IDS`, `PORTS`, o `switch`
 * do motor, `SCENE_MODELS`, `SCENE_QUESTIONS`, `PISTA_DA_META`, `SCENE_ROLES`, a faixa, a frase…).
 * As do Meu Jeito chegam em paralelo, uma por aula, e cada registro desses virava conflito de merge.
 * Aqui a cena é UM objeto, no arquivo dela, e os registros do core leem `JEITO_CENAS`.
 *
 * ⚠️⚠️ O arquivo da cena só importa TIPOS dos módulos do core (e módulos folha como
 * `guia-livre/atelie-metas`): `actions.ts`, `state.ts` e `catalog.ts` importam o registro, e um valor
 * importado de volta fecharia um ciclo.
 * ⚠️ Métodos (e não propriedades com função): o TS os confere de forma bivariante, e é o que deixa
 * cada cena declarar o seu grupo de estado e as suas ações no registro comum.
 */
export interface JeitoCena<G extends keyof JeitoStates = keyof JeitoStates> {
  id: JeitoSceneId
  /** O grupo de estado da cena em `SceneState` (`jeitoFolhaQuadros`…). */
  grupo: G
  /** O mundo de fábrica do grupo. ⚠️ Vira FORMATO GRAVADO (`gruposComPadrao`): mudar muda sessões. */
  padrao: JeitoStates[G]
  /** A régua campo a campo do grupo (o `isSceneState` chama). */
  valida(valor: unknown): valor is JeitoStates[G]
  /** A cópia à mão do grupo (o `cloneScene` chama): array ou objeto aninhado sem cópia vaza. */
  clona(estado: JeitoStates[G]): JeitoStates[G]
  /** A ação vale NESTA cena? Só chega aqui ação com o prefixo `jeito-` (`isSceneAction`). */
  acao(valor: Record<string, unknown>): boolean
  /**
   * O motor da cena: muda `s` (já clonado, com a legenda zerada) e devolve `false` quando o gesto
   * não mudou nada (o `stepScene` devolve então o estado ANTERIOR, como `return previous`).
   */
  passo(s: SceneState, action: JeitoSceneAction, observe: JeitoObserva): boolean
  /** O caso do professor pode trazer esta ação? Sem a função, nenhuma (o caso não escolhe nada). */
  noCaso?(action: SceneAction): boolean
  /** O modelo do catálogo (`SCENE_MODELS`): título, instrução, metas com `pedido`, pistas. */
  modelo: Omit<SceneModel, 'predictionPreview'>
  /** A previsão e a pergunta final (`SCENE_QUESTIONS`). */
  perguntas: SceneQuestionDefinition
  /** A apresentação do assunto antes do palpite (`SCENE_PREDICTION_CONTEXTS`). */
  contexto: LearningPredictionContext
  /** A meta de cada degrau da escada de pistas (`PISTA_DA_META`). */
  pistas: readonly [PistaMeta, PistaMeta, PistaMeta]
  /** Os papéis do elenco que o PALCO desenha (`SCENE_ROLES`; o `scene-figures.test` confere). */
  papeis: readonly SceneRole[]
  /** A faixa: até três números, nunca a regra (`sceneReadout`). */
  leituras(state: SceneState): SceneReading[]
  /** A frase do estado quando não há legenda (`sceneSituation`). */
  situacao(state: SceneState): string
  /** As falas do Zappy na exploração livre (`GUIAS_LIVRES`). */
  guia: GuiaLivre
  /**
   * Os gestos da bancada com o NOME do botão da tela da criança: a lista do editor de ações do admin
   * (`TODAS`) e a varredura do DTO do members.
   */
  botoes: readonly { label: string; value: JeitoSceneAction }[]
  /** Os campos que distinguem ações irmãs do mesmo tipo (o `DISTINGUE` do editor do admin). */
  distingue: Readonly<Partial<Record<JeitoSceneAction['type'], readonly string[]>>>
}
