import { TEXT_SPRITE_EVENT_TYPES } from '../official-extensions/game-2d/textIR'
import { G3K_GAMEPLAY_DEFERRED_TYPES } from '../official-extensions/game-3d-advanced/gameplayIR'
import {
  G3K_MODEL_DEFERRED_TYPES,
  gameKit3DModelItemName,
} from '../official-extensions/game-3d-advanced/modelIR'
import { GAME_RULES_DEFERRED_TYPES, gameRulesItemName } from '../official-extensions/game3dRules/ir'
import { multiplayerLocalVariables } from '../official-extensions/multiplayer/classicIR'
import type { JSStatement } from './schema'

export type ProgrammingBodyTiming = 'immediate' | 'deferred' | 'invocable'
export type ProgrammingEventObjectCapability = 'generic' | 'keyboard' | 'pointer'
export type ProgrammingBodyExecution =
  | 'structural'
  | 'sync-callback'
  | 'deferred-callback'
  | 'function'

export interface ProgrammingChildBodyEntry {
  path: (string | number)[]
  body: JSStatement[]
  timing: ProgrammingBodyTiming
  execution: ProgrammingBodyExecution
  localVariables: string[]
  canvasContexts: string[]
  eventObject?: ProgrammingEventObjectCapability
}

export interface ProgrammingEmbeddedBodyEntry {
  path: (string | number)[]
  body: JSStatement[]
  execution: 'sync-callback'
}

/** `var` pertence à função; laços e condicionais não criam um escopo para ela. */
export function functionScopedVariableNames(statements: readonly JSStatement[]): Set<string> {
  const names = new Set<string>()
  for (const statement of statements) {
    if (
      'declarationKind' in statement &&
      statement.declarationKind === 'var' &&
      statement.varName
    ) {
      names.add(statement.varName)
    }
    for (const child of programmingChildBodyEntries(statement)) {
      if (child.execution !== 'structural') continue
      for (const name of functionScopedVariableNames(child.body)) names.add(name)
    }
  }
  return names
}

const STATEMENT_BODY_KEYS: ReadonlySet<string> = new Set([
  'body',
  'then',
  'else',
  'handler',
  'finalizer',
  'catchBody',
  'ctorBody',
  'default',
  'bodyA',
  'bodyB',
  'errorBody',
  'methods',
  // As três áreas do Jogo de Treino (`jt:game`).
  'jtLook',
  'jtRule',
  'jtRounds',
])

/**
 * Contrato exaustivo dos statements que entregam um corpo a outra função.
 * Timing e limite léxico derivam desta única tabela; nomes como `on...` não
 * dizem se o runtime registra o callback ou o chama imediatamente.
 */
type CallbackBodyExecution = Extract<
  ProgrammingBodyExecution,
  'sync-callback' | 'deferred-callback'
>

function callbackEntries(
  execution: CallbackBodyExecution,
  types: readonly string[],
): Array<readonly [string, CallbackBodyExecution]> {
  return types.map((type) => [type, execution] as const)
}

const CALLBACK_BODY_EXECUTION: ReadonlyMap<string, CallbackBodyExecution> = new Map([
  ...callbackEntries('deferred-callback', [
    // Núcleo.
    'animationLoop',
    'event',
    'fetchJson',
    'imageOnError',
    'imageOnLoad',
    'loaderLoad',
    'threeSceneLoad',
    'onClickAssign',
    'physicsLiteCollisionEvent',
    'physicsLiteTriggerEvent',
    'requestFrameDo',
    'setInterval',
    'setIntervalSeconds',
    'setTimeout',
    'setTimeoutSeconds',

    // Jogo 3D: o Kit Plataforma REGISTRA o aviso; o corpo roda depois.
    'g3d:onStage',
    // Regras de jogo 3D: os "Quando…" e o "Depois de N s" registram; o corpo roda depois.
    ...GAME_RULES_DEFERRED_TYPES,
    // Jogo de Treino: o motor chama as áreas (a regra, a cada rodada) e os "Quando…" depois.
    'jt:game',
    'jt:event',
    // Cena Viva: cada "Quando…" roda quando o acontecimento chega.
    'cv:scene',

    // Jogo 2D: eventos e raízes contínuas registram; varreduras chamam agora.
    'g2d:onStart',
    'g2d:updateEachFrame',
    ...TEXT_SPRITE_EVENT_TYPES,
    'g2d:onPointer',
    'g2d:onKey',
    'g2d:sceneEvent',
    'gk:sceneEvent',
    'g2d:onActionPressed',
    'g2d:onAnyInput',
    'g2d:onOverlap',
    'g2d:onTouchGroup',
    'g2d:onJump',
    'g2d:onLevelEnter',
    'g2d:onEnemyDefeated',
    'g2d:onEnemyHurt',
    'g2d:onStickPathCross',
    'g2d:onStickPathPerfect',
    'g2d:onBalloonPathTreeHit',
    'g2d:defineShape',
    'g2d:everyFrames',
    'g2d:everySeconds',
    'g2d:afterSeconds',

    // Jogo 2D avançado.
    'gk:addButton',
    'gk:defineLook',
    'gk:onGameStart',
    'gk:onEnterState',
    'gk:onUpdate',
    'gk:onFixedUpdate',
    'gk:onCampaignEvent',
    'gk:onDraw',
    'gk:onDrawHud',
    'gk:onGameClick',
    'gk:rpgOnTalk',
    'gk:rpgCreateMap',
    'gk:rpgOnEnterMap',
    'gk:rpgOnBattleEnd',
    'gk:rpgOnFoeTurn',
    'gk:rpgOnStep',
    'gk:rpgOption',
    'gk:onTurnChange',
    'gk:onLandSpace',
    'gk:cardsOnTurn',
    'gk:cardsOnEnemyTurn',
    'gk:everySeconds',
    'gk:tdOnBuy',
    'gk:waitThen',
    'gk:onEvent',

    // Jogo 3D e Jogo 3D avançado.
    'g3d:onTouch',
    'g3d:animate',
    'g3d:everySeconds',
    'g3k:onUpdate',
    ...G3K_MODEL_DEFERRED_TYPES,
    ...G3K_GAMEPLAY_DEFERRED_TYPES,
    'g3k:onOverlap',
    'g3k:onEnterEntityState',
    'g3k:onEntityStateUpdate',
    'g3k:onExitEntityState',
    'g3k:onEntityDeath',
    'g3k:onHurt',
    'g3k:addButton',
    'g3k:onEnterState',
    'g3k:onEvent',

    // Mundo 3D.
    'w3d:onPoint',
    'w3d:onZone',
    'w3d:raceOnStart',
    'w3d:raceOnCheckpoint',
    'w3d:raceOnFinish',
    'w3d:bowlingOnStrike',
    'w3d:onCrash',
    'w3d:onHorn',
    'w3d:onAchievement',
    'w3d:onCollect',
    'w3d:onCollectItem',
    'w3d:onQuestDone',
    'w3d:npcTalk',
    'w3d:onVehicle',
    'w3d:npcAsk',
    'w3d:onExplosion',
    'w3d:onDayNight',
    'w3d:onUpdate',
    'mp:on',
  ]),
  ...callbackEntries('sync-callback', [
    // Cena Viva: Repetir, Se e Repetir até gravam seus corpos na hora; o motor os executa depois.
    'cv:command',
    'mp:call',
    'g2d:withCooldown',
    'forEach',
    'traverseEach',
    'g2d:forEachInGroup',
    'g2d:forEachTileContact',
    'g2d:pruneOffscreen',
    'g2d:onGroupOverlap',
    'g2d:onSpriteGroupOverlap',
    'g2d:onEnemyShotHit',
    'g2d:onEnemyBeamHit',
    'g3d:forEachInGroup',
    'g3d:forEachHit',
    'g3d:pruneOffscreen',
    'gk:forEachActive',
    'gk:sceneEach',
    'gk:overlapGroups',
    'gk:rpgCutscene',
    'gk:rpgMenu',
    'gk:pkmBattleTrainer',
    'gk:definePath',
    'g3k:defineMold',
    'g3k:forEachAlive',
    'g3k:forEachNear',
  ]),
])

/** Informa se uma propriedade contém statements filhos em vez de valores comuns. */
export function isProgrammingStatementBodyKey(key: string): boolean {
  return STATEMENT_BODY_KEYS.has(key)
}

/**
 * Diz quando um corpo filho pode executar em relação ao trecho que o declara.
 * Loops/condições são imediatos; callbacks observam declarações posteriores;
 * funções e classes são revalidadas no ponto de chamada/instanciação.
 */
function programmingBodyTiming(statement: JSStatement): ProgrammingBodyTiming {
  if (statement.type === 'funcDecl' || statement.type === 'classDecl') return 'invocable'
  if (CALLBACK_BODY_EXECUTION.get(statement.type) === 'deferred-callback') return 'deferred'
  return 'immediate'
}

function programmingBodyExecution(statement: JSStatement): ProgrammingBodyExecution {
  if (statement.type === 'funcDecl' || statement.type === 'classDecl') return 'function'
  return CALLBACK_BODY_EXECUTION.get(statement.type) ?? 'structural'
}

function childStatementBodies(
  statement: JSStatement,
): Array<{ path: (string | number)[]; body: JSStatement[] }> {
  const bodies: Array<{ path: (string | number)[]; body: JSStatement[] }> = []
  for (const [key, value] of Object.entries(statement)) {
    if (key === 'elseif' && Array.isArray(value)) {
      value.forEach((branch, index) => {
        if (branch && typeof branch === 'object' && Array.isArray(branch.then)) {
          bodies.push({ path: ['elseif', index, 'then'], body: branch.then })
        }
      })
      continue
    }
    if (STATEMENT_BODY_KEYS.has(key) && Array.isArray(value)) {
      if (key === 'methods') {
        value.forEach((method, index) => {
          if (method && typeof method === 'object' && Array.isArray(method.body)) {
            bodies.push({ path: ['methods', index, 'body'], body: method.body })
          }
        })
      } else {
        bodies.push({ path: [key], body: value as JSStatement[] })
      }
      continue
    }
    // Os programas da Cena Viva (`cv:scene`): o corpo de cada chapéu "Quando…".
    if (key === 'scripts' && statement.type === 'cv:scene' && Array.isArray(value)) {
      value.forEach((script, index) => {
        if (script && typeof script === 'object' && Array.isArray(script.body))
          bodies.push({ path: ['scripts', index, 'body'], body: script.body })
      })
      continue
    }
    if (key === 'cases' && Array.isArray(value)) {
      value.forEach((branch, index) => {
        if (branch && typeof branch === 'object' && Array.isArray(branch.body)) {
          bodies.push({ path: ['cases', index, 'body'], body: branch.body })
        }
      })
    }
  }
  return bodies
}

function localVariablesForChild(
  statement: JSStatement,
  path: readonly (string | number)[],
): string[] {
  const first = path[0]
  // O "chamando de ⟨item⟩" do "Quando … encostar em algum do grupo".
  const ruleItem = gameRulesItemName(statement)
  if (ruleItem) return first === 'body' ? [ruleItem] : []
  const animItem = gameKit3DModelItemName(statement)
  if (animItem) return first === 'body' ? [animItem] : []
  const multiplayerItem = multiplayerLocalVariables(statement, first)
  if (multiplayerItem) return multiplayerItem
  switch (statement.type) {
    case 'g2d:sceneEvent':
    case 'gk:sceneEvent':
    case 'gk:sceneEach':
      return first === 'body' && statement.parameter ? [statement.parameter] : []
    case 'event':
      return first === 'body' ? ['event'] : []
    case 'onClickAssign':
    case 'imageOnLoad':
    case 'imageOnError':
      return first === 'body' ? ['event'] : []
    case 'funcDecl':
      return first === 'body' ? statement.params : []
    case 'forRange':
      return first === 'body' ? [statement.varName] : []
    case 'forOf':
      return first === 'body' ? [statement.itemName] : []
    case 'forEach':
      return first === 'body'
        ? [statement.itemName, statement.indexName].filter(
            (name): name is string => typeof name === 'string' && name.length > 0,
          )
        : []
    case 'tryCatch':
      return first === 'handler' && statement.errorName ? [statement.errorName] : []
    case 'fetchJson':
      if (first === 'body') return [statement.okName]
      return first === 'catchBody' && statement.catchName ? [statement.catchName] : []
    case 'classDecl':
      if (first === 'ctorBody') return statement.ctorParams ?? []
      if (first === 'methods' && typeof path[1] === 'number') {
        return statement.methods[path[1]]?.params ?? []
      }
      return []
    case 'requestFrameDo':
      return first === 'body' && statement.param ? [statement.param] : []
    case 'loaderLoad':
    case 'threeSceneLoad':
      if (first === 'body') return [statement.param]
      return first === 'errorBody' && statement.errorParam ? [statement.errorParam] : []
    case 'traverseEach':
      return first === 'body' ? [statement.param] : []
    case 'physicsLiteCollisionEvent':
      return first === 'body' ? [statement.bodyParam, statement.colliderParam] : []
    case 'physicsLiteTriggerEvent':
      return first === 'body'
        ? [statement.bodyParam, statement.triggerParam, statement.enteringParam]
        : []
    case 'animationLoop':
      return first === 'body'
        ? [statement.handle, statement.timeVar, statement.deltaVar].filter(
            (name): name is string => typeof name === 'string' && name.length > 0,
          )
        : []
    case 'g2d:defineShape':
      return first === 'body' ? ['ctx'] : []
    case 'g2d:onPointer':
      return first === 'body' ? [statement.xName, statement.yName] : []
    case 'g2d:onGroupOverlap':
      return first === 'body' ? [statement.aName, statement.bName] : []
    case 'g2d:forEachTileContact':
      return first === 'body' ? [statement.contactName] : []
    case 'g2d:onGroupClick':
    case 'g2d:onTouchGroup':
    case 'g2d:forEachInGroup':
    case 'g2d:pruneOffscreen':
    case 'g2d:onSpriteGroupOverlap':
    case 'g2d:onEnemyDefeated':
    case 'g2d:onEnemyHurt':
    case 'g2d:onEnemyShotHit':
    case 'g2d:onEnemyBeamHit':
      return first === 'body' ? [statement.itemName] : []
    case 'g3d:forEachInGroup':
    case 'g3d:forEachHit':
    case 'g3d:pruneOffscreen':
      return first === 'body' ? [statement.itemName] : []
    case 'gk:onUpdate':
    case 'g3k:onUpdate':
    case 'w3d:onUpdate':
      return first === 'body' ? [statement.dtName] : []
    case 'gk:onFixedUpdate':
      return first === 'body' ? [statement.dtName, statement.tickName] : []
    case 'gk:onDraw':
    case 'gk:onDrawHud':
      return first === 'body' ? [statement.ctxName] : []
    case 'gk:onGameClick':
    case 'gk:tdOnBuy':
      return first === 'body' ? [statement.xName, statement.yName] : []
    case 'gk:rpgCreateMap':
    case 'gk:defineLook':
      return first === 'body' ? [statement.ctxName] : []
    case 'gk:forEachActive':
    case 'g3k:forEachAlive':
    case 'g3k:forEachNear':
    case 'g3k:onEnterEntityState':
    case 'g3k:onExitEntityState':
    case 'g3k:onEntityDeath':
    case 'g3k:onHurt':
      return first === 'body' ? [statement.itemName] : []
    case 'gk:overlapGroups':
      return first === 'body' ? [statement.aName, statement.bName] : []
    case 'g3k:onEntityStateUpdate':
      return first === 'body' ? [statement.itemName, statement.dtName] : []
    case 'g3k:onOverlap':
      return first === 'body' ? [statement.zoneName, statement.whoName] : []
    default:
      return []
  }
}

const KEYBOARD_BROWSER_EVENTS = new Set(['keydown', 'keyup'])
const POINTER_BROWSER_EVENTS = new Set([
  'click',
  'mouseover',
  'mouseout',
  'mousemove',
  'mousedown',
  'mouseup',
  'pointermove',
  'pointerdown',
  'pointerup',
  'pointercancel',
  'lostpointercapture',
  'contextmenu',
])

/** Capacidade do parâmetro `event` realmente entregue ao corpo indicado. */
function eventObjectForChild(
  statement: JSStatement,
  path: readonly (string | number)[],
): ProgrammingEventObjectCapability | undefined {
  if (path[0] !== 'body') return undefined
  if (statement.type === 'event') {
    if (KEYBOARD_BROWSER_EVENTS.has(statement.event)) return 'keyboard'
    if (POINTER_BROWSER_EVENTS.has(statement.event)) return 'pointer'
    return 'generic'
  }
  if (statement.type === 'onClickAssign') return 'pointer'
  if (statement.type === 'imageOnLoad' || statement.type === 'imageOnError') return 'generic'
  return undefined
}

function localCanvasContextsForChild(
  statement: JSStatement,
  path: readonly (string | number)[],
): string[] {
  if (path[0] !== 'body') return []
  switch (statement.type) {
    case 'g2d:defineShape':
      return ['ctx']
    case 'gk:onDraw':
    case 'gk:onDrawHud':
    case 'gk:rpgCreateMap':
    case 'gk:defineLook':
      return [statement.ctxName]
    default:
      return []
  }
}

/**
 * Pincéis LIGADOS por um corpo-filho (parâmetro de callback — ex.: o `ctx` da
 * figura do Jogo 2D, o `ctxName` do desenhar do Jogo 2D Avançado). Fonte única
 * p/ o diagnóstico de pincel não acusar "não preparado" dentro desses corpos.
 */
export function boundCanvasContextsForChild(statement: JSStatement, childKey: string): string[] {
  return localCanvasContextsForChild(statement, [childKey]).filter(
    (name): name is string => typeof name === 'string' && name.trim().length > 0,
  )
}

/** Fonte única dos corpos aninhados, do seu timing e dos nomes que eles declaram. */
export function programmingChildBodyEntries(statement: JSStatement): ProgrammingChildBodyEntry[] {
  const timing = programmingBodyTiming(statement)
  const execution = programmingBodyExecution(statement)
  return childStatementBodies(statement).map(({ path, body }) => ({
    path,
    body,
    timing,
    execution,
    localVariables: localVariablesForChild(statement, path),
    canvasContexts: localCanvasContextsForChild(statement, path),
    eventObject: eventObjectForChild(statement, path),
  }))
}

/**
 * Corpos de statements escondidos em expressões do statement, hoje o executor
 * síncrono de `new Promise`. Corpos estruturais comuns continuam vindo de
 * `programmingChildBodyEntries`, evitando duas travessias concorrentes.
 */
export function programmingEmbeddedBodyEntries(
  statement: JSStatement,
): ProgrammingEmbeddedBodyEntry[] {
  const entries: ProgrammingEmbeddedBodyEntry[] = []
  const statementBodyRoots = new Set(
    childStatementBodies(statement).map(({ path }) => String(path[0])),
  )

  const visit = (value: unknown, path: (string | number)[]): void => {
    if (Array.isArray(value)) {
      value.forEach((child, index) => {
        visit(child, [...path, index])
      })
      return
    }
    if (typeof value !== 'object' || value === null) return
    const record = value as Record<string, unknown>
    if (record.type === 'newPromise' && Array.isArray(record.body)) {
      entries.push({
        path: [...path, 'body'],
        body: record.body as JSStatement[],
        execution: 'sync-callback',
      })
      for (const [key, child] of Object.entries(record)) {
        if (key !== '__id' && key !== 'type' && key !== 'body') {
          visit(child, [...path, key])
        }
      }
      return
    }
    for (const [key, child] of Object.entries(record)) {
      if (key !== '__id' && key !== 'type') visit(child, [...path, key])
    }
  }

  for (const [key, value] of Object.entries(statement)) {
    if (key !== '__id' && key !== 'type' && !statementBodyRoots.has(key)) {
      visit(value, [key])
    }
  }
  return entries
}
