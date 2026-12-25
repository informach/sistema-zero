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
 * - HERÓI: um por vaga (`aventura-heroi`), com a física da campanha (`campaignKernelPhysics`).
 *   O andar e o pulo são a ação `aventura-andar` (x, pulo), a mesma assinatura das outras regras.
 * - MOEDA e GEMA: quem encosta pega (`pego`), uma vez, e a conta vai para `aventura-moedas` /
 *   `aventura-gemas`.
 * - ESPINHOS (`^`), QUEDA para fora da fase e TEMPO da fase: o herói volta ao ponto de retorno
 *   dele (o começo da fase ou o último ponto de retorno que tocou).
 * - PLATAFORMA MÓVEL: cinemática, vai e volta com o período e o curso da campanha.
 * - SAÍDA: um herói na saída leva TODOS para a próxima fase (`nextStage`); a última fase encerra
 *   a partida. A saída secreta e o portal levam à fase secreta (`secretStage`), como na campanha.
 * - PLACA: só de desenho; não entra no kernel.
 *
 * O que não cabe é RECUSADO com a fase, a peça e o que fazer (`CampaignKernelIssue`): água, escada,
 * plataforma de passar por baixo, bloco de prêmio, inimigos, guardião, poder, gatilhos, saída que
 * pede o guardião, fases demais e o que passar dos limites do kernel. A recusa nunca muda o projeto.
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

/** Prefixo reservado às definições, ações, campos e fases que a aventura cria. */
export const CAMPAIGN_RULE_PREFIX = 'aventura-'
export const CAMPAIGN_HERO_DEFINITION = 'aventura-heroi'
export const CAMPAIGN_MOVE_ACTION = 'aventura-andar'
export const CAMPAIGN_COIN_DEFINITION = 'aventura-moeda'
export const CAMPAIGN_GEM_DEFINITION = 'aventura-gema'
export const CAMPAIGN_PLATFORM_DEFINITION = 'aventura-plataforma'
export const CAMPAIGN_COINS_GLOBAL = 'aventura-moedas'
export const CAMPAIGN_GEMS_GLOBAL = 'aventura-gemas'
/** O herói volta aqui (o começo da fase ou o último ponto de retorno que ele tocou). */
export const CAMPAIGN_RETURN_X = 'retorno-x'
export const CAMPAIGN_RETURN_Y = 'retorno-y'
export const CAMPAIGN_TAKEN_FIELD = 'pego'

/** A fase das regras de cada fase da aventura (a posição na ordem em que a criança definiu). */
export const campaignPhaseId = (index: number) => `${CAMPAIGN_RULE_PREFIX}fase-${index + 1}`

/**
 * A distância, em tiles, entre o começo de duas fases no mundo do kernel: a fase mais larga (512)
 * mais o vão da queda mais longa (a fase mais alta, 512) cabem dentro dela, e a tela acha a fase
 * pelo número, sem nenhum dado a mais (`campaignStageOffset`).
 */
export const CAMPAIGN_STAGE_STRIDE = 600
export const campaignStageOffset = (index: number) => index * CAMPAIGN_STAGE_STRIDE
/** A posição da fase na aventura a partir do id da fase das regras; -1 se não for da aventura. */
export function campaignStageIndex(phaseId: string): number {
  const match = /^aventura-fase-([1-9][0-9]?)$/.exec(phaseId)
  return match ? Number(match[1]) - 1 : -1
}

/** O que a aventura declarou no projeto (só literais, lidos pelo compilador). */
export interface CampaignDeclaration {
  readonly campaign: { readonly id: string; readonly firstStage: string } | null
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
const UNSUPPORTED_TILES: Readonly<Record<string, string>> = {
  '=': 'plataforma de passar por baixo',
  '?': 'bloco de prêmio',
  '~': 'água',
  H: 'escada',
}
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
])
/** Tamanhos da campanha (`proEntityFromSpec`), em px. */
const ENTITY_SIZE_PX: Readonly<Record<string, { w: number; h: number }>> = {
  coin: CAMPAIGN_SIZES_PX.coin,
  gem: CAMPAIGN_SIZES_PX.coin,
  movingPlatform: CAMPAIGN_SIZES_PX.movingPlatform,
  checkpoint: { w: 14, h: 14 },
  exit: { w: 14, h: 14 },
  secretExit: { w: 14, h: 14 },
  portal: { w: 14, h: 14 },
}
/** A campanha machuca quem passa 2 tiles (32 px) abaixo do fundo da fase. */
const FALL_LIMIT = -32 / PX
/** As vagas nascem lado a lado, um tile entre elas: primeiro à esquerda do herói da fase. */
const SPAWN_STEPS = [0, -1, -2, -3, 1, 2, 3, -4, 4, -5, 5]
const MAX_STAGES = 16

const lit = (value: unknown) => ({ kind: 'literal', value })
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
      if (SOLID_TILES.has(tileAt(stage, column, row))) return false
  return true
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
    const seen = new Set<string>()
    for (let row = 0; row < stage.height; row++)
      for (let column = 0; column < stage.width; column++) {
        const tile = stage.tiles[row]!.charAt(column)
        const name = UNSUPPORTED_TILES[tile]
        if (!name || seen.has(tile)) continue
        seen.add(tile)
        issues.push(
          issue(
            'CAMPAIGN_TILE_UNSUPPORTED',
            stage.id,
            `linha ${row + 1}, coluna ${column + 1}`,
            `A peça "${name}" ainda não entra no jogo junto.`,
            `Troque a ${name} da fase "${stage.id}" por chão ou espaço vazio.`,
          ),
        )
      }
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
      } else if (entity.kind === 'exit' && entity.props?.requiresBoss === true) {
        issues.push(
          issue(
            'CAMPAIGN_ENTITY_UNSUPPORTED',
            stage.id,
            entity.id,
            'A saída que pede o guardião derrotado não entra no jogo junto (o guardião não entra).',
            `Desligue "exigir guardião derrotado" na saída "${entity.id}".`,
          ),
        )
      }
    }
    if (stage.triggers.length > 0)
      issues.push(
        issue(
          'CAMPAIGN_TRIGGER_UNSUPPORTED',
          stage.id,
          stage.triggers[0]!.kind,
          'Os gatilhos da fase avisam o jogo de uma tela só e ainda não entram no jogo junto.',
          `Tire os gatilhos da fase "${stage.id}" para jogar junto.`,
        ),
      )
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
  const definitions: Json[] = [
    {
      id: CAMPAIGN_HERO_DEFINITION,
      owner: 'player',
      bodyKind: 'dynamic',
      controller: 'platformer',
      maxInstances: limits.playersPerRoom,
      fields: [CAMPAIGN_RETURN_X, CAMPAIGN_RETURN_Y].map((id) => ({
        id,
        scope: 'public',
        valueType: NUMBER,
        initialValue: 0,
      })),
      physics: body(false, { ...physics.hero }),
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

  // Moedas, gemas, plataformas e marcas (ponto de retorno, saída, saída secreta, portal).
  const coins: number[] = []
  const gems: number[] = []
  const platforms: { id: number; start: number; range: number; speed: number }[] = []
  const marks = new Map<string, Json>()
  const stageMarks: { checkpoints: number[]; exits: number[]; secrets: number[] }[] = []
  for (const [index, stage] of stages.entries()) {
    const layout = layouts[index]!
    const own = { checkpoints: [] as number[], exits: [] as number[], secrets: [] as number[] }
    stageMarks.push(own)
    for (const entity of stage.entities) {
      const size = ENTITY_SIZE_PX[entity.kind]
      if (!size) continue
      const at = stagePoint(stage, layout.offsetX, entity.x * PX, entity.y * PX, size)
      const entityId = take()
      if (entity.kind === 'coin' || entity.kind === 'gem') {
        ;(entity.kind === 'coin' ? coins : gems).push(entityId)
        initial.push(
          instance(
            entityId,
            entity.kind === 'coin' ? CAMPAIGN_COIN_DEFINITION : CAMPAIGN_GEM_DEFINITION,
            at,
          ),
        )
      } else if (entity.kind === 'movingPlatform') {
        const range = Math.max(16, Number(entity.props?.range ?? 64))
        const speed = Math.max(0.2, Number(entity.props?.speed ?? 1))
        // Velocidade média do seno da campanha: mesmo período (2π/velocidade) e mesmo curso.
        platforms.push({
          id: entityId,
          start: at[0],
          range: range / PX,
          speed: (2 * range * speed) / Math.PI / PX,
        })
        initial.push(instance(entityId, CAMPAIGN_PLATFORM_DEFINITION, at))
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
          fields: [],
          physics: body(true),
          colliders: collider('aventura-marca-forma'),
        })
        ;(entity.kind === 'checkpoint'
          ? own.checkpoints
          : entity.kind === 'exit'
            ? own.exits
            : own.secrets
        ).push(entityId)
        initial.push(instance(entityId, kind, at))
      }
    }
  }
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
      fields: [takenField],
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
      fields: [takenField],
      physics: body(true),
      colliders: collider('aventura-moeda-forma'),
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
    for (const platform of platforms) {
      const item = initial.find((entry) => entry.entityId === platform.id)!
      ;(item as { fields: unknown[] }).fields = [
        { fieldId: 'inicio', value: platform.start },
        { fieldId: 'alcance', value: platform.range },
        { fieldId: 'rapidez', value: platform.speed / fastest },
      ]
    }
  }
  for (const definition of marks.values()) {
    const kind = String(definition.id)
    definition.maxInstances = initial.filter((entry) => entry.definitionId === kind).length
    definitions.push(definition)
  }

  // O chão de todas as fases, em caixas sem atrito, e os espinhos, em sensores.
  const solid: Box[] = []
  const spikes: Box[] = []
  for (const [index, stage] of stages.entries()) {
    solid.push(...campaignSolidBoxes(stage, layouts[index]!.offsetX))
    spikes.push(...campaignSolidBoxes(stage, layouts[index]!.offsetX, new Set(['^'])))
  }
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
  const spikeIds: number[] = []
  if (spikes.length) {
    const sensors = await compileCollisionMap({
      dimension: '2d',
      boxes: spikes,
      firstEntityId: nextId,
      colliderBudget: Math.max(0, colliderBudget - solid.length),
      friction: 0,
    })
    if (!sensors.ok)
      return refuse(
        issue(
          'CAMPAIGN_BUDGET_EXCEEDED',
          null,
          null,
          'As fases têm espinhos demais para jogar junto.',
          'Junte os espinhos em fileiras ou use fases menores.',
        ),
      )
    nextId += sensors.value.entities.length
    // Nomes curtos e próprios (o do mapa passa dos 64 caracteres de um id com outro prefixo).
    const renamed = new Map(
      sensors.value.assets.map((asset, index) => [asset.id, `aventura-espinho-forma-${index + 1}`]),
    )
    assets.push(...sensors.value.assets.map((asset) => ({ ...asset, id: renamed.get(asset.id)! })))
    for (const [index, definition] of sensors.value.entities.entries()) {
      const id = `aventura-espinho-${index + 1}`
      definitions.push({
        ...definition,
        id,
        physics: { ...definition.physics, sensor: true },
        colliders: definition.colliders.map((c) => ({ ...c, assetId: renamed.get(c.assetId)! })),
      })
      const entry = sensors.value.initialState[index]!
      spikeIds.push(entry.entityId)
      initial.push({ ...entry, definitionId: id })
    }
  }
  assets.push(...ground.value.assets)
  definitions.push(...(ground.value.entities as unknown as Json[]))
  initial.push(...ground.value.initialState)

  // As ações da aventura.
  const heroTarget = (slotIndex: number) => fixed(heroIds[slotIndex]!)
  const field = (target: unknown, fieldId: string) => ({ kind: 'entity-field', target, fieldId })
  const respawn = (target: unknown) => ({
    kind: 'transform',
    target,
    position: [field(target, CAMPAIGN_RETURN_X), field(target, CAMPAIGN_RETURN_Y), lit(0)],
  })
  const touching = (a: unknown, b: unknown) => ({ kind: 'touching', a, b })
  const or = (items: unknown[]): unknown =>
    items.reduce((left, right) => ({ kind: 'binary', op: 'or', left, right }))
  /** Todos os heróis vão para o começo da fase (a mesma vaga, o mesmo lugar de sempre). */
  const enter = (layout: CampaignStageLayout) => [
    { kind: 'phase', phaseId: layout.phaseId },
    ...heroIds.flatMap((_, slotIndex) => {
      const spawn = layout.spawns[slotIndex]!
      return [
        {
          kind: 'set-entity',
          target: heroTarget(slotIndex),
          fieldId: CAMPAIGN_RETURN_X,
          value: lit(spawn[0]),
        },
        {
          kind: 'set-entity',
          target: heroTarget(slotIndex),
          fieldId: CAMPAIGN_RETURN_Y,
          value: lit(spawn[1]),
        },
        {
          kind: 'transform',
          target: heroTarget(slotIndex),
          position: [lit(spawn[0]), lit(spawn[1]), lit(0)],
        },
      ]
    }),
  ]
  const actions: Json[] = [
    {
      id: CAMPAIGN_MOVE_ACTION,
      trigger: 'input',
      allowedRoles: ['player'],
      phaseIds: [],
      arguments: [
        { id: 'x', valueType: { kind: 'number', minimum: -1, maximum: 1 } },
        { id: 'pulo', valueType: { kind: 'boolean' } },
      ],
      condition: lit(true),
      effects: [
        {
          kind: 'control',
          target: { kind: 'actor', definitionId: CAMPAIGN_HERO_DEFINITION },
          axes: [{ kind: 'argument', argumentId: 'x' }, lit(0), lit(0)],
          jump: { kind: 'argument', argumentId: 'pulo' },
        },
      ],
    },
  ]
  // Perigo e queda: cada herói volta ao próprio ponto de retorno.
  actions.push({
    id: 'aventura-perigo',
    trigger: 'tick',
    allowedRoles: [],
    phaseIds: [],
    arguments: [],
    condition: lit(true),
    effects: heroIds.map((_, slotIndex) => ({
      kind: 'if',
      condition: or([
        {
          kind: 'binary',
          op: 'lt',
          left: { kind: 'position', target: heroTarget(slotIndex), axis: 1 },
          right: lit(FALL_LIMIT),
        },
        ...spikeIds.map((id) => touching(heroTarget(slotIndex), fixed(id))),
      ]),
      onTrue: [respawn(heroTarget(slotIndex))],
      onFalse: [],
    })),
  })
  const collectibles = [
    { definitionId: CAMPAIGN_COIN_DEFINITION, global: CAMPAIGN_COINS_GLOBAL, count: coins.length },
    { definitionId: CAMPAIGN_GEM_DEFINITION, global: CAMPAIGN_GEMS_GLOBAL, count: gems.length },
  ].filter((item) => item.count > 0)
  const globals: Json[] = collectibles.map((item) => ({
    id: item.global,
    scope: 'public',
    valueType: { kind: 'number', minimum: 0, maximum: item.count },
    initialValue: 0,
  }))
  for (const item of collectibles) {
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
              condition: {
                kind: 'binary',
                op: 'and',
                left: { kind: 'unary', op: 'not', value: field(iterated, CAMPAIGN_TAKEN_FIELD) },
                right: or(heroIds.map((_, slotIndex) => touching(heroTarget(slotIndex), iterated))),
              },
              onTrue: [
                {
                  kind: 'set-entity',
                  target: iterated,
                  fieldId: CAMPAIGN_TAKEN_FIELD,
                  value: lit(true),
                },
                {
                  kind: 'set-global',
                  fieldId: item.global,
                  value: {
                    kind: 'binary',
                    op: 'add',
                    left: { kind: 'global', fieldId: item.global },
                    right: lit(1),
                  },
                },
              ],
              onFalse: [],
            },
          ],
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
  // Cada fase: ponto de retorno, saída, saída secreta e o tempo da fase.
  for (const [index, stage] of stages.entries()) {
    const layout = layouts[index]!
    const own = stageMarks[index]!
    const effects: Json[] = []
    for (const checkpoint of own.checkpoints) {
      const at = initial.find((entry) => entry.entityId === checkpoint)!.position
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
    const leave = (ids: number[], target: string | undefined) => {
      if (!ids.length) return
      const reached = or(
        ids.flatMap((id) => heroIds.map((_, slot) => touching(heroTarget(slot), fixed(id)))),
      )
      const destination = target ? layouts[indexOf.get(target)!] : undefined
      effects.push({
        kind: 'if',
        condition: reached,
        onTrue: destination ? enter(destination) : [{ kind: 'result', winner: null }],
        onFalse: [],
      })
    }
    leave(own.exits, stage.nextStage || undefined)
    // Sem fase secreta, a saída secreta e o portal não fazem nada (como na campanha).
    if (stage.secretStage) leave(own.secrets, stage.secretStage)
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
        onTrue: heroIds.map((_, slotIndex) => respawn(heroTarget(slotIndex))),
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
      effects,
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
