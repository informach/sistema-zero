import { BEHAVIOR_AREA_LABELS, type BehaviorArea } from '../core/behaviorAreas'
import { CONTINUOUS_EXTENSION_STATEMENT_TYPES } from '../official-extensions/continuousCommandContract'
import { GAME_KIT_DRAWING_STATEMENT_TYPES } from '../official-extensions/game-2d-advanced/drawingIR'
import {
  GAME_RULES_NESTABLE_ROOT_TYPES,
  gameRulesProvidesUserGesture,
  isGameRulesSetLife,
} from '../official-extensions/game3dRules/ir'
import {
  MULTIPLAYER_DECLARATION_TYPES,
  MULTIPLAYER_EVENT_TYPES,
} from '../official-extensions/multiplayer/classicIR'
import { sceneMethod } from '../official-extensions/scene-2d/catalog'
import { W3D_NEW_START_ONLY_TYPES } from '../official-extensions/world-3d/worldIR'
import { CANVAS3D_CONTINUOUS_STATEMENT_TYPES } from '../three/canvas3dContract'
import {
  GAME3D_ACTION_CONTEXT_STATEMENT_TYPES,
  GAME3D_RUNNING_CONTEXT_STATEMENT_TYPES,
  GAME3D_START_ONLY_STATEMENT_TYPES,
} from '../three/game3dContract'
import { resolveEventTargetKind } from './eventTargets'
import {
  type ProgrammingBodyExecution,
  type ProgrammingEventObjectCapability,
  programmingChildBodyEntries,
  programmingEmbeddedBodyEntries,
} from './programmingExecution'
import type { JSStatement } from './schema'

export type LifecycleArea = BehaviorArea

export const LEGACY_START_WRAPPER_TYPES = new Set(['g2d:onStart', 'gk:onGameStart'])
export const LEGACY_ENGINE_BOOT_TYPES = new Set(['gk:start', 'g3k:start', 'w3d:start'])

export const PERIODIC_STATEMENT_TYPES = new Set([
  'setInterval',
  'setIntervalSeconds',
  'g2d:everyFrames',
  'g2d:everySeconds',
  'g2d:afterSeconds',
  'gk:everySeconds',
])

const LOOP_ROOT_TYPES = new Set([
  'animationLoop',
  'g2d:updateEachFrame',
  'g3d:animate',
  'g3d:everySeconds',
  'gk:onUpdate',
  'gk:onFixedUpdate',
  'gk:onDraw',
  'gk:onDrawHud',
  'g3k:onUpdate',
  'g3k:onEntityStateUpdate',
  'w3d:onUpdate',
  ...PERIODIC_STATEMENT_TYPES,
])

/**
 * Statements que constroem recursos persistentes ou registram configurações de
 * uma partida. Eles só podem existir diretamente em `behavior.start`; executar
 * qualquer um dentro de evento, loop ou função duplicaria recursos/listeners.
 *
 * Esta lista revalida nós importados da IR. O teste de contratos gera a IR real
 * de cada bloco com placement exclusivo de início e impede divergência.
 */
export const START_ONLY_STATEMENT_TYPES = new Set([
  ...MULTIPLAYER_DECLARATION_TYPES,
  'importStar',
  'importNamed',
  'funcDecl',
  'classDecl',
  'canvasSetup',
  // 🔊 Som do núcleo: carregar prepara o arquivo e não toca nada.
  'somLoad',

  'g2d:setupStage',
  'g2d:setupFull',
  'g2d:fitScreen',
  'g2d:stageBorder',
  'g2d:useFont',
  // O cenário FIXO é de preparação: só no 'ao iniciar' (o por-quadro NÃO entra).
  'g2d:setBackdrop',
  // Carregar o som prepara o arquivo e não toca nada: pertence ao "Ao iniciar".
  'g2d:loadSound',
  'g2d:setStageDescription',
  'g2d:createSprite',
  'g2d:createImageSprite',
  'g2d:createShapeSprite',
  'g2d:createShip',
  'g2d:createDino',
  'g2d:createCity',
  'g2d:placeThrower',
  'g2d:createStickHero',
  'g2d:createStickPath',
  'g2d:createBalloon',
  'g2d:createBalloonPath',
  'g2d:createGroup',
  'g2d:allEnemiesGroup',

  'g2d:setHealth',
  'g2d:loadSpritesheet',
  'g2d:setStateAnim',
  'g2d:defineEnemyType',
  'g2d:defineEnemySmart',
  'g2d:createTileMapFromAsset',
  'g2d:createTileMap',
  'g2d:enableClassicControls',
  'g2d:createVectorTileset',
  'g2d:defineVectorTile',
  'g2d:createVectorTileMap',
  'g2d:setEnemyStompMode',
  'g2d:fitTileMapToStage',
  'g2d:placeTileMap',
  'g2d:createWorld',
  'g2d:createWorldFromTileMap',
  'g2d:addTileMapToWorld',
  'g2d:addSolidGroupToWorld',
  'g2d:addPlatformGroupToWorld',
  'g2d:setWorldEdges',
  'g2d:configureWorldCamera',
  'g2d:createLevel',
  'g2d:resetGroupWithLevel',
  'g2d:defineShape',

  'gk:setup',
  'gk:setupFull',
  'gk:fixedSetup',
  'gk:defineCampaign',
  'gk:defineCampaignStage',
  'gk:startCampaign',
  'gk:setStageDescription',
  'gk:stageBorder',
  'gk:useFont',
  'gk:setBackdrop',
  'gk:showHitboxes',
  'gk:loadImage',
  'gk:createScreen',
  'gk:addButton',
  'gk:setScreenBg',
  'gk:setPauseKey',
  'gk:defineMold',
  'gk:defineLook',
  'gk:setSheet',
  'gk:rpgSetStartMap',
  'gk:rpgCreateMap',
  'gk:rpgDefineBattler',
  'gk:defineEffect',
  'gk:loadSound',
  'gk:loadTilemap',
  'gk:tilemapSolid',
  'gk:boardCreate',
  'gk:defineRegion',
  'gk:createEmptyTilemap',
  'gk:pkmCreature',
  'gk:pkmMove',
  'gk:pkmTypeChart',
  'gk:pkmEvolve',
  'gk:pkmCatchDifficulty',
  'gk:pkmEncounterRate',
  'gk:cardsEnergyPerTurn',
  'gk:stateAnim',
  'gk:definePath',
  'gk:playersSetup',
  'gk:tdSlot',

  ...GAME3D_START_ONLY_STATEMENT_TYPES,

  'g3k:setup',
  'g3k:defineMold',
  'g3k:setPauseKey',
  'g3k:stateTimer',
  'g3k:defineEffect',
  'g3k:defineEmitter',
  'g3k:addAttractor',
  'g3k:makeSolid',
  'g3k:setStateAnim',
  'g3k:setPhysics',
  'g3k:setCollider',
  'g3k:makeTrigger',
  'g3k:setBounce',
  'g3k:setFriction',
  'g3k:setSkyPhoto',
  'g3k:loadScene',
  'g3k:screenText',
  'g3k:createScreen',
  'g3k:addButton',
  'g3k:loadSound',

  'w3d:setup',
  'w3d:terrain',
  'w3d:flatten',
  'w3d:path',
  'w3d:water',
  'w3d:skyPhoto',
  'w3d:car',
  'w3d:carStats',
  'w3d:carBoost',
  'w3d:engineSound',
  'w3d:grass',
  'w3d:scatter',
  'w3d:scatterModel',
  'w3d:clearArea',
  'w3d:horn',
  'w3d:carLights',
  'w3d:tireMarks',
  'w3d:minimap',
  'w3d:racePodium',
  'w3d:whisperCorner',
  'w3d:flameNote',
  'w3d:npcWander',
  'w3d:islands',
  'w3d:boat',
  'w3d:bridge',
  'w3d:lighthouse',
  'w3d:person',
  'w3d:personStats',
  'w3d:personAccessory',
  'w3d:waterfall',
  'w3d:lamp',
  'w3d:fireflies',
  'w3d:campfire',
  'w3d:pushScatter',
  'w3d:letters',
  'w3d:point',
  'w3d:zone',
  'w3d:totemText',
  'w3d:totemImage',
  'w3d:galleryCreate',
  'w3d:galleryAdd',
  'w3d:raceCreate',
  'w3d:raceCheckpoint',
  'w3d:bowlingCreate',
  'w3d:stack',
  'w3d:effects',
  'w3d:loadSound',
  'w3d:city',
  'w3d:crops',
  'w3d:barn',
  'w3d:windmill',
  'w3d:fence',
  'w3d:animals',
  'w3d:crater',
  'w3d:flag',
  'w3d:rocket',
  'w3d:door',
  'w3d:traffic',
  'w3d:stringLights',
  'w3d:district',
  'w3d:roadGrid',
  'w3d:houseRow',
  'w3d:quality',
  // Regras de jogo do Mundo 3D: a tela de início segura o mundo até o botão (uma vez).
  'w3d:screenText',
  // Molda no Mundo 3D: o modelo do personagem/amigo/carro e o clipe de cada estado.
  ...W3D_NEW_START_ONLY_TYPES,
])

/**
 * Os MOLDES: statements que só DEFINEM uma receita reutilizável e não fazem
 * nada por si sós. Vivem exclusivamente em 🧩 Meus moldes, que gera antes do
 * ⚙️ Ao iniciar dentro do mesmo envelope de partida.
 *
 * ⚠️ Este conjunto é um SUBCONJUNTO de `START_ONLY_STATEMENT_TYPES` e a fonte
 * ÚNICA da classificação — o `placement` dos blocos (`mold-declaration`) e a
 * migração de estado salvo derivam daqui, e um drift prova que não divergem.
 *
 * ⭐ **A régua é "molde é a receita que EU escrevo"**, e CARREGAR não é. Trazer
 * um arquivo que já existe (som, folha de quadros, imagem) é preparação de
 * partida e fica em ⚙️ Ao iniciar. Além de ser a distinção mais fácil de ensinar,
 * é o que mantém a área invisível no primeiro degrau (`iniciante-2d`): som é do
 * primeiro degrau, e torná-lo molde faria a área aparecer para todo mundo.
 *
 * ⚠️ Ficam DE FORA de propósito:
 * - `funcDecl` e `var`/`declareVar`, que cabem nas DUAS áreas (ver
 *   `MOLD_OR_START_DECLARATION_PLACEMENT` e `MOLD_OR_START_COMMAND_PLACEMENT`);
 * - os criadores de coisa concreta (`g2d:createSprite`, `g2d:createGroup`,
 *   `g2d:score`, os kits) e os que montam o palco (`g2d:setupStage` e irmãos);
 * - todos os `load*` (som, folha, imagem, tilemap), pela régua acima;
 * - `g2d:enemyStateAnim`, que configura o tipo mas CONSOME a folha carregada:
 *   com a folha em Ao iniciar, ele olharia para frente;
 * - `g2d:setStateAnim`, que fala de um SPRITE já existente.
 */
export const MOLD_ONLY_STATEMENT_TYPES = new Set([
  // Regras do servidor (Multiplayer): receitas; o gerador as leva ao nível principal.
  ...MULTIPLAYER_DECLARATION_TYPES,
  'importStar',
  'importNamed',
  'classDecl',

  'g2d:defineShape',
  'g2d:defineEnemyType',
  'g2d:defineEnemySmart',
  'g2d:allEnemiesGroup',

  'gk:defineMold',
  'gk:defineLook',
  'gk:defineEffect',
  'gk:definePath',
  'gk:defineRegion',
  'gk:rpgDefineBattler',
  'gk:pkmCreature',
  'gk:pkmMove',
  'gk:pkmTypeChart',

  'g3k:defineMold',
  'g3k:defineEffect',
  'g3k:defineEmitter',
  'g3k:stateTimer',
])

/**
 * Cabe tanto em 🧩 Meus moldes quanto em ⚙️ Ao iniciar, por escolha de quem
 * escreve o projeto.
 *
 * - `funcDecl`: é molde reutilizável OU agrupamento de um trecho do início.
 * - `var`/`declareVar`: a constante de configuração (a dificuldade, a vida do
 *   chefe) é conceitualmente molde, e precisa poder subir junto do molde que a
 *   usa. É a ÚNICA receita de conserto quando um molde depende de um número.
 */
/**
 * A área RAIZ é 🧩 Meus moldes, mas estes PODEM aparecer aninhados num corpo.
 *
 * ⚠️ Conjunto IRMÃO de `MOLD_ONLY_STATEMENT_TYPES`, e não uma frouxidão dele: o
 * invariante "molde só acontece na preparação, nunca aninhado" continua valendo
 * inteiro para quem está lá. Aqui moram os blocos que DESCREVEM o inimigo (ele
 * "também é" atirador e a cadência dele) e que também
 * são usados no meio da partida para escalar dificuldade: o chefão que fica
 * furioso na metade da vida põe o "também é" dentro do "Quando ... levar dano",
 * e a onda seguinte fica mais dura com um "Ajustar ... vida" num temporizador.
 *
 * ⚠️ Por isso eles NÃO entram em `START_ONLY_STATEMENT_TYPES`: aquele conjunto
 * proíbe aninhar, e proibir aqui mataria a receita do chefão em fases.
 * O espelho no Blockly é o preset `mold-command`.
 */
export const MOLD_NESTABLE_STATEMENT_TYPES = new Set([
  'g2d:enemyAddBehavior',
  'g2d:setEnemyTypeParam',
])

export const MOLD_OR_START_STATEMENT_TYPES = new Set([
  'funcDecl',
  'var',
  'declareVar',
  ...MOLD_NESTABLE_STATEMENT_TYPES,
])

const EVENT_BODY_ONLY_TYPES = new Set(['w3d:npcAsk'])
const GAME_KIT_DRAWING_TYPES: ReadonlySet<string> = new Set(GAME_KIT_DRAWING_STATEMENT_TYPES)
const DRAWING_CONTAINERS = new Set([
  'gk:onDraw',
  'gk:onDrawHud',
  'gk:defineLook',
  'gk:rpgCreateMap',
])

type SpecializedBodyContext =
  | 'draw-world'
  | 'draw-hud'
  | 'map-draw'
  | 'map-enter'
  | 'path-builder'
  | 'menu-options'
  | 'cutscene-steps'
  | 'trainer-team'
  | 'g3k-mold-parts'

const SPECIALIZED_BODY_CONTEXTS: ReadonlyMap<string, SpecializedBodyContext> = new Map([
  ['gk:onDraw', 'draw-world'],
  ['gk:onDrawHud', 'draw-hud'],
  ['gk:rpgCreateMap', 'map-draw'],
  ['gk:rpgOnEnterMap', 'map-enter'],
  ['gk:definePath', 'path-builder'],
  ['gk:rpgMenu', 'menu-options'],
  ['gk:rpgCutscene', 'cutscene-steps'],
  ['gk:pkmBattleTrainer', 'trainer-team'],
  ['g3k:defineMold', 'g3k-mold-parts'],
])

const CONTAINER_ONLY_STATEMENTS: ReadonlyMap<string, SpecializedBodyContext> = new Map([
  ['gk:rpgOnStep', 'map-enter'],
  ['gk:pathPoint', 'path-builder'],
  ['gk:rpgOption', 'menu-options'],
  ['gk:rpgWait', 'cutscene-steps'],
  ['gk:pkmTrainerCreature', 'trainer-team'],
  ['g3k:part', 'g3k-mold-parts'],
])

const SPECIALIZED_BODY_LABELS: Readonly<Record<SpecializedBodyContext, string>> = {
  'draw-world': 'Desenhar o jogo',
  'draw-hud': 'Desenhar por cima (HUD)',
  'map-draw': 'Criar o mapa-cenário',
  'map-enter': 'Quando entrar no mapa-cenário',
  'path-builder': 'Criar o caminho',
  'menu-options': 'Menu de escolha',
  'cutscene-steps': 'Fazer a cena',
  'trainer-team': 'batalha contra o treinador',
  'g3k-mold-parts': 'Criar o molde 3D',
}

const CORE_EVENT_TYPES = new Set([
  ...MULTIPLAYER_EVENT_TYPES,
  'eventHandler',
  'imageOnLoad',
  'imageOnError',
  'onClickAssign',
  'physicsLiteCollisionEvent',
  'physicsLiteTriggerEvent',
])

function isContinuousCommandType(type: string): boolean {
  return (
    CONTINUOUS_EXTENSION_STATEMENT_TYPES.has(type) || CANVAS3D_CONTINUOUS_STATEMENT_TYPES.has(type)
  )
}

export function isLegacyLoadEvent(statement: JSStatement): boolean {
  return (
    statement.type === 'event' &&
    statement.event === 'load' &&
    resolveEventTargetKind(statement.target, statement.targetKind) === 'window'
  )
}

export function isStartOnlyStatement(statement: JSStatement): boolean {
  return (
    START_ONLY_STATEMENT_TYPES.has(statement.type) ||
    ((statement.type === 'g2d:sceneCommand' || statement.type === 'gk:sceneCommand') &&
      sceneMethod(statement.method)?.placement === 'start-only-command')
  )
}

export function isEventStatement(statement: JSStatement): boolean {
  if (statement.type === 'g2d:sceneEvent' || statement.type === 'gk:sceneEvent') return true
  if (statement.type === 'event') return !isLegacyLoadEvent(statement)
  if (
    LOOP_ROOT_TYPES.has(statement.type) ||
    isContinuousCommandType(statement.type) ||
    GAME_KIT_DRAWING_TYPES.has(statement.type) ||
    LEGACY_START_WRAPPER_TYPES.has(statement.type)
  ) {
    return false
  }
  return (
    CORE_EVENT_TYPES.has(statement.type) ||
    statement.type === 'w3d:npcTalk' ||
    /^(?:g2d|gk|g3d|g3k|w3d):on[A-Z]/.test(statement.type) ||
    /^gk:(?:rpg|cards|td)On[A-Z]/.test(statement.type) ||
    /^w3d:(?:race|bowling)On[A-Z]/.test(statement.type)
  )
}

export function isLoopRootStatement(statement: JSStatement): boolean {
  return LOOP_ROOT_TYPES.has(statement.type)
}

/**
 * Raiz de 🔁 que também cabe num corpo de evento ou de função (o "Depois de N s" das regras 3D).
 * Não é laço: o corpo roda UMA vez, com o jogo rodando, e é tratado como corpo de evento.
 */
const NESTABLE_LOOP_AREA_TYPES: ReadonlySet<string> = new Set(GAME_RULES_NESTABLE_ROOT_TYPES)

export function isNestableLoopAreaStatement(statement: JSStatement): boolean {
  return NESTABLE_LOOP_AREA_TYPES.has(statement.type)
}

/** O corpo roda uma vez por acontecimento: os "Quando…" e o "Depois de N s". */
export function startsEventBody(statement: JSStatement): boolean {
  return isEventStatement(statement) || isNestableLoopAreaStatement(statement)
}

/**
 * Fonte única para classificar um statement nas quatro áreas de comportamento.
 * Devolve a área CANÔNICA: para quem cabe em mais de uma (a função), é a que a
 * migração de estado salvo respeita, e por isso é `start`.
 */
export function lifecycleAreaForStatement(statement: JSStatement): LifecycleArea {
  if (MOLD_ONLY_STATEMENT_TYPES.has(statement.type)) return 'molds'
  if (
    LOOP_ROOT_TYPES.has(statement.type) ||
    isContinuousCommandType(statement.type) ||
    isNestableLoopAreaStatement(statement)
  ) {
    return 'loops'
  }
  if (isEventStatement(statement)) return 'events'
  return 'start'
}

/**
 * Além da área correta, raízes v2 não aceitam blocos antigos de boot/início nem
 * varreduras contínuas que só fazem sentido dentro do corpo de um loop.
 */
export function isLifecycleRootAllowed(statement: JSStatement, area: LifecycleArea): boolean {
  if (
    LEGACY_START_WRAPPER_TYPES.has(statement.type) ||
    LEGACY_ENGINE_BOOT_TYPES.has(statement.type) ||
    isLegacyLoadEvent(statement) ||
    isContinuousCommandType(statement.type) ||
    GAME_KIT_DRAWING_TYPES.has(statement.type) ||
    GAME3D_ACTION_CONTEXT_STATEMENT_TYPES.has(statement.type) ||
    GAME3D_RUNNING_CONTEXT_STATEMENT_TYPES.has(statement.type) ||
    EVENT_BODY_ONLY_TYPES.has(statement.type) ||
    CONTAINER_ONLY_STATEMENTS.has(statement.type)
  ) {
    return false
  }
  // Código bruto é opaco: a área escolhida pelo projeto é parte da sua
  // semântica e espelha o contrato multiárea do bloco `sz_adv_raw_js`.
  if (statement.type === 'rawJS') return true
  // A função é molde reutilizável OU agrupamento de um trecho do início, então
  // as duas áreas são válidas — quem decide é a criança.
  if (MOLD_OR_START_STATEMENT_TYPES.has(statement.type)) {
    return area === 'molds' || area === 'start'
  }
  return lifecycleAreaForStatement(statement) === area
}

export interface LifecycleSemanticIssue {
  path: PropertyKey[]
  message: string
}

interface SemanticContext {
  trackEncounterBody?: boolean
  nested: boolean
  directEventContainer: boolean
  loopDepth: number
  continuousBody: boolean
  drawingBody: boolean
  eventBody: boolean
  activeEventObjectBody: boolean
  userGestureBody: boolean
  keyboardEventBody: boolean
  pointerEventBody: boolean
  functionBody: boolean
  constructorBody: boolean
  asyncFunctionBody: boolean
  derivedConstructorBody: boolean
  derivedMethodBody: boolean
  classBody: boolean
  directSpecializedBody?: SpecializedBodyContext
}

const SYNTACTIC_LOOP_TYPES = new Set(['repeat', 'while', 'doWhile', 'forOf', 'forRange'])

/** Verdadeiro para raízes contínuas e para laços sintáticos aninháveis. */
export function isLoopStatement(statement: JSStatement): boolean {
  return isLoopRootStatement(statement) || SYNTACTIC_LOOP_TYPES.has(statement.type)
}

function issue(issues: LifecycleSemanticIssue[], path: PropertyKey[], message: string): void {
  issues.push({ path, message })
}

function validateContextDependentNode(
  node: Record<string, unknown>,
  context: SemanticContext,
  path: PropertyKey[],
  issues: LifecycleSemanticIssue[],
): void {
  if (
    GAME_KIT_DRAWING_TYPES.has(String(node.type)) &&
    !context.drawingBody &&
    (!context.functionBody || context.eventBody || context.constructorBody)
  ) {
    issue(
      issues,
      path,
      'Desenhe dentro do desenho do jogo, da interface, do mapa ou de uma aparência',
    )
  }
  const requiredBody = CONTAINER_ONLY_STATEMENTS.get(String(node.type))
  if (requiredBody && context.directSpecializedBody !== requiredBody) {
    issue(
      issues,
      path,
      `“${String(node.type)}” só pode ser usado diretamente dentro de “${SPECIALIZED_BODY_LABELS[requiredBody]}”`,
    )
  }

  if (
    isContinuousCommandType(String(node.type)) &&
    !context.continuousBody &&
    (!context.functionBody || context.eventBody || context.constructorBody)
  ) {
    issue(
      issues,
      path,
      'Este comando contínuo só pode ser usado dentro de um loop, função ou método',
    )
  }

  if (
    context.nested &&
    GAME3D_RUNNING_CONTEXT_STATEMENT_TYPES.has(String(node.type)) &&
    !context.continuousBody &&
    !context.eventBody &&
    (!context.functionBody || context.constructorBody)
  ) {
    issue(issues, path, 'Este comando só pode ser usado enquanto o jogo estiver rodando')
  }

  if (
    context.nested &&
    GAME3D_ACTION_CONTEXT_STATEMENT_TYPES.has(String(node.type)) &&
    (context.continuousBody ||
      (!context.eventBody && (!context.functionBody || context.constructorBody)))
  ) {
    issue(issues, path, 'Este comando precisa responder a um evento ou ser chamado por uma função')
  }

  if (context.continuousBody && isGameRulesSetLife(node)) {
    issue(
      issues,
      path,
      'Mova “Dar … de vida” para fora do laço: a vida voltaria ao começo a cada quadro',
    )
  }

  switch (node.type) {
    case 'break':
    case 'continue':
      if (context.loopDepth === 0) {
        issue(issues, path, `“${node.type}” só pode ser usado dentro de um laço`)
      }
      break
    case 'return':
      if (!context.functionBody) {
        issue(issues, path, '“return” só pode ser usado dentro de uma função ou método')
      }
      break
    case 'awaitStmt':
      if (!context.asyncFunctionBody) {
        issue(issues, path, '“await” só pode ser usado dentro de uma função assíncrona')
      }
      break
    case 'requestFullscreen':
    case 'toggleFullscreen':
      if (!context.userGestureBody) {
        issue(issues, path, 'Entrar em tela cheia exige um clique ou uma tecla ainda ativos')
      }
      break
    case 'superCall':
      if (!context.derivedConstructorBody) {
        issue(issues, path, '“super” só pode chamar o construtor dentro de uma classe derivada')
      }
      break
    case 'superMethodCall':
      if (!context.derivedMethodBody) {
        issue(issues, path, 'Métodos da classe-mãe só podem ser chamados em uma classe derivada')
      }
      break
    case 'eventMethod':
      if (!context.activeEventObjectBody) {
        issue(issues, path, 'Este comando exige um objeto Event ainda ativo do navegador')
      }
      break
    case 'w3d:npcAsk':
      if (!context.eventBody) {
        issue(issues, path, 'Este comando só existe dentro do corpo de um evento')
      }
      break
    case 'eventProp': {
      const prop = node.prop
      if ((prop === 'key' || prop === 'code') && !context.keyboardEventBody) {
        issue(issues, path, 'A tecla do evento só existe dentro de um evento de teclado')
      }
      if ((prop === 'clientX' || prop === 'clientY') && !context.pointerEventBody) {
        issue(issues, path, 'A posição do evento só existe dentro de um evento de ponteiro')
      }
      break
    }
    case 'thisProp':
      if (!context.classBody) {
        issue(issues, path, '“this” só pode acessar propriedades dentro de uma classe')
      }
      break
    case 'thisRef':
      if (!context.functionBody) {
        issue(issues, path, '“this” só pode ser usado dentro de uma função ou método')
      }
      break
    case 'classOp':
    case 'classContains':
      if (node.targetKind === 'this' && !context.functionBody) {
        issue(issues, path, '“this” só pode ser usado dentro de uma função ou método')
      }
      break
  }
}

const USER_GESTURE_EVENTS = new Set([
  'click',
  'keydown',
  'mousedown',
  'mouseup',
  'pointerdown',
  'pointerup',
])
function providesUserGesture(statement: JSStatement): boolean {
  if (statement.type === 'event') {
    return USER_GESTURE_EVENTS.has(statement.event)
  }
  if (statement.type === 'g2d:onKey') return true
  if (gameRulesProvidesUserGesture(statement)) return true
  if (statement.type === 'g2d:onActionPressed') return true
  // "Quando apertar qualquer tecla ou tocar na tela" roda DENTRO do listener de
  // tecla/ponteiro, então o corpo está mesmo num gesto do navegador (é o que
  // libera som e tela cheia lá dentro). ⚠️ O `userGesture` do bloco não chega
  // aqui sozinho: esta lista é o espelho no IR, para o estado importado e a Ponte.
  if (statement.type === 'g2d:onAnyInput') return true
  if (
    statement.type === 'g2d:onSpriteClick' ||
    statement.type === 'g2d:onGroupClick' ||
    statement.type === 'g2d:onPointer' ||
    statement.type === 'gk:onGameClick'
  )
    return true
  if (
    statement.type === 'gk:addButton' ||
    statement.type === 'g3k:addButton' ||
    statement.type === 'gk:rpgOption' ||
    statement.type === 'gk:tdOnBuy'
  ) {
    return true
  }
  return statement.type === 'onClickAssign'
}

function visitUnknown(
  value: unknown,
  context: SemanticContext,
  path: PropertyKey[],
  issues: LifecycleSemanticIssue[],
): void {
  if (Array.isArray(value)) {
    value.forEach((entry, index) => {
      visitUnknown(entry, context, [...path, index], issues)
    })
    return
  }
  if (typeof value !== 'object' || value === null) return
  const record = value as Record<string, unknown>
  validateContextDependentNode(record, context, path, issues)
  for (const [key, child] of Object.entries(record)) {
    if (key === '__id' || key === 'type') continue
    // O executor da Promise é visitado como um corpo próprio, com seu limite
    // de função síncrona, por `programmingEmbeddedBodyEntries`.
    if (record.type === 'newPromise' && key === 'body') continue
    visitUnknown(child, context, [...path, key], issues)
  }
}

function childContext(
  statement: JSStatement,
  path: readonly (string | number)[],
  execution: ProgrammingBodyExecution,
  eventObject: ProgrammingEventObjectCapability | undefined,
  context: SemanticContext,
): SemanticContext {
  const createsBoundary = execution !== 'structural'
  const resetsActivation = execution === 'deferred-callback' || execution === 'function'
  const providesEventObject = eventObject !== undefined
  const isFunction = execution === 'function'
  const isSynchronousCallback = execution === 'sync-callback'
  const classStatement = statement.type === 'classDecl' ? statement : null
  const isConstructor = classStatement !== null && path[0] === 'ctorBody'
  const methodIndex = classStatement && path[0] === 'methods' ? path[1] : undefined
  const method = typeof methodIndex === 'number' ? classStatement?.methods[methodIndex] : undefined
  const asyncFunction =
    statement.type === 'funcDecl' ? statement.async === true : method?.async === true
  const derived = Boolean(classStatement?.superClass)

  return {
    ...context,
    nested: true,
    directEventContainer: isFunction || isSynchronousCallback,
    // Loops do motor executam o corpo dentro de callbacks; eles não criam um
    // laço sintático JavaScript onde `break`/`continue` possam atuar.
    loopDepth:
      (createsBoundary ? 0 : context.loopDepth) +
      (execution === 'structural' && SYNTACTIC_LOOP_TYPES.has(statement.type) ? 1 : 0),
    continuousBody:
      (resetsActivation ? false : context.continuousBody) || isLoopStatement(statement),
    drawingBody:
      (createsBoundary ? false : context.drawingBody) || DRAWING_CONTAINERS.has(statement.type),
    eventBody: context.eventBody || startsEventBody(statement),
    trackEncounterBody:
      (resetsActivation ? false : context.trackEncounterBody) ||
      ((statement.type === 'g2d:sceneEvent' || statement.type === 'gk:sceneEvent') &&
        (statement.method === 'onTrackEncounter' ||
          statement.method === 'onTrackSpriteEncounter' ||
          statement.method === 'onTrackMoldEncounter')),
    activeEventObjectBody:
      providesEventObject || (resetsActivation ? false : context.activeEventObjectBody),
    userGestureBody:
      (resetsActivation ? false : context.userGestureBody) || providesUserGesture(statement),
    keyboardEventBody: providesEventObject ? eventObject === 'keyboard' : context.keyboardEventBody,
    pointerEventBody: providesEventObject ? eventObject === 'pointer' : context.pointerEventBody,
    // Callbacks oficiais são arrows: encerram await/break, mas preservam `this`
    // e o contexto léxico da função ou método que os criou.
    functionBody: isFunction || isSynchronousCallback || context.functionBody,
    constructorBody: isFunction ? isConstructor : context.constructorBody,
    asyncFunctionBody: createsBoundary ? isFunction && asyncFunction : context.asyncFunctionBody,
    derivedConstructorBody: isFunction ? isConstructor && derived : context.derivedConstructorBody,
    derivedMethodBody: isFunction ? Boolean(method) && derived : context.derivedMethodBody,
    classBody: classStatement !== null || (execution !== 'function' && context.classBody),
    directSpecializedBody:
      path[0] === 'body' ? SPECIALIZED_BODY_CONTEXTS.get(statement.type) : undefined,
  }
}

function embeddedCallbackContext(context: SemanticContext): SemanticContext {
  return {
    ...context,
    nested: true,
    directEventContainer: true,
    loopDepth: 0,
    functionBody: true,
    constructorBody: context.constructorBody,
    asyncFunctionBody: false,
    derivedConstructorBody: context.derivedConstructorBody,
    derivedMethodBody: context.derivedMethodBody,
    directSpecializedBody: undefined,
  }
}

function countNodeType(value: unknown, type: string): number {
  if (Array.isArray(value)) {
    return value.reduce((total, child) => total + countNodeType(child, type), 0)
  }
  if (typeof value !== 'object' || value === null) return 0
  const record = value as Record<string, unknown>
  let total = record.type === type ? 1 : 0
  for (const [key, child] of Object.entries(record)) {
    if (key !== '__id' && key !== 'type') total += countNodeType(child, type)
  }
  return total
}

function validateDerivedConstructor(
  statement: Extract<JSStatement, { type: 'classDecl' }>,
  path: PropertyKey[],
  issues: LifecycleSemanticIssue[],
): void {
  if (!statement.superClass) return
  const explicitConstructor =
    statement.ctorId !== undefined ||
    (statement.ctorParams?.length ?? 0) > 0 ||
    statement.ctorBody.length > 0
  if (!explicitConstructor) return

  const superCalls = countNodeType(statement.ctorBody, 'superCall')
  if (statement.ctorBody[0]?.type !== 'superCall') {
    issue(
      issues,
      [...path, 'ctorBody'],
      'O construtor de uma classe derivada deve começar chamando super()',
    )
  }
  if (superCalls !== 1) {
    issue(
      issues,
      [...path, 'ctorBody'],
      'O construtor de uma classe derivada deve chamar super() exatamente uma vez',
    )
  }
}

function visitStatement(
  statement: JSStatement,
  context: SemanticContext,
  path: PropertyKey[],
  issues: LifecycleSemanticIssue[],
): void {
  // Loops de motor e eventos aninhados no fluxo são raízes do lifecycle. Uma
  // função, método ou construtor pode encapsular diretamente um listener que
  // depende dos seus parâmetros ou de `this`, mas nenhum comando intermediário
  // pode esconder esse registro.
  const nestedLifecycleRoot =
    isLoopRootStatement(statement) ||
    (isEventStatement(statement) &&
      !context.directEventContainer &&
      !(statement.type === 'gk:rpgOnStep' && context.directSpecializedBody === 'map-enter'))
  if (context.nested && nestedLifecycleRoot) {
    issue(issues, path, `A raiz “${statement.type}” deve ficar diretamente na sua Área do projeto`)
  }
  const scene =
    statement.type === 'g2d:sceneCommand' || statement.type === 'gk:sceneCommand'
      ? sceneMethod(statement.method)
      : undefined
  if (scene?.method === 'collectTrackItem' && !context.trackEncounterBody) {
    issue(issues, path, 'Recolher o sprite encontrado deve ficar dentro de um encontro na pista')
  }
  if (context.nested && isNestableLoopAreaStatement(statement)) {
    // Espelho do `AFTER_SECONDS_PLACEMENT`: cabe num corpo de evento ou de função, nunca num
    // laço (do motor ou sintático), onde agendaria um aviso por volta.
    if (context.continuousBody || context.loopDepth > 0) {
      issue(
        issues,
        path,
        `Mova “${statement.type}” para fora do laço: ele agendaria um aviso a cada volta`,
      )
    } else if (!context.eventBody && !context.functionBody) {
      issue(
        issues,
        path,
        `“${statement.type}” fica em ${BEHAVIOR_AREA_LABELS.loops}, num evento ou numa função`,
      )
    }
  }
  if (context.nested && LEGACY_ENGINE_BOOT_TYPES.has(statement.type)) {
    // O "Começar" antigo (`remove-engine-boot`) é `start-only-command` no Blockly: aninhado num
    // corpo, a IR passava e o projeto abria sem ele ("could not connect its previous
    // connection"). Na raiz ele já é recusado por `isLifecycleRootAllowed`.
    issue(
      issues,
      path,
      `“${statement.type}” só pode ser usado diretamente em ${BEHAVIOR_AREA_LABELS.start}`,
    )
  }
  if (context.nested && isStartOnlyStatement(statement)) {
    // A área correta depende do tipo: molde vai para 🧩 Meus moldes, preparação
    // de partida continua em ⚙️ Ao iniciar. Nomear a área errada aqui mandaria a
    // criança para um lugar onde o bloco nem encaixa.
    const area = MOLD_ONLY_STATEMENT_TYPES.has(statement.type)
      ? BEHAVIOR_AREA_LABELS.molds
      : BEHAVIOR_AREA_LABELS.start
    issue(issues, path, `“${statement.type}” só pode ser usado diretamente em ${area}`)
  }
  if (context.directSpecializedBody === 'g3k-mold-parts' && statement.type !== 'g3k:part') {
    issue(issues, path, 'O corpo de “Criar o molde 3D” aceita somente blocos “Peça” diretos')
  }
  validateContextDependentNode(
    statement as unknown as Record<string, unknown>,
    context,
    path,
    issues,
  )

  if (statement.type === 'classDecl') validateDerivedConstructor(statement, path, issues)

  const childBodies = programmingChildBodyEntries(statement)
  const bodyRoots = new Set(childBodies.map((entry) => String(entry.path[0])))
  for (const entry of childBodies) {
    const nestedContext = childContext(
      statement,
      entry.path,
      entry.execution,
      entry.eventObject,
      context,
    )
    entry.body.forEach((child, index) => {
      visitStatement(child, nestedContext, [...path, ...entry.path, index], issues)
    })
  }

  for (const entry of programmingEmbeddedBodyEntries(statement)) {
    const nestedContext = embeddedCallbackContext(context)
    entry.body.forEach((child, index) => {
      visitStatement(child, nestedContext, [...path, ...entry.path, index], issues)
    })
  }

  for (const [key, value] of Object.entries(statement)) {
    if (key !== '__id' && key !== 'type' && !bodyRoots.has(key)) {
      visitUnknown(value, context, [...path, key], issues)
    }
  }
}

/**
 * Repete no IR as travas da interface. Importações e a Ponte não passam pelo
 * connection checker do Blockly, portanto a gramática precisa ser validada na
 * fronteira canônica também.
 */
export function validateLifecycleSemantics(
  statement: JSStatement,
  path: PropertyKey[],
): LifecycleSemanticIssue[] {
  const issues: LifecycleSemanticIssue[] = []
  visitStatement(
    statement,
    {
      nested: false,
      directEventContainer: false,
      loopDepth: 0,
      continuousBody: false,
      drawingBody: false,
      eventBody: false,
      activeEventObjectBody: false,
      userGestureBody: false,
      keyboardEventBody: false,
      pointerEventBody: false,
      functionBody: false,
      constructorBody: false,
      asyncFunctionBody: false,
      derivedConstructorBody: false,
      derivedMethodBody: false,
      classBody: false,
      directSpecializedBody: undefined,
    },
    path,
    issues,
  )
  return issues
}
