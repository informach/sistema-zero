import type { BehaviorArea } from '../../core/behaviorAreas'
import type { ProjectAreaFrame } from '../projectAreas'

export type { BehaviorArea } from '../../core/behaviorAreas'

/**
 * Definição enxuta de bloco Blockly compatível com Blockly.Blocks.defineBlocksWithJsonArray.
 *
 * ⚠️ NÃO existe campo `level` aqui: o nível do bloco tem fonte ÚNICA em
 * `blockly/blockLevels.ts` (`resolveBlockLevel`). O campo vestigial foi removido
 * na reforma 2D/3D (07/2026) — nada o lia e ele enganava como fonte dupla.
 */
export type StatementContext =
  | 'statement'
  | 'event-body'
  | 'user-gesture-body'
  | 'loop-body'
  | 'syntactic-loop-body'
  | 'function-body'
  | 'async-function-body'
  | 'constructor-body'
  | 'derived-constructor-body'
  | 'derived-method-body'
  | 'class-member'
  | 'draw-world'
  | 'draw-hud'
  | 'map-draw'
  | 'map-enter'
  | 'track-encounter'
  | 'path-builder'
  | 'menu-options'
  | 'cutscene-steps'
  | 'trainer-team'
  | 'g3k-mold-parts'
  /**
   * Corpo de um "Quando…" de jogo que o MOTOR dispara de dentro do laço que já está rodando
   * (a vida acabou, a contagem zerou, encostou no grupo, a moeda da fase): o jogo está rodando,
   * então o som pode começar, mas o corpo roda UMA vez por acontecimento. Não é `loop-body`:
   * criar recurso ("tocar a música") e ação pontual cabem, comando contínuo não. O espelho na
   * IR é o `eventBody` de `ir/lifecycle.ts`, que sempre tratou esses corpos como evento.
   */
  | 'game-event-body'
  /**
   * Corpo de "Regra da ação" do Multiplayer: só efeitos de regra do servidor cabem aqui, e o
   * conteúdo não vira código local (vai para `mp.rules.action`). Não entra nos contextos
   * comuns de corpo, para nenhum comando local encaixar numa regra.
   */
  | 'multiplayer-rule'

export interface BlockPlacement {
  root: readonly BehaviorArea[]
  nested: readonly StatementContext[]
  /** Contextos ancestrais que invalidam o bloco mesmo quando outro contexto permitido coincide. */
  forbiddenNested?: readonly StatementContext[]
  /** Contextos que invalidam apenas quando são o contêiner direto do bloco. */
  forbiddenDirectNested?: readonly StatementContext[]
  /** Exige que um dos contextos permitidos pertença ao contêiner direto. */
  directNested?: boolean
  role: 'declaration' | 'command' | 'event' | 'loop' | 'value'
  phase?: 'update' | 'periodic' | 'draw-world' | 'draw-hud'
}

/**
 * Vocabulário curto para declarar o posicionamento junto de catálogos grandes.
 * Cada preset é expandido pelo registro central; nenhum deles infere semântica
 * pelo nome do bloco.
 */
export type BlockPlacementPreset =
  | 'command'
  | 'advanced-command'
  | 'start-declaration'
  | 'mold-declaration'
  | 'mold-command'
  | 'mold-or-start-declaration'
  | 'mold-or-start-command'
  | 'event'
  | 'event-body'
  | 'user-gesture-command'
  | 'loop-update'
  | 'loop-periodic'
  | 'loop-draw-world'
  | 'loop-draw-hud'
  | 'loop-body'
  | 'loop-command'
  | 'runtime-command'
  | 'action-command'
  | 'legacy-start'
  | 'start-only-command'
  | 'resource-creator'
  | 'class-member'
  | 'switch-case'

export type BlockPlacementDeclaration = BlockPlacement | BlockPlacementPreset

export type BlockMigration =
  | 'keep'
  | 'unwrap-start'
  | 'unwrap-load'
  | 'remove-engine-boot'
  | 'lift-periodic-loop'

/** Como um bloco executa os statements encaixados em seus inputs de corpo. */
export type StatementBodyExecution =
  | 'structural'
  | 'sync-callback'
  | 'deferred-callback'
  | 'function'

/** Evento cujo corpo nasce diretamente de uma ativação transitória do navegador. */
export type UserGestureActivation = true | { field: string; equals: string }

/** Objeto `Event` realmente recebido pelo callback, com sua especialização disponível. */
export type EventObjectCapability = 'generic' | 'keyboard' | 'pointer'

interface BlockDefinitionBase {
  type: string
  message0?: string
  args0?: unknown[]
  message1?: string
  args1?: unknown[]
  message2?: string
  args2?: unknown[]
  message3?: string
  args3?: unknown[]
  message4?: string
  args4?: unknown[]
  message5?: string
  args5?: unknown[]
  colour?: string | number
  tooltip?: string
  helpUrl?: string
  inputsInline?: boolean
  /** Nome de um mutator registrado (ex.: argumentos variádicos em new/chamar método). */
  mutator?: string
  /** Extensões registradas a aplicar ao bloco. */
  extensions?: string[]
  /**
   * Quando `true`, o bloco é registrado no Blockly (para que workspaces salvos
   * que o contenham ainda carreguem) mas NÃO aparece na paleta da toolbox.
   * Usado para blocos legados substituídos por versões mais novas.
   */
  hidden?: boolean
  /** Limite léxico/temporal criado ao entrar nos corpos de statements do bloco. */
  bodyExecution?: StatementBodyExecution
  /** Contexto semântico adicional criado no corpo de statements do bloco. */
  bodyContext?: StatementContext
  /** Declara que o callback do corpo roda diretamente durante um gesto do usuário. */
  userGesture?: UserGestureActivation
  /** Declara que o callback recebe um parâmetro `event` do navegador. */
  eventObject?: EventObjectCapability
}

/** Moldura de área trazida por uma extensão (`sz_frame_<prefixo>_<área>`). */
export type ExtensionAreaFrameType = `sz_frame_${string}_${string}`

export type ProjectAreaBlockType = ProjectAreaFrame | ExtensionAreaFrameType

type ContentStatementCheck = 'HTMLNode' | 'CSSEntry' | 'CSSDecl' | 'KeyframeStep'

export type BlockDefinition = BlockDefinitionBase &
  (
    | {
        type: ProjectAreaBlockType
        previousStatement?: never
        nextStatement?: never
        output?: never
        placement?: never
        migration?: never
      }
    | {
        /**
         * Chapéu de extensão (`HatExtensionAreaSet`, os "Quando…" da Cena Viva): uma raiz como as
         * áreas, mas com os comandos encaixados EMBAIXO e sem nada em cima.
         */
        type: ExtensionAreaFrameType
        previousStatement?: never
        nextStatement: string | string[]
        output?: never
        placement?: never
        migration?: never
      }
    | {
        previousStatement: ContentStatementCheck
        nextStatement: ContentStatementCheck
        output?: never
        placement?: never
        migration?: never
      }
    | {
        output: string | null
        previousStatement?: never
        nextStatement?: never
        /** Valores dependentes de contexto, como dados de evento, declaram onde cabem. */
        placement?: BlockPlacementDeclaration
        migration?: never
      }
    | {
        /** Contrato semântico obrigatório para todo bloco executável de comportamento. */
        placement: BlockPlacementDeclaration
        previousStatement?: string | string[] | null
        nextStatement?: string | string[] | null
        output?: never
        /** Regra explícita de compatibilidade; ausente significa `keep`. */
        migration?: BlockMigration
      }
  )
