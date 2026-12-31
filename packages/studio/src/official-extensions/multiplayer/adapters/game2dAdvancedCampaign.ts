/**
 * A aventura (campanha) do Jogo 2D Avançado compilada para o kernel do Multiplayer (MP-35, lote C
 * do passo 3). Compila uma vez, na publicação ou na abertura da sala, nunca num tick.
 *
 * O que a criança montou com os blocos de aventura (`defineCampaign`, `defineCampaignStage`,
 * `startCampaign`) vira REGRA que o kernel executa:
 *
 * - FASES: cada fase da aventura é uma fase das regras (`aventura-fase-1`, …), na ordem em que a
 *   criança definiu; a partida começa na fase de `startCampaign` (ou na primeira da aventura). As
 *   fases ficam lado a lado no mundo do kernel, separadas por um vão maior que a queda mais longa,
 *   e o fundo de todas fica no y = 0.
 * - CHÃO E PAREDES: as peças sólidas (`#` e `B`) viram caixas estáticas juntadas por linhas, sem
 *   atrito (o herói da campanha anda em velocidade constante), pelo `compileCollisionMap` do Core.
 * - HERÓI: um por vaga (`aventura-heroi`), corpo de peças (`tile-platformer`): o kernel resolve o
 *   herói contra as peças com o MESMO resolvedor da campanha (`tiles2d.rs`, lote C2 do passo 3),
 *   com a física da campanha (`campaignKernelPhysics().adventureHero`). O andar e o pulo são a
 *   ação `aventura-andar` (x, pulo), a mesma assinatura das outras regras.
 * - MOEDA e GEMA: quem encosta pega (`pego`), uma vez, e a conta vai para `aventura-moedas` /
 *   `aventura-gemas`.
 * - ÁGUA (`~`), ESCADA (`H`) e PLATAFORMA DE PASSAR POR BAIXO (`=`): zonas das peças
 *   (`tile-water`, `tile-ladder`, `tile-one-way`) que o resolvedor do herói lê pela célula, como a
 *   campanha (nadar, subir, segurar só por cima). O andar leva também cima/baixo, correr e o pulo
 *   segurado: o buffer e o corte do pulo são do resolvedor (as peças da MP-35, 27/12/2026).
 * - BLOCO DE PRÊMIO (`?`): um bloco sólido por peça; a cabeçada (o contato do herói com o bloco no
 *   kernel) dá uma moeda e tira o bloco da fase.
 * - PODER: o cogumelo deixa o herói forte e a estrela, invencível por 10 s (`forma`,
 *   `protegido-ate`); forte, o herói quebra o tijolo (`B`) de cabeçada, e machucado ele volta a
 *   pequeno e pisca 1,5 s em vez de voltar ao ponto de retorno.
 * - ESPINHOS (`^`, zona da célula do centro), QUEDA para fora da fase e TEMPO da fase: o herói
 *   pequeno volta ao ponto de retorno dele (o começo da fase ou o último ponto de retorno que tocou).
 * - PLATAFORMA MÓVEL: cinemática, vai e volta com o período e o curso da campanha.
 * - SAÍDA: um herói na saída leva TODOS para a próxima fase (`nextStage`); a última fase encerra
 *   a partida. A saída secreta e o portal levam à fase secreta (`secretStage`), como na campanha.
 * - PLACA: só de desenho; não entra no kernel.
 * - INIMIGOS (MP-35, parte 2): o terrestre, o com espinhos, o casco, o voador e o guardião, cada
 *   tipo com o controle do kernel que anda como a campanha (`tiles2d.rs`: a beirada, a parede, a
 *   gravidade só com apoio por cima, o casco chutado, o seno do relógio da fase). A pisada, o quique
 *   e o dano saem no passo do kernel; o estado de cada um (direção, "no chão", casco, graça do chute,
 *   vida) são os campos dele. Só os inimigos da fase em que a partida está existem: entrar numa
 *   fase tira os inimigos e põe os dela de novo, no lugar de começo (`proLoadStage`).
 * - SAÍDA QUE PEDE O GUARDIÃO: com guardião vivo na fase, empurra o herói para antes dela, como a
 *   campanha; sem guardião, leva todos à próxima fase.
 *
 * - GATILHOS da fase: uma caixa sensora por gatilho; o primeiro herói que encosta dispara, uma vez
 *   por entrada na fase, e o número dele vai a todas as telas (`aventura-gatilhos`), que avisam o
 *   projeto como a campanha (`onCampaignEvent`, pela porta nativa `campaign.emit`).
 * - OS OUTROS AVISOS da campanha ao projeto (coleta, bloco, ponto de retorno, fase, fim, guardião e
 *   saída bloqueada): cada um é um número em `aventura-avisos` (`campaignNotice`), escrito no tick
 *   em que a partida decide; cada tela avisa o projeto pela porta nativa (`campaign.notify`). O
 *   guardião sai do mundo no passo do kernel: a tela avisa com o número que ele leva no campo.
 *
 * O que não cabe é RECUSADO com a fase, a peça e o que fazer (`CampaignKernelIssue`): fases demais
 * e o que passar dos limites do kernel. A recusa nunca muda o projeto.
 */
import {
  type CollisionAsset,
  compileCollisionMap,
  type EntityInstance,
  estimateRuleCost,
  MULTIPLAYER_LIMITS_V1,
  type RulesArtifact,
  validateRules,
} from '@sistemazero/core/multiplayer'
import { CAMPAIGN_ENTITY_CATALOG } from '../../game-2d-advanced/campaignEntityCatalog'
import { CAMPAIGN_PHYSICS } from '../../game-2d-advanced/campaignPhysics'
import { normalizeCampaignStage } from '../../game-2d-advanced/campaignSchema'
import type { GameKitCampaignStage } from '../../game-2d-advanced/runtimeContract'
import {
  CAMPAIGN_SIZES_PX,
  campaignKernelPhysics,
  GAME_2D_ADVANCED_PIXELS_PER_UNIT,
  type Game2dAdvancedKernelPhysics,
} from './game2dAdvancedPhysics'

const limits = MULTIPLAYER_LIMITS_V1
const PX = GAME_2D_ADVANCED_PIXELS_PER_UNIT

export * from './game2dAdvancedCampaignIds'

import {
  CAMPAIGN_BOSS_ALIVE_GLOBAL,
  CAMPAIGN_BRICK_DEFINITION,
  CAMPAIGN_CHECKPOINT_TOUCHED,
  CAMPAIGN_COIN_DEFINITION,
  CAMPAIGN_COINS_GLOBAL,
  CAMPAIGN_ENEMY_DEFINITIONS,
  CAMPAIGN_FORM_FIELD,
  CAMPAIGN_GEM_DEFINITION,
  CAMPAIGN_GEMS_GLOBAL,
  CAMPAIGN_HERO_DEFINITION,
  CAMPAIGN_MOVE_ACTION,
  CAMPAIGN_NOTICE_FIELD,
  CAMPAIGN_NOTICE_MAX,
  CAMPAIGN_NOTICES_GLOBAL,
  CAMPAIGN_PLATFORM_DEFINITION,
  CAMPAIGN_POWER_DEFINITION,
  CAMPAIGN_PRIZE_DEFINITION,
  CAMPAIGN_RETURN_X,
  CAMPAIGN_RETURN_Y,
  CAMPAIGN_RULE_PREFIX,
  CAMPAIGN_SHIELD_FIELD,
  CAMPAIGN_STAGE_ENTITY_SLOTS,
  CAMPAIGN_STAGE_REASONS,
  CAMPAIGN_STAGE_STRIDE,
  CAMPAIGN_STAR_FIELD,
  CAMPAIGN_TAKEN_FIELD,
  CAMPAIGN_TRIGGER_DEFINITION,
  CAMPAIGN_TRIGGER_FIRED,
  CAMPAIGN_TRIGGER_NUMBER,
  CAMPAIGN_TRIGGERS_GLOBAL,
  CAMPAIGN_ZONE_PREFIXES,
  type CampaignEnemyKind,
  type CampaignNoticeKind,
  campaignNotice,
  campaignPhaseId,
  campaignStageOffset,
} from './game2dAdvancedCampaignIds'

/** O que a aventura declarou no projeto (só literais, lidos pelo compilador). */
export interface CampaignDeclaration {
  readonly campaign: {
    readonly id: string
    readonly firstStage: string
    /** As gemas que completam a jornada (`requiredGems`; o aviso `fim` diz se completou). */
    readonly requiredGems?: number
  } | null
  readonly stages: readonly unknown[]
  /** A fase de `startCampaign("…")`; sem argumento ou sem a chamada, a primeira da aventura. */
  readonly start: string | null
}

export type CampaignKernelIssueCode =
  | 'CAMPAIGN_INVALID'
  | 'CAMPAIGN_TILE_UNSUPPORTED'
  | 'CAMPAIGN_ENTITY_UNSUPPORTED'
  | 'CAMPAIGN_TRIGGER_UNSUPPORTED'
  | 'CAMPAIGN_RULES_CONFLICT'
  | 'CAMPAIGN_SPAWN_BLOCKED'
  | 'CAMPAIGN_BUDGET_EXCEEDED'

export interface CampaignKernelIssue {
  readonly code: CampaignKernelIssueCode
  /** A fase da aventura em que está o problema (o id que a criança deu), quando há uma. */
  readonly stageId: string | null
  /** A peça (`linha 3, coluna 12`) ou o personagem (`inimigo-1`) da fase. */
  readonly place: string | null
  readonly message: string
  readonly suggestion: string
}

/** Uma fase no mundo do kernel: onde ela começa e onde os heróis nascem. */
export interface CampaignStageLayout {
  readonly stageId: string
  readonly phaseId: string
  /** O canto inferior esquerdo da fase no kernel (x); o fundo de toda fase fica no y = 0. */
  readonly offsetX: number
  readonly width: number
  readonly height: number
  /** O centro de cada herói (vagas 1 a 4) ao entrar na fase. */
  readonly spawns: readonly (readonly [number, number])[]
}

export interface CampaignKernelLayout {
  readonly version: 1
  readonly startStageId: string
  readonly stages: readonly CampaignStageLayout[]
}

export type CampaignRulesResult =
  | { readonly ok: true; readonly rules: RulesArtifact; readonly layout: CampaignKernelLayout }
  | { readonly ok: false; readonly issues: readonly CampaignKernelIssue[] }

type Json = Record<string, unknown>
type Box = { center: [number, number, number]; halfExtents: [number, number, number] }

const SOLID_TILES = new Set(['#', 'B'])
/** O que segura o herói ao nascer: as peças sólidas e o bloco de prêmio (`PRO_TILE_SOLID`). */
const BLOCKING_TILES = new Set(['#', 'B', '?'])
/**
 * As zonas das peças, na ordem em que entram no mundo: o controle diz ao corpo de peças o que a
 * célula é (`tiles2d.rs`); os espinhos são a zona simples (o herói encosta pela célula do centro).
 */
const ZONE_CONTROLLERS = [
  ['^', 'tile-zone', 'espinhos'],
  ['~', 'tile-water', 'água'],
  ['H', 'tile-ladder', 'escada'],
  ['=', 'tile-one-way', 'plataforma de passar por baixo'],
] as const
const SUPPORTED_ENTITIES = new Set([
  'hero',
  'coin',
  'gem',
  'movingPlatform',
  'checkpoint',
  'exit',
  'secretExit',
  'portal',
  'sign',
  'powerup',
  'walker',
  'spiky',
  'shell',
  'flyer',
  'boss',
])
/** O controle do kernel de cada inimigo (`tiles2d.rs`). */
const ENEMY_CONTROLLERS: Readonly<Record<CampaignEnemyKind, string>> = {
  walker: 'tile-walker',
  spiky: 'tile-spiky',
  shell: 'tile-shell',
  flyer: 'tile-flyer',
  boss: 'tile-boss',
}
const isEnemy = (kind: string): kind is CampaignEnemyKind => kind in CAMPAIGN_ENEMY_DEFINITIONS
/** O casco anda (1), recolhido (2), chutado (3); o kernel escreve a fase dele neste campo. */
const SHELL_WALKING = 1
/** A velocidade, o alcance e a vida que a campanha usa (`proStepCampaignEntity`). */
const enemyNumber = (props: Readonly<Record<string, unknown>> | undefined, key: string) => {
  const value = props?.[key]
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined
}
/** Tamanhos da campanha (`proEntityFromSpec`), em px. */
const ENTITY_SIZE_PX: Readonly<Record<string, { w: number; h: number }>> = {
  coin: CAMPAIGN_SIZES_PX.coin,
  gem: CAMPAIGN_SIZES_PX.coin,
  movingPlatform: CAMPAIGN_SIZES_PX.movingPlatform,
  checkpoint: { w: 14, h: 14 },
  powerup: { w: 14, h: 14 },
  exit: { w: 14, h: 14 },
  secretExit: { w: 14, h: 14 },
  portal: { w: 14, h: 14 },
}
/** A campanha machuca quem passa 2 tiles (32 px) abaixo do fundo da fase (o TOPO do herói). */
const FALL_LIMIT = -32 / PX
/** O pisca do dano e a estrela da campanha, em ticks do kernel (`piscaAoLevarDano`, `duracaoDaEstrela`). */
const HURT_SHIELD_TICKS = Math.round(1.5 * limits.authoritativeHz)
const STAR_SHIELD_TICKS = Math.round(10 * limits.authoritativeHz)
/** As vagas nascem lado a lado, um tile entre elas: primeiro à esquerda do herói da fase. */
const SPAWN_STEPS = [0, -1, -2, -3, 1, 2, 3, -4, 4, -5, 5]
const MAX_STAGES = 16

const lit = (value: unknown) => ({ kind: 'literal', value })
/** O detalhe dos avisos de um personagem da fase: a fase e a posição dele na lista dela. */
const entityNotice = (stageIndex: number, entityIndex: number) =>
  stageIndex * CAMPAIGN_STAGE_ENTITY_SLOTS + entityIndex
const fixed = (entityId: number) => ({ kind: 'fixed', entityId, generation: 1 })
const NUMBER = {
  kind: 'number',
  minimum: -limits.maxNumericMagnitude,
  maximum: limits.maxNumericMagnitude,
}

function issue(
  code: CampaignKernelIssueCode,
  stageId: string | null,
  place: string | null,
  message: string,
  suggestion: string,
): CampaignKernelIssue {
  return { code, stageId, place, message, suggestion }
}
function refuse(...issues: CampaignKernelIssue[]): CampaignRulesResult {
  return Object.freeze({ ok: false, issues: Object.freeze(issues) })
}

/** Junta as peças sólidas em caixas: corridas por linha, depois as corridas iguais empilhadas. */
export function campaignSolidBoxes(
  stage: Pick<GameKitCampaignStage, 'tiles' | 'width' | 'height'>,
  offsetX: number,
  tiles: ReadonlySet<string> = SOLID_TILES,
): Box[] {
  const open = new Map<string, { c0: number; c1: number; r0: number; r1: number }>()
  const done: { c0: number; c1: number; r0: number; r1: number }[] = []
  for (let row = 0; row < stage.height; row++) {
    const line = stage.tiles[row] ?? ''
    const runs: [number, number][] = []
    for (let column = 0; column < stage.width; column++) {
      if (!tiles.has(line.charAt(column))) continue
      const last = runs[runs.length - 1]
      if (last && last[1] === column - 1) last[1] = column
      else runs.push([column, column])
    }
    const keys = new Set(runs.map(([a, b]) => `${a}:${b}`))
    for (const [key, rect] of open)
      if (!keys.has(key)) {
        done.push(rect)
        open.delete(key)
      }
    for (const [c0, c1] of runs) {
      const key = `${c0}:${c1}`
      const rect = open.get(key)
      if (rect) rect.r1 = row
      else open.set(key, { c0, c1, r0: row, r1: row })
    }
  }
  done.push(...open.values())
  return done.map(({ c0, c1, r0, r1 }) => ({
    center: [offsetX + (c0 + c1 + 1) / 2, stage.height - (r0 + r1 + 1) / 2, 0],
    halfExtents: [(c1 - c0 + 1) / 2, (r1 - r0 + 1) / 2, 0],
  }))
}

/** O centro, no kernel, de uma caixa da fase dada pelo canto superior esquerdo em px. */
function stagePoint(
  stage: GameKitCampaignStage,
  offsetX: number,
  leftPx: number,
  topPx: number,
  size: { w: number; h: number },
): [number, number] {
  return [offsetX + (leftPx + size.w / 2) / PX, stage.height - (topPx + size.h / 2) / PX]
}

function tileAt(stage: GameKitCampaignStage, column: number, row: number): string {
  if (row < 0 || row >= stage.height || column < 0 || column >= stage.width) return '.'
  return stage.tiles[row]!.charAt(column)
}

/** O herói (12 × 15 px) com o canto em (x, y) px cabe sem encostar em peça sólida? */
function heroFits(stage: GameKitCampaignStage, x: number, y: number): boolean {
  const { w, h } = CAMPAIGN_SIZES_PX.hero
  for (let row = Math.floor(y / PX); row <= Math.floor((y + h - 1) / PX); row++)
    for (let column = Math.floor(x / PX); column <= Math.floor((x + w - 1) / PX); column++)
      if (BLOCKING_TILES.has(tileAt(stage, column, row))) return false
  return true
}

/** Efeitos de uma ação ou de um ramo: até 32 (`ActionDefinition.effects`). */
const MAX_EFFECTS = 32
/** Muitos efeitos em grupos de até 32, cada grupo num `if` sempre verdadeiro, na mesma ordem. */
function grouped(effects: Json[]): Json[] {
  if (effects.length <= MAX_EFFECTS) return effects
  const groups: Json[] = []
  for (let start = 0; start < effects.length; start += MAX_EFFECTS)
    groups.push({
      kind: 'if',
      condition: lit(true),
      onTrue: effects.slice(start, start + MAX_EFFECTS),
      onFalse: [],
    })
  return grouped(groups)
}

/** Quanto o herói anda no ar antes de passar do fundo da fase: o vão depois de uma fase. */
export function campaignGapAfter(height: number, physics: Game2dAdvancedKernelPhysics): number {
  const gravity = physics.hero.gravityScale * 9.81
  const fallTime = Math.sqrt((2 * (height - FALL_LIMIT + physics.jumpHeight)) / gravity)
  const jumpTime = (2 * physics.hero.jumpSpeed) / gravity
  return Math.ceil(physics.hero.moveSpeed * (fallTime + jumpTime)) + 2
}

/**
 * As regras da partida com a aventura: as definições, o estado inicial, as fases e as ações da
 * aventura entram junto das regras da criança, que não podem ter os próprios heróis nem fases.
 * O resultado passa pelo validador do Core.
 */
export async function withCampaignStages(
  rules: unknown,
  declaration: CampaignDeclaration,
  physics: Game2dAdvancedKernelPhysics = campaignKernelPhysics(),
): Promise<CampaignRulesResult> {
  const parsed = validateRules(rules)
  if (!parsed.ok)
    return refuse(
      issue(
        'CAMPAIGN_RULES_CONFLICT',
        null,
        null,
        'As regras do jogo junto não estão prontas.',
        'Confira os blocos do Multiplayer antes de juntar a aventura.',
      ),
    )
  const base = parsed.value
  if (base.dimension !== '2d')
    return refuse(
      issue(
        'CAMPAIGN_RULES_CONFLICT',
        null,
        null,
        'A aventura é do Jogo 2D Avançado e precisa das regras em 2D.',
        'Use a configuração 2D do Multiplayer.',
      ),
    )
  if (!declaration.campaign)
    return refuse(
      issue(
        'CAMPAIGN_INVALID',
        null,
        null,
        'A aventura tem fases, mas não foi preparada.',
        'Use o bloco "preparar a aventura" antes das fases.',
      ),
    )
  const reserved = [
    ...base.entities.map((d) => d.id),
    ...base.actions.map((a) => a.id),
    ...base.globals.map((g) => g.id),
    ...base.objectives.map((o) => o.id),
    ...base.phases.map((p) => p.id),
  ].find((id) => id.startsWith(CAMPAIGN_RULE_PREFIX))
  if (reserved)
    return refuse(
      issue(
        'CAMPAIGN_RULES_CONFLICT',
        null,
        null,
        `O nome "${reserved}" é reservado à aventura.`,
        'Dê outro nome a essa parte das regras.',
      ),
    )
  if (base.entities.some((definition) => definition.owner === 'player'))
    return refuse(
      issue(
        'CAMPAIGN_RULES_CONFLICT',
        null,
        null,
        'Na aventura, os heróis dos jogadores são os heróis da aventura.',
        'Tire das regras o personagem dos jogadores; cada vaga ganha o herói da aventura.',
      ),
    )
  if (base.phases.length !== 1)
    return refuse(
      issue(
        'CAMPAIGN_RULES_CONFLICT',
        null,
        null,
        'Na aventura, as fases da partida são as fases da aventura.',
        'Deixe uma fase só nas regras do Multiplayer; a aventura cria uma para cada fase dela.',
      ),
    )

  // As fases, conferidas pela mesma régua do motor e na ordem em que a criança definiu (a última
  // definição de um id vale, como em `defineCampaignStage`).
  const byId = new Map<string, GameKitCampaignStage>()
  const order: string[] = []
  for (const raw of declaration.stages) {
    const stage = normalizeCampaignStage(raw)
    if (!stage)
      return refuse(
        issue(
          'CAMPAIGN_INVALID',
          raw && typeof raw === 'object' && typeof (raw as Json).id === 'string'
            ? String((raw as Json).id)
            : null,
          null,
          'Uma fase da aventura não pôde ser usada.',
          'Confira tamanho, peças, personagens e gatilhos da fase.',
        ),
      )
    if (!byId.has(stage.id)) order.push(stage.id)
    byId.set(stage.id, stage)
  }
  const firstStage = declaration.campaign.firstStage
  if (!byId.has(firstStage))
    return refuse(
      issue(
        'CAMPAIGN_INVALID',
        firstStage,
        null,
        `A primeira fase "${firstStage}" não foi definida.`,
        'Defina a fase com o bloco de fase ou escolha outra primeira fase.',
      ),
    )
  const startStageId = declaration.start ?? firstStage
  if (!byId.has(startStageId))
    return refuse(
      issue(
        'CAMPAIGN_INVALID',
        startStageId,
        null,
        `A aventura começa na fase "${startStageId}", que não foi definida.`,
        'Comece a aventura por uma fase definida.',
      ),
    )
  if (order.length > MAX_STAGES)
    return refuse(
      issue(
        'CAMPAIGN_BUDGET_EXCEEDED',
        order[MAX_STAGES]!,
        null,
        `A aventura tem ${order.length} fases; o jogo junto aceita até ${MAX_STAGES}.`,
        'Separe a aventura em partes menores ou tire algumas fases.',
      ),
    )
  const stages = order.map((id) => byId.get(id)!)
  const indexOf = new Map(order.map((id, index) => [id, index]))

  // Tudo o que não cabe, de todas as fases, de uma vez: a criança vê a lista inteira.
  const issues: CampaignKernelIssue[] = []
  for (const stage of stages) {
    for (const entity of stage.entities) {
      if (!SUPPORTED_ENTITIES.has(entity.kind)) {
        const label = CAMPAIGN_ENTITY_CATALOG[entity.kind].label.toLowerCase()
        issues.push(
          issue(
            'CAMPAIGN_ENTITY_UNSUPPORTED',
            stage.id,
            entity.id,
            `O personagem "${label}" ainda não entra no jogo junto.`,
            `Tire "${entity.id}" da fase "${stage.id}" para jogar junto.`,
          ),
        )
      }
    }
    for (const key of ['nextStage', 'secretStage'] as const) {
      const target = stage[key]
      if (target && !byId.has(target))
        issues.push(
          issue(
            'CAMPAIGN_INVALID',
            stage.id,
            null,
            `A fase "${stage.id}" leva à fase "${target}", que não foi definida.`,
            'Defina a fase seguinte ou escolha outra.',
          ),
        )
    }
  }
  if (issues.length) return refuse(...issues)

  // O mundo: as fases lado a lado, cada uma com o vão da queda mais longa depois dela.
  const layouts: CampaignStageLayout[] = []
  for (const [index, stage] of stages.entries()) {
    const cursor = campaignStageOffset(index)
    // Nunca acontece com os limites da fase (512 × 512); a conta fica para um limite novo.
    if (stage.width + campaignGapAfter(stage.height, physics) > CAMPAIGN_STAGE_STRIDE)
      return refuse(
        issue(
          'CAMPAIGN_BUDGET_EXCEEDED',
          stage.id,
          null,
          `A fase "${stage.id}" é grande demais para jogar junto.`,
          'Use uma fase mais estreita ou mais baixa.',
        ),
      )
    const hero = stage.entities.find((entity) => entity.kind === 'hero')
    const hx = hero ? hero.x * PX : PX
    const hy = hero ? hero.y * PX : PX
    const spawns: [number, number][] = []
    for (const step of SPAWN_STEPS) {
      if (spawns.length === limits.playersPerRoom) break
      const x = hx + step * PX
      // O herói da fase nasce onde a criança pôs, mesmo encostado (como na campanha).
      if (step !== 0 && !heroFits(stage, x, hy)) continue
      spawns.push(stagePoint(stage, cursor, x, hy, CAMPAIGN_SIZES_PX.hero))
    }
    if (spawns.length < limits.playersPerRoom)
      return refuse(
        issue(
          'CAMPAIGN_SPAWN_BLOCKED',
          stage.id,
          hero?.id ?? null,
          `No começo da fase "${stage.id}" não cabem quatro heróis.`,
          'Deixe espaço livre dos lados do herói da fase (um tile para cada jogador).',
        ),
      )
    layouts.push({
      stageId: stage.id,
      phaseId: campaignPhaseId(index),
      offsetX: cursor,
      width: stage.width,
      height: stage.height,
      spawns,
    })
  }

  // Ids de entidade depois dos das regras da criança.
  let nextId =
    base.initialState.entities.reduce((max, entity) => Math.max(max, entity.entityId), 0) + 1
  const take = () => nextId++
  const start = layouts[indexOf.get(startStageId)!]!
  const heroIds = start.spawns.map(() => take())
  // Com poder na aventura o herói tem forma (pequeno, forte, invencível) e o tijolo quebra.
  const forms = stages.some((stage) => stage.entities.some((entity) => entity.kind === 'powerup'))

  const body = (sensor: boolean, overrides: Partial<Record<string, number>> = {}) => ({
    sensor,
    gravityScale: 0,
    friction: 0,
    restitution: 0,
    linearDamping: 0,
    angularDamping: 0,
    moveSpeed: 0,
    jumpSpeed: 0,
    maxSpeed: 1,
    ...overrides,
  })
  const box = (id: string, size: { w: number; h: number }): CollisionAsset => ({
    kind: 'box',
    id,
    halfExtents: [size.w / PX / 2, size.h / PX / 2, 0],
  })
  const collider = (assetId: string) => [
    {
      id: 'corpo',
      assetId,
      position: [0, 0, 0] as [number, number, number],
      rotation: [0, 0, 0, 1] as [number, number, number, number],
    },
  ]
  const instance = (
    entityId: number,
    definitionId: string,
    position: readonly [number, number],
    fields: { fieldId: string; value: unknown }[] = [],
    ownerSlot: 1 | 2 | 3 | 4 | null = null,
  ): EntityInstance =>
    ({
      entityId,
      generation: 1,
      definitionId,
      ownerSlot,
      position: [position[0], position[1], 0],
      rotation: [0, 0, 0, 1],
      fields,
      playerBinding: ownerSlot !== null,
    }) as EntityInstance

  const assets: CollisionAsset[] = [
    box('aventura-heroi-forma', CAMPAIGN_SIZES_PX.hero),
    box('aventura-moeda-forma', CAMPAIGN_SIZES_PX.coin),
    box('aventura-plataforma-forma', CAMPAIGN_SIZES_PX.movingPlatform),
    box('aventura-marca-forma', ENTITY_SIZE_PX.exit!),
  ]
  const formFields = forms
    ? [
        {
          id: CAMPAIGN_FORM_FIELD,
          scope: 'public',
          valueType: { kind: 'number', minimum: 0, maximum: 2 },
          initialValue: 0,
        },
        { id: CAMPAIGN_SHIELD_FIELD, scope: 'public', valueType: NUMBER, initialValue: 0 },
      ]
    : []
  const definitions: Json[] = [
    {
      id: CAMPAIGN_HERO_DEFINITION,
      owner: 'player',
      bodyKind: 'kinematic',
      controller: 'tile-platformer',
      maxInstances: limits.playersPerRoom,
      fields: [
        ...[CAMPAIGN_RETURN_X, CAMPAIGN_RETURN_Y].map((id) => ({
          id,
          scope: 'public',
          valueType: NUMBER,
          initialValue: 0,
        })),
        ...formFields,
      ],
      physics: body(false, { ...physics.adventureHero }),
      colliders: collider('aventura-heroi-forma'),
    },
  ]
  const initial: EntityInstance[] = heroIds.map((entityId, index) => {
    const spawn = start.spawns[index]!
    return instance(
      entityId,
      CAMPAIGN_HERO_DEFINITION,
      spawn,
      [
        { fieldId: CAMPAIGN_RETURN_X, value: spawn[0] },
        { fieldId: CAMPAIGN_RETURN_Y, value: spawn[1] },
      ],
      (index + 1) as 1 | 2 | 3 | 4,
    )
  })

  // Moedas, gemas, poderes, plataformas e marcas (ponto de retorno, saída, saída secreta, portal).
  const coins: number[] = []
  const gems: number[] = []
  const powers: number[] = []
  const platforms: {
    id: number
    at: readonly [number, number]
    start: number
    range: number
    speed: number
  }[] = []
  const marks = new Map<string, Json>()
  /** O aviso `checkpoint` de cada ponto de retorno (a entidade fixa dele). */
  const checkpointNotices = new Map<number, number>()
  const stageMarks: {
    checkpoints: number[]
    exits: number[]
    /** As saídas que pedem o guardião derrotado (`requiresBoss`). */
    bossExits: number[]
    secrets: number[]
  }[] = []
  for (const [index, stage] of stages.entries()) {
    const layout = layouts[index]!
    const own = {
      checkpoints: [] as number[],
      exits: [] as number[],
      bossExits: [] as number[],
      secrets: [] as number[],
    }
    stageMarks.push(own)
    for (const [entityIndex, entity] of stage.entities.entries()) {
      const size = ENTITY_SIZE_PX[entity.kind]
      if (!size) continue
      const at = stagePoint(stage, layout.offsetX, entity.x * PX, entity.y * PX, size)
      const entityId = take()
      const notice = (kind: CampaignNoticeKind) => ({
        fieldId: CAMPAIGN_NOTICE_FIELD,
        value: campaignNotice(kind, entityNotice(index, entityIndex)),
      })
      if (entity.kind === 'coin' || entity.kind === 'gem') {
        ;(entity.kind === 'coin' ? coins : gems).push(entityId)
        initial.push(
          instance(
            entityId,
            entity.kind === 'coin' ? CAMPAIGN_COIN_DEFINITION : CAMPAIGN_GEM_DEFINITION,
            at,
            [notice('coleta')],
          ),
        )
      } else if (entity.kind === 'powerup') {
        // A estrela é o poder de variante "invencivel"; o resto é o cogumelo (`proStepCampaignEntity`).
        powers.push(entityId)
        initial.push(
          instance(entityId, CAMPAIGN_POWER_DEFINITION, at, [
            ...(entity.variant === 'invencivel'
              ? [{ fieldId: CAMPAIGN_STAR_FIELD, value: true }]
              : []),
            notice('coleta'),
          ]),
        )
      } else if (entity.kind === 'movingPlatform') {
        const range = Math.max(16, Number(entity.props?.range ?? 64))
        const speed = Math.max(0.2, Number(entity.props?.speed ?? 1))
        // Velocidade média do seno da campanha: mesmo período (2π/velocidade) e mesmo curso.
        // A instância entra depois, com os campos (a rapidez depende da plataforma mais rápida).
        platforms.push({
          id: entityId,
          at,
          start: at[0],
          range: range / PX,
          speed: (2 * range * speed) / Math.PI / PX,
        })
      } else {
        const kind =
          entity.kind === 'checkpoint'
            ? 'aventura-retorno'
            : entity.kind === 'exit'
              ? 'aventura-saida'
              : 'aventura-saida-secreta'
        marks.set(kind, {
          id: kind,
          owner: 'world',
          bodyKind: 'static',
          controller: 'none',
          maxInstances: 0,
          // O ponto de retorno avisa o projeto uma vez por entrada na fase (`setCampaignCheckpoint`
          // e a campanha o desliga); o aviso de cada um é fixo.
          fields:
            entity.kind === 'checkpoint'
              ? [
                  {
                    id: CAMPAIGN_CHECKPOINT_TOUCHED,
                    scope: 'public',
                    valueType: { kind: 'boolean' },
                    initialValue: false,
                  },
                ]
              : [],
          physics: body(true),
          colliders: collider('aventura-marca-forma'),
        })
        if (entity.kind === 'checkpoint')
          checkpointNotices.set(
            entityId,
            campaignNotice('checkpoint', entityNotice(index, entityIndex)),
          )
        ;(entity.kind === 'checkpoint'
          ? own.checkpoints
          : entity.kind === 'exit'
            ? entity.props?.requiresBoss === true
              ? own.bossExits
              : own.exits
            : own.secrets
        ).push(entityId)
        initial.push(instance(entityId, kind, at))
      }
    }
  }
  // Os inimigos de cada fase, na ordem da fase: o tipo, onde nasce e os campos (o estado de começo
  // de `proEntityFromSpec`: a velocidade, a direção e a vida com os pisos da campanha). Só os da
  // fase da partida existem; cada definição cabe o maior número de um tipo numa fase.
  type EnemySpawn = {
    kind: CampaignEnemyKind
    at: readonly [number, number]
    fields: { fieldId: string; value: number | boolean }[]
  }
  const stageEnemies: EnemySpawn[][] = stages.map((stage, index) => {
    const layout = layouts[index]!
    const out: EnemySpawn[] = []
    for (const [entityIndex, entity] of stage.entities.entries()) {
      if (!isEnemy(entity.kind)) continue
      const size = entity.kind === 'boss' ? CAMPAIGN_SIZES_PX.boss : CAMPAIGN_SIZES_PX.enemy
      const at = stagePoint(stage, layout.offsetX, entity.x * PX, entity.y * PX, size)
      const props = entity.props as Readonly<Record<string, unknown>> | undefined
      const speed = enemyNumber(props, 'speed')
      const range = enemyNumber(props, 'range')
      const fields: EnemySpawn['fields'] = []
      if (entity.kind === 'flyer' || entity.kind === 'boss') {
        const boss = entity.kind === 'boss'
        fields.push(
          { fieldId: 'velocidade', value: Math.max(boss ? 0.2 : 1, speed ?? (boss ? 1 : 2)) },
          { fieldId: 'alcance', value: Math.max(16, range ?? (boss ? 30 : 48)) / PX },
          { fieldId: 'origem-x', value: at[0] },
          { fieldId: 'origem-y', value: at[1] },
        )
        if (boss) {
          const health = enemyNumber(props, 'health') ?? 6
          fields.push(
            { fieldId: 'vida', value: Math.max(3, health) },
            { fieldId: 'vida-inicial', value: health },
            // O aviso `guardiao` que a tela dá quando ele sai do mundo derrotado.
            {
              fieldId: CAMPAIGN_NOTICE_FIELD,
              value: campaignNotice('guardiao', entityNotice(index, entityIndex)),
            },
          )
        }
      } else {
        fields.push(
          {
            fieldId: 'velocidade',
            value:
              Math.max(
                CAMPAIGN_PHYSICS.inimigoVelocidadeMinima,
                speed ?? CAMPAIGN_PHYSICS.inimigoVelocidade,
              ) / PX,
          },
          { fieldId: 'direcao', value: (enemyNumber(props, 'direction') ?? -1) < 0 ? -1 : 1 },
          { fieldId: 'no-chao', value: false },
        )
        if (entity.kind === 'shell')
          fields.push({ fieldId: 'casco', value: SHELL_WALKING }, { fieldId: 'graca', value: 0 })
      }
      out.push({ kind: entity.kind, at, fields })
    }
    return out
  })
  const enemyKinds = (Object.keys(CAMPAIGN_ENEMY_DEFINITIONS) as CampaignEnemyKind[]).filter(
    (kind) => stageEnemies.some((list) => list.some((enemy) => enemy.kind === kind)),
  )
  /** Quantos de cada tipo cabem: o maior número numa fase. */
  const enemyMax = new Map(
    enemyKinds.map((kind) => [
      kind,
      Math.max(...stageEnemies.map((list) => list.filter((enemy) => enemy.kind === kind).length)),
    ]),
  )
  const numberField = (id: string, minimum: number, maximum: number, initialValue: number) => ({
    id,
    scope: 'public',
    valueType: { kind: 'number', minimum, maximum },
    initialValue,
  })
  const enemyFields = (kind: CampaignEnemyKind): Json[] => {
    const speed = numberField('velocidade', 0, 1000, 0)
    if (kind === 'flyer' || kind === 'boss')
      return [
        speed,
        numberField('alcance', 0, 1000, 0),
        { id: 'origem-x', scope: 'public', valueType: NUMBER, initialValue: 0 },
        { id: 'origem-y', scope: 'public', valueType: NUMBER, initialValue: 0 },
        ...(kind === 'boss'
          ? [
              numberField('vida', 0, 1000, 0),
              numberField('vida-inicial', 0, 1000, 0),
              numberField(CAMPAIGN_NOTICE_FIELD, 0, CAMPAIGN_NOTICE_MAX, 0),
            ]
          : []),
      ]
    return [
      speed,
      numberField('direcao', -1, 1, -1),
      { id: 'no-chao', scope: 'public', valueType: { kind: 'boolean' }, initialValue: false },
      ...(kind === 'shell'
        ? [numberField('casco', 1, 3, SHELL_WALKING), numberField('graca', 0, 1, 0)]
        : []),
    ]
  }
  if (enemyKinds.some((kind) => kind !== 'boss'))
    assets.push(box('aventura-inimigo-forma', CAMPAIGN_SIZES_PX.enemy))
  if (enemyKinds.includes('boss'))
    assets.push(box('aventura-guardiao-forma', CAMPAIGN_SIZES_PX.boss))
  for (const kind of enemyKinds)
    definitions.push({
      id: CAMPAIGN_ENEMY_DEFINITIONS[kind],
      owner: 'world',
      bodyKind: 'kinematic',
      controller: ENEMY_CONTROLLERS[kind],
      maxInstances: enemyMax.get(kind)!,
      fields: enemyFields(kind),
      physics: body(true),
      colliders: collider(kind === 'boss' ? 'aventura-guardiao-forma' : 'aventura-inimigo-forma'),
    })
  for (const enemy of stageEnemies[indexOf.get(startStageId)!]!)
    initial.push(
      instance(
        take(),
        CAMPAIGN_ENEMY_DEFINITIONS[enemy.kind],
        enemy.at,
        enemy.fields.map(({ fieldId, value }) => ({ fieldId, value })),
      ),
    )

  // Os blocos que a cabeçada tira da fase, um por peça: o de prêmio sempre; o tijolo só quando
  // pode quebrar (com poder na aventura). Sem poder, o tijolo é chão como o `#`.
  const blockTiles: readonly (readonly [string, string])[] = forms
    ? [
        ['?', CAMPAIGN_PRIZE_DEFINITION],
        ['B', CAMPAIGN_BRICK_DEFINITION],
      ]
    : [['?', CAMPAIGN_PRIZE_DEFINITION]]
  const blocks = new Map<string, number[]>(blockTiles.map(([, id]) => [id, []]))
  // O aviso `bloco` de cada um: a posição dele entre todos os blocos, fase a fase, linha a linha
  // (a porta nativa conta os mesmos para achar a fase, a coluna e a linha).
  let blockNumber = 0
  for (const [index, stage] of stages.entries()) {
    const layout = layouts[index]!
    for (let row = 0; row < stage.height; row++)
      for (let column = 0; column < stage.width; column++) {
        const tile = stage.tiles[row]!.charAt(column)
        const definitionId = blockTiles.find(([char]) => char === tile)?.[1]
        if (!definitionId) continue
        const entityId = take()
        blocks.get(definitionId)!.push(entityId)
        initial.push(
          instance(
            entityId,
            definitionId,
            [layout.offsetX + column + 0.5, stage.height - row - 0.5],
            [{ fieldId: CAMPAIGN_NOTICE_FIELD, value: campaignNotice('bloco', blockNumber++) }],
          ),
        )
      }
  }
  const noticeField = {
    id: CAMPAIGN_NOTICE_FIELD,
    scope: 'public',
    valueType: { kind: 'number', minimum: 0, maximum: CAMPAIGN_NOTICE_MAX },
    initialValue: 0,
  }
  if ([...blocks.values()].some((ids) => ids.length))
    assets.push(box('aventura-bloco-forma', { w: PX, h: PX }))
  for (const [definitionId, ids] of blocks)
    if (ids.length)
      definitions.push({
        id: definitionId,
        owner: 'world',
        bodyKind: 'static',
        controller: 'none',
        maxInstances: ids.length,
        fields: [noticeField],
        physics: body(false),
        colliders: collider('aventura-bloco-forma'),
      })
  const prizes = blocks.get(CAMPAIGN_PRIZE_DEFINITION)!
  const bricks = blocks.get(CAMPAIGN_BRICK_DEFINITION) ?? []
  const takenField = {
    id: CAMPAIGN_TAKEN_FIELD,
    scope: 'public',
    valueType: { kind: 'boolean' },
    initialValue: false,
  }
  if (coins.length)
    definitions.push({
      id: CAMPAIGN_COIN_DEFINITION,
      owner: 'world',
      bodyKind: 'static',
      controller: 'none',
      maxInstances: coins.length,
      fields: [takenField, noticeField],
      physics: body(true),
      colliders: collider('aventura-moeda-forma'),
    })
  if (gems.length)
    definitions.push({
      id: CAMPAIGN_GEM_DEFINITION,
      owner: 'world',
      bodyKind: 'static',
      controller: 'none',
      maxInstances: gems.length,
      fields: [takenField, noticeField],
      physics: body(true),
      colliders: collider('aventura-moeda-forma'),
    })
  if (powers.length)
    definitions.push({
      id: CAMPAIGN_POWER_DEFINITION,
      owner: 'world',
      bodyKind: 'static',
      controller: 'none',
      maxInstances: powers.length,
      fields: [
        takenField,
        {
          id: CAMPAIGN_STAR_FIELD,
          scope: 'public',
          valueType: { kind: 'boolean' },
          initialValue: false,
        },
        noticeField,
      ],
      physics: body(true),
      colliders: collider('aventura-marca-forma'),
    })
  const fastest = Math.max(0, ...platforms.map((platform) => platform.speed))
  if (platforms.length) {
    definitions.push({
      id: CAMPAIGN_PLATFORM_DEFINITION,
      owner: 'world',
      bodyKind: 'kinematic',
      controller: 'top-down',
      maxInstances: platforms.length,
      fields: [
        { id: 'inicio', scope: 'public', valueType: NUMBER, initialValue: 0 },
        { id: 'alcance', scope: 'public', valueType: NUMBER, initialValue: 0 },
        {
          id: 'rapidez',
          scope: 'public',
          valueType: { kind: 'number', minimum: 0, maximum: 1 },
          initialValue: 1,
        },
        {
          id: 'direcao',
          scope: 'public',
          valueType: { kind: 'number', minimum: -1, maximum: 1 },
          initialValue: 1,
        },
      ],
      // A carona vem do atrito (o kernel combina pela média): plataforma 2, herói 0.
      physics: body(false, { friction: 2, moveSpeed: fastest, maxSpeed: fastest * 2 }),
      colliders: collider('aventura-plataforma-forma'),
    })
    for (const platform of platforms)
      initial.push(
        instance(platform.id, CAMPAIGN_PLATFORM_DEFINITION, platform.at, [
          { fieldId: 'inicio', value: platform.start },
          { fieldId: 'alcance', value: platform.range },
          { fieldId: 'rapidez', value: platform.speed / fastest },
        ]),
      )
  }
  for (const definition of marks.values()) {
    const kind = String(definition.id)
    definition.maxInstances = initial.filter((entry) => entry.definitionId === kind).length
    definitions.push(definition)
  }

  // Os gatilhos da fase: uma caixa sensora por gatilho com área (o de largura ou altura zero nunca
  // dispara, como na campanha). O número de cada gatilho é a posição dele na lista de todos os
  // gatilhos das fases, na ordem do projeto: a porta nativa acha o mesmo (`campaign.emit`).
  const triggerShapes = new Map<string, { id: string; count: number }>()
  const stageTriggers: { entityId: number; number: number }[][] = stages.map(() => [])
  let triggerTotal = 0
  for (const [index, stage] of stages.entries()) {
    const layout = layouts[index]!
    for (const trigger of stage.triggers) {
      triggerTotal++
      if (!(trigger.w > 0 && trigger.h > 0)) continue
      const key = `${trigger.w}x${trigger.h}`
      let shape = triggerShapes.get(key)
      if (!shape) {
        shape = { id: `${CAMPAIGN_TRIGGER_DEFINITION}-${triggerShapes.size + 1}`, count: 0 }
        triggerShapes.set(key, shape)
        assets.push({
          kind: 'box',
          id: `${shape.id}-forma`,
          halfExtents: [trigger.w / 2, trigger.h / 2, 0],
        })
      }
      shape.count++
      const entityId = take()
      stageTriggers[index]!.push({ entityId, number: triggerTotal })
      initial.push(
        instance(
          entityId,
          shape.id,
          [layout.offsetX + trigger.x + trigger.w / 2, stage.height - trigger.y - trigger.h / 2],
          [{ fieldId: CAMPAIGN_TRIGGER_NUMBER, value: triggerTotal }],
        ),
      )
    }
  }
  for (const shape of triggerShapes.values())
    definitions.push({
      id: shape.id,
      owner: 'world',
      bodyKind: 'static',
      controller: 'none',
      maxInstances: shape.count,
      fields: [
        {
          id: CAMPAIGN_TRIGGER_FIRED,
          scope: 'public',
          valueType: { kind: 'boolean' },
          initialValue: false,
        },
        {
          id: CAMPAIGN_TRIGGER_NUMBER,
          scope: 'public',
          valueType: { kind: 'number', minimum: 0, maximum: triggerTotal },
          initialValue: 0,
        },
      ],
      physics: body(true),
      colliders: collider(`${shape.id}-forma`),
    })

  // O chão de todas as fases, em caixas sem atrito; os espinhos, a água, a escada e a plataforma
  // de passar por baixo, em zonas das peças (sensores que o resolvedor do herói lê pela célula).
  const solidTiles = forms ? new Set(['#']) : SOLID_TILES
  const solid: Box[] = []
  for (const [index, stage] of stages.entries())
    solid.push(...campaignSolidBoxes(stage, layouts[index]!.offsetX, solidTiles))
  const cost = estimateRuleCost(base)
  const colliderBudget = Math.max(
    0,
    limits.maxColliders -
      cost.maxColliders -
      definitions.reduce(
        (n, d) => n + Number(d.maxInstances) * (d.colliders as unknown[]).length,
        0,
      ),
  )
  const ground = await compileCollisionMap({
    dimension: '2d',
    boxes: solid,
    firstEntityId: nextId,
    colliderBudget,
    friction: 0,
  })
  if (!ground.ok)
    return refuse(
      issue(
        'CAMPAIGN_BUDGET_EXCEEDED',
        null,
        null,
        `O chão das fases tem peças demais para jogar junto (${solid.length} blocos de ${colliderBudget}).`,
        'Use fases menores ou com menos degraus soltos.',
      ),
    )
  nextId += ground.value.entities.length
  let usedColliders = solid.length
  /** As entidades de cada zona (os espinhos entram na regra do perigo). */
  const zoneIds = new Map<string, number[]>()
  for (const [char, controller, label] of ZONE_CONTROLLERS) {
    const boxes: Box[] = []
    for (const [index, stage] of stages.entries())
      boxes.push(...campaignSolidBoxes(stage, layouts[index]!.offsetX, new Set([char])))
    const ids: number[] = []
    zoneIds.set(char, ids)
    if (!boxes.length) continue
    const zones = await compileCollisionMap({
      dimension: '2d',
      boxes,
      firstEntityId: nextId,
      colliderBudget: Math.max(0, colliderBudget - usedColliders),
      friction: 0,
    })
    if (!zones.ok)
      return refuse(
        issue(
          'CAMPAIGN_BUDGET_EXCEEDED',
          null,
          null,
          `As fases têm peças de ${label} soltas demais para jogar junto.`,
          `Junte as peças de ${label} em fileiras ou use fases menores.`,
        ),
      )
    nextId += zones.value.entities.length
    usedColliders += boxes.length
    // Nomes curtos e próprios (o do mapa passa dos 64 caracteres de um id com outro prefixo).
    const prefix = CAMPAIGN_ZONE_PREFIXES[char]
    const renamed = new Map(
      zones.value.assets.map((asset, index) => [asset.id, `${prefix}forma-${index + 1}`]),
    )
    assets.push(...zones.value.assets.map((asset) => ({ ...asset, id: renamed.get(asset.id)! })))
    for (const [index, definition] of zones.value.entities.entries()) {
      const id = `${prefix}${index + 1}`
      definitions.push({
        ...definition,
        id,
        controller,
        physics: { ...definition.physics, sensor: true },
        colliders: definition.colliders.map((c) => ({ ...c, assetId: renamed.get(c.assetId)! })),
      })
      const entry = zones.value.initialState[index]!
      ids.push(entry.entityId)
      initial.push({ ...entry, definitionId: id })
    }
  }
  const spikeIds = zoneIds.get('^')!
  assets.push(...ground.value.assets)
  definitions.push(...(ground.value.entities as unknown as Json[]))
  initial.push(...ground.value.initialState)

  // As ações da aventura.
  /**
   * O herói da vaga, pela vaga (o personagem ligado a ela), e não pelo id do começo: a vaga sem
   * ninguém não tem herói (o kernel só cria o personagem de quem entra) e quem sai e volta ganha
   * outra geração. Ler a posição ou um campo, ou mover, o herói de uma vaga vazia recusa a regra
   * inteira naquele tick: essas partes só rodam com o herói presente (`heroHere`).
   */
  const heroTarget = (slotIndex: number) => ({
    kind: 'player',
    definitionId: CAMPAIGN_HERO_DEFINITION,
    player: lit({ kind: 'player-ref', slot: slotIndex + 1 }),
  })
  const heroHere = (slotIndex: number) => ({ kind: 'exists', target: heroTarget(slotIndex) })
  const field = (target: unknown, fieldId: string) => ({ kind: 'entity-field', target, fieldId })
  const setField = (target: unknown, fieldId: string, value: unknown) => ({
    kind: 'set-entity',
    target,
    fieldId,
    value,
  })
  const elapsedPlus = (ticks: number) => ({
    kind: 'binary',
    op: 'add',
    left: { kind: 'elapsed-ticks' },
    right: lit(ticks),
  })
  const respawn = (target: unknown) => ({
    kind: 'transform',
    target,
    position: [field(target, CAMPAIGN_RETURN_X), field(target, CAMPAIGN_RETURN_Y), lit(0)],
  })
  /**
   * `hurtHeroForm` da campanha, sem vidas: protegido (o pisca do dano ou a estrela), nada; forte ou
   * invencível, volta a pequeno e pisca 1,5 s; pequeno, volta ao ponto de retorno.
   */
  const hurt = (slotIndex: number): unknown[] => {
    const hero = heroTarget(slotIndex)
    if (!forms) return [respawn(hero)]
    return [
      {
        kind: 'if',
        condition: {
          kind: 'binary',
          op: 'lt',
          left: { kind: 'elapsed-ticks' },
          right: field(hero, CAMPAIGN_SHIELD_FIELD),
        },
        onTrue: [],
        onFalse: [
          {
            kind: 'if',
            condition: {
              kind: 'binary',
              op: 'lt',
              left: lit(0),
              right: field(hero, CAMPAIGN_FORM_FIELD),
            },
            onTrue: [
              setField(hero, CAMPAIGN_FORM_FIELD, lit(0)),
              setField(hero, CAMPAIGN_SHIELD_FIELD, elapsedPlus(HURT_SHIELD_TICKS)),
            ],
            onFalse: [respawn(hero)],
          },
        ],
      },
    ]
  }
  const touching = (a: unknown, b: unknown) => ({ kind: 'touching', a, b })
  const or = (items: unknown[]): unknown =>
    items.reduce((left, right) => ({ kind: 'binary', op: 'or', left, right }))
  const and = (left: unknown, right: unknown) => ({ kind: 'binary', op: 'and', left, right })
  const not = (value: unknown) => ({ kind: 'unary', op: 'not', value })
  /** Um aviso da campanha ao projeto: todas as telas recebem o número (`campaign.notify`). */
  const notify = (value: unknown) => ({
    kind: 'set-global',
    fieldId: CAMPAIGN_NOTICES_GLOBAL,
    value,
  })
  /**
   * Todos os heróis vão para o começo da fase (a mesma vaga, o mesmo lugar de sempre) e os gatilhos
   * dela voltam a valer (`proLoadStage` zera os gatilhos disparados); os pontos de retorno dela
   * voltam a avisar, e o projeto recebe o aviso `fase` com o motivo (`next` pela saída, `warp`
   * pela saída secreta e pelo portal).
   */
  const enter = (layout: CampaignStageLayout, reason: 'next' | 'warp') => [
    { kind: 'phase', phaseId: layout.phaseId },
    notify(
      lit(
        campaignNotice(
          'fase',
          layouts.indexOf(layout) * CAMPAIGN_STAGE_REASONS.length +
            CAMPAIGN_STAGE_REASONS.indexOf(reason),
        ),
      ),
    ),
    ...stageTriggers[layouts.indexOf(layout)]!.map(({ entityId }) =>
      setField(fixed(entityId), CAMPAIGN_TRIGGER_FIRED, lit(false)),
    ),
    ...stageMarks[layouts.indexOf(layout)]!.checkpoints.map((entityId) =>
      setField(fixed(entityId), CAMPAIGN_CHECKPOINT_TOUCHED, lit(false)),
    ),
    // Os inimigos da fase que fica saem e os da fase nova nascem no lugar de começo, com o estado
    // de começo (`proLoadStage` refaz as entidades da fase).
    ...enemyKinds.map((kind) => ({
      kind: 'for-entities',
      iteratorId: 'inimigo',
      definitionId: CAMPAIGN_ENEMY_DEFINITIONS[kind],
      maxIterations: enemyMax.get(kind)!,
      body: [{ kind: 'despawn', target: { kind: 'iterated', iteratorId: 'inimigo' } }],
    })),
    ...stageEnemies[layouts.indexOf(layout)]!.map((enemy) => ({
      kind: 'spawn',
      definitionId: CAMPAIGN_ENEMY_DEFINITIONS[enemy.kind],
      owner: null,
      position: [lit(enemy.at[0]), lit(enemy.at[1]), lit(0)],
      fields: enemy.fields.map(({ fieldId, value }) => ({ fieldId, value: lit(value) })),
      bindPlayer: false,
    })),
    ...heroIds.map((_, slotIndex) => {
      const spawn = layout.spawns[slotIndex]!
      return {
        kind: 'if',
        condition: heroHere(slotIndex),
        onTrue: [
          setField(heroTarget(slotIndex), CAMPAIGN_RETURN_X, lit(spawn[0])),
          setField(heroTarget(slotIndex), CAMPAIGN_RETURN_Y, lit(spawn[1])),
          // A fase nova começa sem o pisca nem a estrela (`proLoadStage`); a forma fica.
          ...(forms ? [setField(heroTarget(slotIndex), CAMPAIGN_SHIELD_FIELD, lit(0))] : []),
          {
            kind: 'transform',
            target: heroTarget(slotIndex),
            position: [lit(spawn[0]), lit(spawn[1]), lit(0)],
          },
        ],
        onFalse: [],
      }
    }),
  ]
  const argument = (argumentId: string) => ({ kind: 'argument', argumentId })
  const actions: Json[] = [
    {
      // As teclas da campanha: andar, cima/baixo, correr, o pulo segurado e o aperto do pulo (um
      // tick, para o toque rápido não se perder entre dois ticks). O kernel lê o pulo segurado a
      // cada passo e mede ali o aperto, o buffer e o corte do pulo.
      id: CAMPAIGN_MOVE_ACTION,
      trigger: 'input',
      allowedRoles: ['player'],
      phaseIds: [],
      arguments: [
        { id: 'x', valueType: { kind: 'number', minimum: -1, maximum: 1 } },
        { id: 'y', valueType: { kind: 'number', minimum: -1, maximum: 1 } },
        { id: 'correr', valueType: { kind: 'number', minimum: 0, maximum: 1 } },
        { id: 'segurando', valueType: { kind: 'boolean' } },
        { id: 'pulo', valueType: { kind: 'boolean' } },
      ],
      condition: lit(true),
      effects: [
        {
          kind: 'control',
          target: { kind: 'actor', definitionId: CAMPAIGN_HERO_DEFINITION },
          axes: [argument('x'), argument('y'), argument('correr')],
          jump: or([argument('pulo'), argument('segurando')]),
        },
      ],
    },
  ]
  // Perigo e queda: cada herói se machuca (pequeno, volta ao próprio ponto de retorno).
  const fallLimit = FALL_LIMIT - CAMPAIGN_SIZES_PX.hero.h / PX / 2
  actions.push({
    id: 'aventura-perigo',
    trigger: 'tick',
    allowedRoles: [],
    phaseIds: [],
    arguments: [],
    condition: lit(true),
    effects: heroIds.map((_, slotIndex) => ({
      kind: 'if',
      condition: and(
        heroHere(slotIndex),
        or([
          {
            kind: 'binary',
            op: 'lt',
            left: { kind: 'position', target: heroTarget(slotIndex), axis: 1 },
            right: lit(fallLimit),
          },
          ...spikeIds.map((id) => touching(heroTarget(slotIndex), fixed(id))),
        ]),
      ),
      onTrue: hurt(slotIndex),
      onFalse: [],
    })),
  })
  const collectibles = [
    {
      definitionId: CAMPAIGN_COIN_DEFINITION,
      global: CAMPAIGN_COINS_GLOBAL,
      count: coins.length,
      total: coins.length + prizes.length,
    },
    {
      definitionId: CAMPAIGN_GEM_DEFINITION,
      global: CAMPAIGN_GEMS_GLOBAL,
      count: gems.length,
      total: gems.length,
    },
  ].filter((item) => item.total > 0)
  const globals: Json[] = collectibles.map((item) => ({
    id: item.global,
    scope: 'public',
    valueType: { kind: 'number', minimum: 0, maximum: item.total },
    initialValue: 0,
  }))
  // A saída que pede o guardião olha se há guardião vivo na fase (refeito quando um herói encosta
  // nela; só os inimigos da fase da partida existem). Sem guardião na aventura, ela é sempre aberta.
  const bossGate = enemyKinds.includes('boss') && stageMarks.some((own) => own.bossExits.length > 0)
  if (bossGate)
    globals.push({
      id: CAMPAIGN_BOSS_ALIVE_GLOBAL,
      scope: 'public',
      valueType: { kind: 'boolean' },
      initialValue: stageEnemies[indexOf.get(startStageId)!]!.some(
        (enemy) => enemy.kind === 'boss',
      ),
    })
  globals.push({
    id: CAMPAIGN_NOTICES_GLOBAL,
    scope: 'public',
    valueType: { kind: 'number', minimum: 0, maximum: CAMPAIGN_NOTICE_MAX },
    initialValue: 0,
  })
  if (triggerShapes.size)
    globals.push({
      id: CAMPAIGN_TRIGGERS_GLOBAL,
      scope: 'public',
      valueType: { kind: 'number', minimum: 0, maximum: triggerTotal },
      initialValue: 0,
    })
  const addOne = (global: string) => ({
    kind: 'set-global',
    fieldId: global,
    value: { kind: 'binary', op: 'add', left: { kind: 'global', fieldId: global }, right: lit(1) },
  })
  for (const item of collectibles) {
    if (!item.count) continue
    const iterated = { kind: 'iterated', iteratorId: 'item' }
    actions.push({
      id: `${item.definitionId}-coleta`,
      trigger: 'tick',
      allowedRoles: [],
      phaseIds: [],
      arguments: [],
      condition: lit(true),
      effects: [
        {
          kind: 'for-entities',
          iteratorId: 'item',
          definitionId: item.definitionId,
          maxIterations: item.count,
          body: [
            {
              kind: 'if',
              condition: and(
                not(field(iterated, CAMPAIGN_TAKEN_FIELD)),
                or(heroIds.map((_, slotIndex) => touching(heroTarget(slotIndex), iterated))),
              ),
              onTrue: [
                setField(iterated, CAMPAIGN_TAKEN_FIELD, lit(true)),
                addOne(item.global),
                notify(field(iterated, CAMPAIGN_NOTICE_FIELD)),
              ],
              onFalse: [],
            },
          ],
        },
      ],
    })
  }
  // O bloco de prêmio: a cabeçada de qualquer herói dá uma moeda e tira o bloco (`proBumpTile`).
  if (prizes.length) {
    const iterated = { kind: 'iterated', iteratorId: 'premio' }
    actions.push({
      id: `${CAMPAIGN_PRIZE_DEFINITION}-cabecada`,
      trigger: 'tick',
      allowedRoles: [],
      phaseIds: [],
      arguments: [],
      condition: lit(true),
      effects: [
        {
          kind: 'for-entities',
          iteratorId: 'premio',
          definitionId: CAMPAIGN_PRIZE_DEFINITION,
          maxIterations: prizes.length,
          body: [
            {
              kind: 'if',
              condition: or(
                heroIds.map((_, slotIndex) => touching(heroTarget(slotIndex), iterated)),
              ),
              onTrue: [
                notify(field(iterated, CAMPAIGN_NOTICE_FIELD)),
                { kind: 'despawn', target: iterated },
                addOne(CAMPAIGN_COINS_GLOBAL),
              ],
              onFalse: [],
            },
          ],
        },
      ],
    })
  }
  // O tijolo: só a cabeçada de um herói que não está pequeno o quebra.
  if (bricks.length) {
    const iterated = { kind: 'iterated', iteratorId: 'tijolo' }
    actions.push({
      id: `${CAMPAIGN_BRICK_DEFINITION}-cabecada`,
      trigger: 'tick',
      allowedRoles: [],
      phaseIds: [],
      arguments: [],
      condition: lit(true),
      effects: [
        {
          kind: 'for-entities',
          iteratorId: 'tijolo',
          definitionId: CAMPAIGN_BRICK_DEFINITION,
          maxIterations: bricks.length,
          body: [
            {
              kind: 'if',
              condition: or(
                heroIds.map((_, slotIndex) =>
                  and(touching(heroTarget(slotIndex), iterated), {
                    kind: 'binary',
                    op: 'lt',
                    left: lit(0),
                    right: field(heroTarget(slotIndex), CAMPAIGN_FORM_FIELD),
                  }),
                ),
              ),
              onTrue: [
                notify(field(iterated, CAMPAIGN_NOTICE_FIELD)),
                { kind: 'despawn', target: iterated },
              ],
              onFalse: [],
            },
          ],
        },
      ],
    })
  }
  // O poder: quem encosta primeiro pega; o cogumelo deixa forte e a estrela, invencível por 10 s.
  if (powers.length) {
    const iterated = { kind: 'iterated', iteratorId: 'poder' }
    actions.push({
      id: `${CAMPAIGN_POWER_DEFINITION}-coleta`,
      trigger: 'tick',
      allowedRoles: [],
      phaseIds: [],
      arguments: [],
      condition: lit(true),
      effects: [
        {
          kind: 'for-entities',
          iteratorId: 'poder',
          definitionId: CAMPAIGN_POWER_DEFINITION,
          maxIterations: powers.length,
          body: heroIds.map((_, slotIndex) => ({
            kind: 'if',
            condition: and(
              not(field(iterated, CAMPAIGN_TAKEN_FIELD)),
              touching(heroTarget(slotIndex), iterated),
            ),
            onTrue: [
              setField(iterated, CAMPAIGN_TAKEN_FIELD, lit(true)),
              notify(field(iterated, CAMPAIGN_NOTICE_FIELD)),
              {
                kind: 'if',
                condition: field(iterated, CAMPAIGN_STAR_FIELD),
                onTrue: [
                  setField(heroTarget(slotIndex), CAMPAIGN_FORM_FIELD, lit(2)),
                  setField(
                    heroTarget(slotIndex),
                    CAMPAIGN_SHIELD_FIELD,
                    elapsedPlus(STAR_SHIELD_TICKS),
                  ),
                ],
                onFalse: [setField(heroTarget(slotIndex), CAMPAIGN_FORM_FIELD, lit(1))],
              },
            ],
            onFalse: [],
          })),
        },
      ],
    })
  }
  if (platforms.length) {
    const iterated = { kind: 'iterated', iteratorId: 'plataforma' }
    const x = { kind: 'position', target: iterated, axis: 0 }
    const edge = (op: 'add' | 'subtract') => ({
      kind: 'binary',
      op,
      left: field(iterated, 'inicio'),
      right: field(iterated, 'alcance'),
    })
    actions.push({
      id: 'aventura-plataformas',
      trigger: 'tick',
      allowedRoles: [],
      phaseIds: [],
      arguments: [],
      condition: lit(true),
      effects: [
        {
          kind: 'for-entities',
          iteratorId: 'plataforma',
          definitionId: CAMPAIGN_PLATFORM_DEFINITION,
          maxIterations: platforms.length,
          body: [
            {
              kind: 'if',
              condition: { kind: 'binary', op: 'lt', left: edge('add'), right: x },
              onTrue: [
                { kind: 'set-entity', target: iterated, fieldId: 'direcao', value: lit(-1) },
              ],
              onFalse: [
                {
                  kind: 'if',
                  condition: { kind: 'binary', op: 'lt', left: x, right: edge('subtract') },
                  onTrue: [
                    { kind: 'set-entity', target: iterated, fieldId: 'direcao', value: lit(1) },
                  ],
                  onFalse: [],
                },
              ],
            },
            {
              kind: 'control',
              target: iterated,
              axes: [
                {
                  kind: 'binary',
                  op: 'multiply',
                  left: field(iterated, 'direcao'),
                  right: field(iterated, 'rapidez'),
                },
                lit(0),
                lit(0),
              ],
              jump: lit(false),
            },
          ],
        },
      ],
    })
  }
  // A última saída (`nextStage` sem fase seguinte): o aviso `fim`, com a jornada completa quando
  // a partida pegou as gemas pedidas (`requiredGems`), e o fim da partida.
  const requiredGems = declaration.campaign.requiredGems ?? 0
  const finish = (): Json[] => {
    const end = (complete: boolean) => notify(lit(campaignNotice('fim', complete ? 1 : 0)))
    return [
      gems.length
        ? {
            kind: 'if',
            condition: {
              kind: 'binary',
              op: 'lte',
              left: lit(requiredGems),
              right: { kind: 'global', fieldId: CAMPAIGN_GEMS_GLOBAL },
            },
            onTrue: [end(true)],
            onFalse: [end(false)],
          }
        : end(requiredGems <= 0),
      { kind: 'result', winner: null },
    ]
  }
  // Cada fase: ponto de retorno, saída, saída secreta e o tempo da fase.
  for (const [index, stage] of stages.entries()) {
    const layout = layouts[index]!
    const own = stageMarks[index]!
    const effects: Json[] = []
    // Gatilho: o primeiro herói que encosta dispara, uma vez por entrada na fase; o número vai para
    // todas as telas pelo valor compartilhado e cada tela avisa o projeto (`onCampaignEvent`).
    for (const { entityId, number } of stageTriggers[index]!)
      effects.push({
        kind: 'if',
        condition: and(
          not(field(fixed(entityId), CAMPAIGN_TRIGGER_FIRED)),
          or(heroIds.map((_, slotIndex) => touching(heroTarget(slotIndex), fixed(entityId)))),
        ),
        onTrue: [
          setField(fixed(entityId), CAMPAIGN_TRIGGER_FIRED, lit(true)),
          { kind: 'set-global', fieldId: CAMPAIGN_TRIGGERS_GLOBAL, value: lit(number) },
        ],
        onFalse: [],
      })
    for (const checkpoint of own.checkpoints) {
      const at = initial.find((entry) => entry.entityId === checkpoint)!.position
      // O primeiro herói que toca avisa o projeto, uma vez por entrada na fase.
      effects.push({
        kind: 'if',
        condition: and(
          not(field(fixed(checkpoint), CAMPAIGN_CHECKPOINT_TOUCHED)),
          or(heroIds.map((_, slotIndex) => touching(heroTarget(slotIndex), fixed(checkpoint)))),
        ),
        onTrue: [
          setField(fixed(checkpoint), CAMPAIGN_CHECKPOINT_TOUCHED, lit(true)),
          notify(lit(checkpointNotices.get(checkpoint)!)),
        ],
        onFalse: [],
      })
      for (const slotIndex of heroIds.keys())
        effects.push({
          kind: 'if',
          condition: touching(heroTarget(slotIndex), fixed(checkpoint)),
          onTrue: [
            {
              kind: 'set-entity',
              target: heroTarget(slotIndex),
              fieldId: CAMPAIGN_RETURN_X,
              value: lit(at[0]),
            },
            {
              kind: 'set-entity',
              target: heroTarget(slotIndex),
              fieldId: CAMPAIGN_RETURN_Y,
              value: lit(at[1]),
            },
          ],
          onFalse: [],
        })
    }
    const leave = (ids: number[], target: string | undefined, reason: 'next' | 'warp') => {
      if (!ids.length) return
      const reached = or(
        ids.flatMap((id) => heroIds.map((_, slot) => touching(heroTarget(slot), fixed(id)))),
      )
      const destination = target ? layouts[indexOf.get(target)!] : undefined
      effects.push({
        kind: 'if',
        condition: reached,
        onTrue: destination ? grouped(enter(destination, reason)) : finish(),
        onFalse: [],
      })
    }
    leave(own.exits, stage.nextStage || undefined, 'next')
    // A saída que pede o guardião: com guardião vivo, o herói que encosta nela volta para antes dela
    // (`hero.x = Math.min(hero.x, saida.x - hero.w)`); sem guardião, é a saída de sempre.
    if (own.bossExits.length) {
      const pushBack = own.bossExits.flatMap((exitId) => {
        const exit = initial.find((entry) => entry.entityId === exitId)!.position
        const limit = exit[0] - ENTITY_SIZE_PX.exit!.w / PX / 2 - CAMPAIGN_SIZES_PX.hero.w / PX / 2
        return heroIds.map((_, slotIndex) => ({
          kind: 'if',
          condition: touching(heroTarget(slotIndex), fixed(exitId)),
          onTrue: [
            {
              kind: 'transform',
              target: heroTarget(slotIndex),
              position: [
                {
                  kind: 'binary',
                  op: 'min',
                  left: { kind: 'position', target: heroTarget(slotIndex), axis: 0 },
                  right: lit(limit),
                },
                { kind: 'position', target: heroTarget(slotIndex), axis: 1 },
                lit(0),
              ],
            },
          ],
          onFalse: [],
        }))
      })
      const destination = stage.nextStage ? layouts[indexOf.get(stage.nextStage)!] : undefined
      const reached = or(
        own.bossExits.flatMap((id) =>
          heroIds.map((_, slot) => touching(heroTarget(slot), fixed(id))),
        ),
      )
      const leaveNow = destination ? grouped(enter(destination, 'next')) : finish()
      // Só quando um herói encosta numa dessas saídas: há guardião vivo (só existem os da fase)?
      // O valor é refeito ali, e não a cada tick (cada escrita é um aviso às telas).
      effects.push({
        kind: 'if',
        condition: reached,
        onTrue: enemyKinds.includes('boss')
          ? [
              { kind: 'set-global', fieldId: CAMPAIGN_BOSS_ALIVE_GLOBAL, value: lit(false) },
              {
                kind: 'for-entities',
                iteratorId: 'guardiao',
                definitionId: CAMPAIGN_ENEMY_DEFINITIONS.boss,
                maxIterations: enemyMax.get('boss')!,
                body: [
                  { kind: 'set-global', fieldId: CAMPAIGN_BOSS_ALIVE_GLOBAL, value: lit(true) },
                ],
              },
              {
                kind: 'if',
                condition: { kind: 'global', fieldId: CAMPAIGN_BOSS_ALIVE_GLOBAL },
                // `proEmitCampaign('saida-bloqueada', { boss: true })`, uma vez no tick.
                onTrue: [notify(lit(campaignNotice('saida-bloqueada', 0))), ...grouped(pushBack)],
                onFalse: leaveNow,
              },
            ]
          : leaveNow,
        onFalse: [],
      })
    }
    // Sem fase secreta, a saída secreta e o portal não fazem nada (como na campanha).
    if (stage.secretStage) leave(own.secrets, stage.secretStage, 'warp')
    const timeLimit = stage.timeLimit ?? 300
    if (timeLimit > 0) {
      const ticks = Math.max(1, Math.round(timeLimit * limits.authoritativeHz))
      effects.push({
        kind: 'if',
        condition: {
          kind: 'binary',
          op: 'eq',
          left: {
            kind: 'binary',
            op: 'modulo',
            left: { kind: 'phase-elapsed-ticks' },
            right: lit(ticks),
          },
          right: lit(ticks - 1),
        },
        onTrue: heroIds.map((_, slotIndex) => ({
          kind: 'if',
          condition: heroHere(slotIndex),
          onTrue: hurt(slotIndex),
          onFalse: [],
        })),
        onFalse: [],
      })
    }
    if (!effects.length) continue
    actions.push({
      id: `${layout.phaseId}-regras`,
      trigger: 'tick',
      allowedRoles: [],
      phaseIds: [layout.phaseId],
      arguments: [],
      condition: lit(true),
      effects: grouped(effects),
    })
  }

  const authorPhase = base.phases[0]!
  const merged = {
    ...base,
    phases: layouts.map((layout) => ({
      id: layout.phaseId,
      mode: authorPhase.mode,
      turnDurationTicks: authorPhase.turnDurationTicks,
      joinPolicy: authorPhase.joinPolicy,
      nextPhaseId: null,
      transition: lit(false),
    })),
    initialPhaseId: start.phaseId,
    entities: [...base.entities, ...definitions],
    globals: [...base.globals, ...globals],
    // As ações da criança que valiam na fase dela valem em todas as fases da aventura.
    actions: [
      ...base.actions.map((action) => ({
        ...action,
        phaseIds: action.phaseIds.filter((id) => id !== authorPhase.id),
      })),
      ...actions,
    ],
    assets: [...base.assets, ...assets],
    initialState: {
      ...base.initialState,
      entities: [...base.initialState.entities, ...initial],
    },
  }
  const checked = validateRules(JSON.parse(JSON.stringify(merged)))
  if (!checked.ok) {
    const budget = checked.diagnostics.some((d) => d.code === 'RULES_BUDGET_EXCEEDED')
    return refuse(
      budget
        ? issue(
            'CAMPAIGN_BUDGET_EXCEEDED',
            null,
            null,
            'A aventura e as regras juntas passam do limite de coisas na partida.',
            'Tire moedas, plataformas ou fases, ou diminua quantas coisas as regras podem criar.',
          )
        : issue(
            'CAMPAIGN_RULES_CONFLICT',
            null,
            checked.diagnostics[0]?.path ?? null,
            'A aventura e as regras do Multiplayer não combinam.',
            'Confira os blocos de regra que falam dos heróis ou das fases.',
          ),
    )
  }
  return Object.freeze({
    ok: true,
    rules: checked.value,
    layout: Object.freeze({ version: 1, startStageId, stages: Object.freeze(layouts) }),
  })
}
