import { BEHAVIOR_AREA_LABELS, type ProjectAreaKind } from '../core/behaviorAreas'
import type {
  BlockDefinition,
  BlockMigration,
  BlockPlacement,
  BlockPlacementDeclaration,
  BlockPlacementPreset,
  EventObjectCapability,
  StatementBodyExecution,
  StatementContext,
  UserGestureActivation,
} from './blocks/types'
import { EXTENSION_AREA_FRAME_TYPES } from './extensionAreas'
import { PROJECT_AREA_BY_FRAME, PROJECT_AREA_FRAME_TYPES } from './projectAreas'

export type { ProjectAreaKind } from '../core/behaviorAreas'
export type { BlockMigration } from './blocks/types'
export {
  FRAME_APPEARANCE,
  FRAME_EVENTS,
  FRAME_LOOPS,
  FRAME_MOLDS,
  FRAME_START,
  FRAME_STRUCTURE,
} from './projectAreas'
export { BEHAVIOR_AREA_LABELS }

export interface BlockContract {
  type: string
  domain: 'frame' | 'html' | 'css' | 'behavior' | 'value'
  placement?: BlockPlacement
  bodyExecution: StatementBodyExecution
  bodyContext?: StatementContext
  userGesture?: UserGestureActivation
  eventObject?: EventObjectCapability
  migration: BlockMigration
}

/** Eventos e loops de motor sempre entram por callback, mesmo sem anotação local. */
export function effectiveBodyExecution(
  contract: BlockContract | undefined,
): StatementBodyExecution {
  const role = contract?.placement?.role
  if (role === 'event' || role === 'loop') return 'deferred-callback'
  return contract?.bodyExecution ?? 'structural'
}

/** Avalia a ativação declarada sem depender de nomes de blocos. */
export function contractProvidesUserGesture(
  contract: BlockContract | undefined,
  fieldValue: (name: string) => unknown = () => undefined,
): boolean {
  const activation = contract?.userGesture
  if (activation === true) return true
  return Boolean(activation && fieldValue(activation.field) === activation.equals)
}

/** Retorna a especialização do objeto `Event` entregue ao corpo do bloco. */
export function contractEventObjectCapability(
  contract: BlockContract | undefined,
): EventObjectCapability | undefined {
  return contract?.eventObject
}

/**
 * Posicionamentos explícitos reutilizados pelas categorias oficiais. Manter
 * estes objetos aqui evita que cada extensão invente uma variação incompatível
 * do mesmo contrato pedagógico.
 */
export const START_ONLY_COMMAND_PLACEMENT: BlockPlacement = Object.freeze({
  root: ['start'] as const,
  nested: [] as const,
  role: 'command',
})

export const START_ONLY_DECLARATION_PLACEMENT: BlockPlacement = Object.freeze({
  root: ['start'] as const,
  nested: [] as const,
  role: 'declaration',
})

/**
 * Declara um MOLDE: uma receita que existe sem fazer nada por si só (classe,
 * figura, tipo de inimigo, aparência ou efeito). Vive somente em
 * 🧩 Meus moldes, que gera antes do ⚙️ Ao iniciar dentro do mesmo envelope de
 * partida — o corpo só roda quando alguém usa a receita.
 *
 * ⚠️ Função e variável NÃO usam este preset: elas servem tanto de molde quanto
 * de agrupamento de um trecho do início, então cabem nas duas áreas.
 */
export const MOLD_DECLARATION_PLACEMENT: BlockPlacement = Object.freeze({
  root: ['molds'] as const,
  nested: [] as const,
  role: 'declaration',
})

/**
 * Cabe nas duas áreas: é molde reutilizável OU agrupamento do início.
 *
 * ⚠️ `start` vem PRIMEIRO de propósito: `areaForBlockType` lê `root[0]` como a
 * área canônica, e é ela que a migração de estado salvo usa para decidir o que
 * mover. Com `start` na frente, uma função que a criança deixou no Ao iniciar
 * fica exatamente onde está.
 */
export const MOLD_OR_START_DECLARATION_PLACEMENT: BlockPlacement = Object.freeze({
  root: ['start', 'molds'] as const,
  nested: [] as const,
  role: 'declaration',
})

/**
 * Recursos podem nascer no início, em eventos ou em funções, mas não diretamente
 * no corpo executado a cada quadro. O schema mantém a mesma regra em profundidade.
 */
export const RESOURCE_CREATOR_PLACEMENT: BlockPlacement = Object.freeze({
  root: ['start'] as const,
  nested: [
    'statement',
    'event-body',
    'function-body',
    'async-function-body',
    'derived-constructor-body',
    'derived-method-body',
  ] as const,
  forbiddenNested: ['loop-body'] as const,
  role: 'command',
})

export const EVENT_ROOT_PLACEMENT: BlockPlacement = Object.freeze({
  root: ['events'] as const,
  nested: [
    'function-body',
    'async-function-body',
    'constructor-body',
    'derived-constructor-body',
    'derived-method-body',
  ] as const,
  forbiddenNested: ['loop-body'] as const,
  role: 'event',
})

export const EVENT_BODY_COMMAND_PLACEMENT: BlockPlacement = Object.freeze({
  root: [] as const,
  nested: ['event-body'] as const,
  role: 'command',
})

/**
 * A entrada em tela cheia exige ativação transitória do navegador. Uma função
 * nomeada não prova que sua chamada veio de um gesto, portanto só o corpo do
 * próprio evento libera o comando.
 */
export const USER_GESTURE_COMMAND_PLACEMENT: BlockPlacement = Object.freeze({
  root: [] as const,
  nested: ['user-gesture-body'] as const,
  role: 'command',
})

/**
 * Um passo de simulação pode ser reutilizado por uma função, mas não deve ser
 * executado uma única vez na raiz ou no corpo direto de um evento/construtor.
 * Um loop aninhado continua sendo um contexto contínuo válido, mesmo quando o
 * loop foi disparado por um desses contêineres.
 */
export const LOOP_COMMAND_PLACEMENT: BlockPlacement = Object.freeze({
  root: [] as const,
  nested: ['loop-body', 'function-body', 'async-function-body', 'derived-method-body'] as const,
  forbiddenDirectNested: ['event-body', 'constructor-body'] as const,
  role: 'command',
})

export const RUNTIME_COMMAND_PLACEMENT: BlockPlacement = Object.freeze({
  root: [] as const,
  nested: [
    'event-body',
    'user-gesture-body',
    'loop-body',
    'syntactic-loop-body',
    'function-body',
    'async-function-body',
    'derived-method-body',
  ] as const,
  role: 'command',
})

/** Comando pontual que precisa responder a um evento ou ser chamado por uma função. */
export const ACTION_COMMAND_PLACEMENT: BlockPlacement = Object.freeze({
  root: [] as const,
  nested: [
    'event-body',
    'user-gesture-body',
    'function-body',
    'async-function-body',
    'derived-method-body',
  ] as const,
  forbiddenNested: ['loop-body', 'syntactic-loop-body'] as const,
  role: 'command',
})

export const PROJECT_AREA_TYPES = new Set<string>([
  ...PROJECT_AREA_FRAME_TYPES,
  ...EXTENSION_AREA_FRAME_TYPES,
])

export function isProjectAreaType(type: string): boolean {
  return PROJECT_AREA_TYPES.has(type)
}

export const BODY_CONTEXTS: readonly StatementContext[] = [
  'statement',
  'event-body',
  'user-gesture-body',
  'loop-body',
  'syntactic-loop-body',
  'function-body',
  'async-function-body',
  'constructor-body',
  'derived-constructor-body',
  'derived-method-body',
  'draw-world',
  'draw-hud',
  'map-draw',
  'map-enter',
  'track-encounter',
  'path-builder',
  'menu-options',
  'cutscene-steps',
  'trainer-team',
  'g3k-mold-parts',
  'game-event-body',
]

/**
 * Código bruto é opaco: a área escolhida pelo projeto é parte da sua semântica,
 * então ele cabe em TODAS as raízes — inclusive 🧩 Meus moldes, onde um trecho
 * de definição que a Ponte não soube reconhecer precisa poder ficar.
 * `isLifecycleRootAllowed` diz o mesmo no IR; as duas travas têm que concordar.
 */
export const ADVANCED_COMMAND_PLACEMENT: BlockPlacement = Object.freeze({
  root: ['start', 'events', 'loops', 'molds'] as const,
  nested: BODY_CONTEXTS,
  role: 'command',
})

/**
 * Comando que TAMBÉM cabe em 🧩 Meus moldes: hoje só criar variável/constante.
 *
 * ⭐ É o que torna possível a única receita de conserto que a criança tem quando
 * um molde precisa de um número ajustável ("mova a variável para cima"). Sem
 * isto, a migração que sobe a dependência junto do molde gera um estado que o
 * Blockly RECUSA ao carregar, e o projeto simplesmente não abre.
 *
 * ⚠️ Mantém os mesmos contextos aninhados de `command`: criar variável dentro de
 * um evento, laço ou função continua valendo.
 */
/**
 * Raiz na área de MOLDES, mas pode aparecer aninhado num corpo.
 *
 * ⚠️ Não é o mesmo que `mold-declaration`. Existe para a configuração que
 * DESCREVE a coisa (o inimigo que "também é" atirador, o ajuste da cadência) e
 * que, além de preparar, é usada no meio da partida para escalar dificuldade:
 * o chefão que fica furioso na metade da vida põe esses blocos dentro do
 * "Quando um inimigo do tipo ... levar dano".
 *
 * ⚠️ O espelho na IR é `MOLD_NESTABLE_STATEMENT_TYPES` (`ir/lifecycle.ts`), um
 * conjunto IRMÃO de `MOLD_ONLY_STATEMENT_TYPES` — e não uma frouxidão dele: o
 * invariante "molde só acontece na preparação, nunca aninhado" continua valendo
 * para quem está no MOLD_ONLY.
 */
export const MOLD_COMMAND_PLACEMENT: BlockPlacement = Object.freeze({
  root: ['start', 'molds'] as const,
  nested: BODY_CONTEXTS,
  role: 'command',
})

const MOLD_OR_START_COMMAND_PLACEMENT: BlockPlacement = Object.freeze({
  root: ['start', 'molds'] as const,
  nested: BODY_CONTEXTS,
  role: 'command',
})

const PLACEMENT_PRESETS: Readonly<Record<BlockPlacementPreset, BlockPlacement>> = Object.freeze({
  command: Object.freeze({ root: ['start'] as const, nested: BODY_CONTEXTS, role: 'command' }),
  'mold-or-start-command': MOLD_OR_START_COMMAND_PLACEMENT,
  'advanced-command': ADVANCED_COMMAND_PLACEMENT,
  'start-declaration': START_ONLY_DECLARATION_PLACEMENT,
  'mold-declaration': MOLD_DECLARATION_PLACEMENT,
  'mold-command': MOLD_COMMAND_PLACEMENT,
  'mold-or-start-declaration': MOLD_OR_START_DECLARATION_PLACEMENT,
  event: EVENT_ROOT_PLACEMENT,
  'event-body': EVENT_BODY_COMMAND_PLACEMENT,
  'user-gesture-command': USER_GESTURE_COMMAND_PLACEMENT,
  'loop-update': Object.freeze({
    root: ['loops'] as const,
    nested: [] as const,
    role: 'loop',
    phase: 'update',
  }),
  'loop-periodic': Object.freeze({
    root: ['loops'] as const,
    nested: [] as const,
    role: 'loop',
    phase: 'periodic',
  }),
  'loop-draw-world': Object.freeze({
    root: ['loops'] as const,
    nested: [] as const,
    role: 'loop',
    phase: 'draw-world',
  }),
  'loop-draw-hud': Object.freeze({
    root: ['loops'] as const,
    nested: [] as const,
    role: 'loop',
    phase: 'draw-hud',
  }),
  'loop-body': Object.freeze({
    root: [] as const,
    nested: ['loop-body'] as const,
    role: 'loop',
    phase: 'update',
  }),
  'loop-command': LOOP_COMMAND_PLACEMENT,
  'runtime-command': RUNTIME_COMMAND_PLACEMENT,
  'action-command': ACTION_COMMAND_PLACEMENT,
  'legacy-start': Object.freeze({
    root: ['start'] as const,
    nested: [] as const,
    role: 'event',
  }),
  'start-only-command': START_ONLY_COMMAND_PLACEMENT,
  'resource-creator': RESOURCE_CREATOR_PLACEMENT,
  'class-member': Object.freeze({
    root: [] as const,
    nested: ['class-member'] as const,
    role: 'declaration',
  }),
  'switch-case': Object.freeze({
    root: [] as const,
    nested: ['statement'] as const,
    role: 'command',
  }),
})

function resolvePlacement(declaration: BlockPlacementDeclaration): BlockPlacement {
  if (typeof declaration !== 'string') return declaration
  const placement = PLACEMENT_PRESETS[declaration]
  if (!placement) throw new Error(`Preset de posicionamento desconhecido: ${declaration}`)
  return placement
}

const CHECK_BY_CONTEXT: Readonly<Record<StatementContext, string>> = {
  statement: 'JSStmt',
  'event-body': 'JSEventStmt',
  'user-gesture-body': 'JSUserGestureStmt',
  'loop-body': 'JSLoopStmt',
  'syntactic-loop-body': 'JSSyntacticLoopStmt',
  'function-body': 'JSFunctionStmt',
  'async-function-body': 'JSAsyncStmt',
  'constructor-body': 'JSConstructorStmt',
  'derived-constructor-body': 'JSDerivedConstructorStmt',
  'derived-method-body': 'JSDerivedMethodStmt',
  'class-member': 'ClassMember',
  'draw-world': 'JSStmt',
  'draw-hud': 'JSStmt',
  'map-draw': 'JSStmt',
  'map-enter': 'JSStmt',
  'track-encounter': 'JSStmt',
  'path-builder': 'JSStmt',
  'menu-options': 'JSStmt',
  'cutscene-steps': 'JSStmt',
  'trainer-team': 'JSStmt',
  'g3k-mold-parts': 'JSStmt',
  'game-event-body': 'JSStmt',
  'multiplayer-rule': 'MPRuleStmt',
}

export const NESTED_STATEMENT_CHECKS = [
  ...new Set(BODY_CONTEXTS.map((context) => CHECK_BY_CONTEXT[context])),
]

function statementChecks(placement: BlockPlacement): string[] {
  const checks = new Set<string>()
  if (placement.root.includes('molds')) checks.add('JSMoldRoot')
  if (placement.root.includes('start')) checks.add('JSStartRoot')
  if (placement.root.includes('events')) checks.add('JSEventRoot')
  if (placement.root.includes('loops')) checks.add('JSLoopRoot')
  for (const context of placement.nested) checks.add(CHECK_BY_CONTEXT[context])
  return [...checks]
}

function materializeStatementInputs(definition: BlockDefinition): BlockDefinition {
  const rewrite = (args: unknown[] | undefined): unknown[] | undefined =>
    args?.map((arg) => {
      if (typeof arg !== 'object' || arg === null) return arg
      const input = arg as { type?: unknown; check?: unknown }
      if (
        input.type !== 'input_statement' ||
        (input.check !== undefined && input.check !== 'JSStmt')
      ) {
        return arg
      }
      return { ...input, check: NESTED_STATEMENT_CHECKS }
    })

  return {
    ...definition,
    ...(definition.args0 ? { args0: rewrite(definition.args0) } : {}),
    ...(definition.args1 ? { args1: rewrite(definition.args1) } : {}),
    ...(definition.args2 ? { args2: rewrite(definition.args2) } : {}),
    ...(definition.args3 ? { args3: rewrite(definition.args3) } : {}),
    ...(definition.args4 ? { args4: rewrite(definition.args4) } : {}),
    ...(definition.args5 ? { args5: rewrite(definition.args5) } : {}),
  }
}

export function inferBlockContract(definition: BlockDefinition): BlockContract {
  const { type } = definition
  const bodyExecution = definition.bodyExecution ?? 'structural'
  const bodyContext = definition.bodyContext
  const userGesture = definition.userGesture
  const eventObject = definition.eventObject
  if (PROJECT_AREA_TYPES.has(type)) {
    return {
      type,
      domain: 'frame',
      bodyExecution,
      bodyContext,
      userGesture,
      eventObject,
      migration: 'keep',
    }
  }

  const previous = definition.previousStatement
  const previousChecks = Array.isArray(previous) ? previous : previous ? [previous] : []
  if (previousChecks.includes('HTMLNode')) {
    return {
      type,
      domain: 'html',
      bodyExecution,
      bodyContext,
      userGesture,
      eventObject,
      migration: 'keep',
    }
  }
  if (
    previousChecks.includes('CSSEntry') ||
    previousChecks.includes('CSSDecl') ||
    previousChecks.includes('KeyframeStep')
  ) {
    return {
      type,
      domain: 'css',
      bodyExecution,
      bodyContext,
      userGesture,
      eventObject,
      migration: 'keep',
    }
  }
  if (definition.output != null) {
    return {
      type,
      domain: 'value',
      bodyExecution,
      bodyContext,
      userGesture,
      eventObject,
      migration: 'keep',
      placement: definition.placement
        ? resolvePlacement(definition.placement)
        : { root: [], nested: [], role: 'value' },
    }
  }

  if (!definition.placement) {
    throw new Error(`O bloco executável “${type}” não possui contrato de posicionamento`)
  }
  return {
    type,
    domain: 'behavior',
    bodyExecution,
    bodyContext,
    userGesture,
    eventObject,
    placement: resolvePlacement(definition.placement),
    migration: definition.migration ?? 'keep',
  }
}

const contracts = new Map<string, BlockContract>()

export function registerBlockContracts(definitions: readonly BlockDefinition[]): void {
  for (const definition of definitions) {
    const next = inferBlockContract(definition)
    const previous = contracts.get(definition.type)
    if (previous && JSON.stringify(previous) !== JSON.stringify(next)) {
      throw new Error(`O bloco “${definition.type}” possui contratos contraditórios`)
    }
    contracts.set(definition.type, next)
  }
}

export function getBlockContract(type: string): BlockContract | undefined {
  return contracts.get(type)
}

export function requireBlockContract(type: string): BlockContract {
  const contract = contracts.get(type)
  if (!contract) throw new Error(`O bloco “${type}” não foi registrado no catálogo semântico`)
  return contract
}

/**
 * Os contextos que o `bodyContext` de um bloco concede ao corpo. `game-event-body` é um corpo de
 * EVENTO (roda uma vez por acontecimento) com o jogo rodando, então concede também `event-body`:
 * é o que deixa o "Depois de N s", que não é chapéu de evento, aceitar o fim de jogo, a torre e
 * a música como os "Quando…" aceitam.
 */
export function contextsGrantedByBodyContext(
  context: StatementContext | undefined,
): readonly StatementContext[] {
  if (!context) return []
  return context === 'game-event-body' ? ['game-event-body', 'event-body'] : [context]
}

/** Localiza o bloco que cria um contexto de corpo especializado. */
export function blockTypeProvidingBodyContext(context: StatementContext): string | undefined {
  for (const contract of contracts.values()) {
    if (contract.bodyContext === context) return contract.type
  }
  return undefined
}

export function materializeBlockDefinition(definition: BlockDefinition): BlockDefinition {
  const contract = inferBlockContract(definition)
  if (contract.domain !== 'behavior' || !contract.placement) return definition
  const withInputs = {
    ...materializeStatementInputs(definition),
    placement: contract.placement,
  }
  const previous = definition.previousStatement
  const previousChecks = Array.isArray(previous) ? previous : previous ? [previous] : []
  if (!previousChecks.includes('JSStmt')) return withInputs
  const checks = statementChecks(contract.placement)
  if (checks.length === 0) return withInputs
  return {
    ...withInputs,
    previousStatement: definition.previousStatement == null ? definition.previousStatement : checks,
    nextStatement: definition.nextStatement == null ? definition.nextStatement : checks,
  } as BlockDefinition
}

export function areasForBlockType(type: string): readonly ProjectAreaKind[] | undefined {
  const frameArea = PROJECT_AREA_BY_FRAME.get(type)
  if (frameArea) return [frameArea]

  const contract = contracts.get(type)
  if (!contract) return undefined
  if (contract.domain === 'html') return ['structure']
  if (contract.domain === 'css') return ['appearance']
  return contract.placement?.root
}

/** Área canônica usada ao organizar blocos soltos ou migrar estados planos. */
export function areaForBlockType(type: string): ProjectAreaKind | undefined {
  return areasForBlockType(type)?.[0]
}
