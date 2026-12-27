/**
 * `controller-parity` do Jogo 2D Avançado (MP-35, lote C do passo 3): a trajetória do herói no
 * kernel, com a aventura compilada (`withCampaignStages`), tem de ser a da campanha individual
 * (`stepCampaign` do motor real), com as MESMAS fases e as MESMAS entradas.
 *
 * - CAMPANHA: o runtime real do Jogo 2D Avançado (`playCampaign`), teclas pelo caminho de verdade
 *   (tecla → ação), relógio fixo de 60 Hz, dois passos por tick do kernel. O tick de abertura da
 *   sala (sem entrada) também anda dois passos na campanha: as duas pontas partem do mesmo instante
 *   e andam o mesmo número de passos (sem isto a campanha ficava um tick atrás do kernel).
 * - KERNEL: o WASM qualificado (`createSimulation`), as regras da aventura compiladas a partir da
 *   mesma fase, entrada `aventura-andar(x, pulo)` a cada tick (como o adaptador manda), sem rede.
 * - ROTEIRO: parado, andar, encostar numa parede, pular segurando o pulo até o ápice e subir num
 *   degrau, descer do degrau, cair de uma borda para o chão de baixo e parar; e ficar em pé e andar
 *   em cima da plataforma móvel enquanto ela anda.
 * - MEDIDA: o canto do herói em px da fase (o que a tela desenha), a cada tick. No trecho da
 *   plataforma móvel, o canto do herói em relação ao canto da plataforma: o caminho da plataforma é
 *   uma diferença declarada (`CAMPAIGN_KERNEL_DIFFERENCES`: no kernel ela vai e volta em velocidade
 *   constante, na campanha segue um seno), e o que o trecho mede é a carona (o pé no topo e o herói
 *   levado com ela, sem afundar nem escorregar).
 * - TOLERÂNCIA: 1 px da fase em x e em y, em TODOS os ticks de TODOS os trechos, o controle e o
 *   contato. Decidida antes da medida (lote C): abaixo de um pixel a criança não vê diferença.
 *
 * O herói da aventura é um corpo de peças (`tile-platformer`): o kernel resolve o contato com as
 * peças pelo mesmo resolvedor da campanha (lote C2 do passo 3, `multiplayer-sim/native/src/
 * tiles2d.rs`), então pouso, borda e quina também entram no 1 px.
 *
 * O roteiro segura o pulo até depois do ápice (o corte do pulo não existe no kernel), aperta o
 * pulo com o herói no chão (sem buffer) e não usa correr, água nem escada: essas diferenças estão
 * em `CAMPAIGN_KERNEL_DIFFERENCES` e as peças que as usam são recusadas.
 */
import type { MultiplayerMode, PlayerSlot } from '@sistemazero/core/multiplayer'
import { createSimulation } from '../../../multiplayer-sim/src/session'
import { playCampaign } from '../../src/official-extensions/game-2d-advanced/__tests__/campaignHarness'
import type { GameKitCampaignStage } from '../../src/official-extensions/game-2d-advanced/runtimeContract'
import {
  CAMPAIGN_HERO_DEFINITION,
  CAMPAIGN_MOVE_ACTION,
  withCampaignStages,
} from '../../src/official-extensions/multiplayer/adapters/game2dAdvancedCampaign'
import { CAMPAIGN_PLATFORM_DEFINITION } from '../../src/official-extensions/multiplayer/adapters/game2dAdvancedCampaignIds'
import {
  CAMPAIGN_SIZES_PX,
  GAME_2D_ADVANCED_PIXELS_PER_UNIT,
} from '../../src/official-extensions/multiplayer/adapters/game2dAdvancedPhysics'

const PX = GAME_2D_ADVANCED_PIXELS_PER_UNIT
/** Um pixel da fase: abaixo disso a tela não mostra diferença. */
export const CONTROLLER_PARITY_TOLERANCE_PX = 1

/**
 * A fase do roteiro (40 × 12): um planalto (linhas 6 a 11, colunas 0 a 23) com um degrau de dois
 * tiles (colunas 14 e 15, linhas 4 e 5) e, depois da borda, o chão de baixo (linha 11).
 */
export const PARITY_STAGE: GameKitCampaignStage = (() => {
  const width = 40
  const tiles: string[] = []
  for (let row = 0; row < 12; row++) {
    let line = ''
    for (let column = 0; column < width; column++) {
      const plateau = column < 24 && row >= 6
      const step = (column === 14 || column === 15) && (row === 4 || row === 5)
      const lower = column >= 24 && row === 11
      line += plateau || step || lower ? '#' : '.'
    }
    tiles.push(line)
  }
  return {
    schemaVersion: 1,
    id: 'paridade',
    world: 1,
    order: 1,
    theme: 'campo',
    width,
    height: tiles.length,
    tiles,
    entities: [{ kind: 'hero', id: 'inicio', x: 8, y: 5 }],
    triggers: [],
    timeLimit: 0,
  }
})()

interface Step {
  readonly x: -1 | 0 | 1
  /** O pulo apertado neste tick (o kernel recebe `pulo` só no tick do aperto). */
  readonly press: boolean
  /** O botão de pulo segurado na campanha (do aperto até depois do ápice). */
  readonly hold: boolean
}

/** Um trecho do roteiro: começa do zero (campanha e kernel novos), com o herói num lugar. */
export interface ParitySegment {
  readonly name: string
  /**
   * `controle`: o que o controle decide (andar, pulo, parede, o voo do pulo andando). `contato`: a
   * passagem do ar para o chão ou do chão para o ar perto de uma quina (pouso, borda, quina).
   * `carona`: o herói em cima da plataforma móvel, medido em relação a ela. Os três tipos têm de
   * ficar a 1 px em todo tick; o tipo só separa as linhas do recibo.
   */
  readonly kind: 'controle' | 'contato' | 'carona'
  /** O herói da fase, em tiles (canto superior esquerdo), como no bloco de fase. */
  readonly hero: readonly [number, number]
  /** A plataforma móvel do trecho, em tiles (canto superior esquerdo), com os campos do bloco. */
  readonly platform?: {
    readonly x: number
    readonly y: number
    readonly speed: number
    readonly range: number
  }
  readonly script: readonly Step[]
}

/** O roteiro de um trecho: `[ticks, x, ticks com o pulo segurado (0 = sem pulo)]`. */
function script(...parts: readonly (readonly [number, Step['x'], number?])[]): Step[] {
  const steps: Step[] = []
  for (const [count, x, jumpHeld = 0] of parts)
    for (let index = 0; index < count; index++)
      steps.push({ x, press: jumpHeld > 0 && index === 0, hold: index < jumpHeld })
  return steps
}

/**
 * Os trechos, um item por tick do kernel (dois passos da campanha). Cada um sai do zero, para
 * uma diferença de um trecho não virar diferença de todos os seguintes.
 */
export const PARITY_SEGMENTS: readonly ParitySegment[] = [
  // Andar no chão e parar.
  {
    name: 'andar',
    kind: 'controle',
    hero: [2, 5],
    script: script([5, 0], [60, 1], [10, 0]),
  },
  // Pulo parado, segurando o botão até depois do ápice, e o pouso no mesmo lugar.
  {
    name: 'pulo-parado',
    kind: 'controle',
    hero: [4, 5],
    script: script([5, 0], [40, 0, 18]),
  },
  // O voo do pulo andando: do aperto até o tick antes de tocar o chão de novo.
  {
    name: 'pulo-andando',
    kind: 'controle',
    hero: [2, 5],
    script: script([5, 0], [8, 1], [23, 1, 18]),
  },
  // Andar até a parede (o degrau de dois tiles) e ficar empurrando.
  {
    name: 'parede',
    kind: 'controle',
    hero: [10, 5],
    script: script([5, 0], [30, 1], [5, 0]),
  },
  // O pulo andando até pousar e seguir andando.
  {
    name: 'pouso-andando',
    kind: 'contato',
    hero: [2, 5],
    script: script([5, 0], [8, 1], [30, 1, 18], [5, 0]),
  },
  // Andar para fora da borda do planalto e cair cinco tiles até o chão de baixo.
  {
    name: 'borda',
    kind: 'contato',
    hero: [20, 5],
    script: script([5, 0], [50, 1], [10, 0]),
  },
  // Encostar no degrau, pular empurrando, subir pela quina, atravessar e descer do outro lado.
  {
    name: 'quina',
    kind: 'contato',
    hero: [10, 5],
    script: script([5, 0], [22, 1], [30, 1, 18], [10, 0]),
  },
  // Em pé na plataforma móvel sobre o vão, andar para a direita e voltar em cima dela e ficar
  // parado mais dois segundos (o defeito da campanha derrubava o herói ~1 s depois do pouso). O
  // herói nasce com o pé no topo (15 px de altura: 5 + 1/16 tiles), então as duas pontas o
  // apoiam desde o primeiro passo.
  {
    name: 'plataforma-movel',
    kind: 'carona',
    hero: [31, 5 + 1 / 16],
    platform: { x: 31, y: 6, speed: 1, range: 48 },
    script: script([5, 0], [5, 1], [5, -1], [60, 0]),
  },
]

export interface ControllerParitySample {
  readonly tick: number
  readonly campaign: readonly [number, number]
  readonly kernel: readonly [number, number]
}

export interface ControllerParitySegmentReport {
  readonly name: string
  readonly ticks: number
  readonly maxDx: number
  readonly maxDy: number
  readonly worst: ControllerParitySample | null
  readonly kind: ParitySegment['kind']
  readonly passed: boolean
  /** A trajetória inteira (campanha e kernel), para o recibo e para achar a causa de uma falha. */
  readonly samples: readonly ControllerParitySample[]
  /** Quanto a campanha andou: sem isto, a paridade poderia passar com o herói parado. */
  readonly travelledPx: number
  /** O último ponto das duas pontas. */
  readonly end: {
    readonly campaign: readonly [number, number]
    readonly kernel: readonly [number, number]
  }
}

export interface ControllerParityReport {
  readonly mode: MultiplayerMode
  readonly tolerancePx: number
  readonly passed: boolean
  readonly maxDx: number
  readonly maxDy: number
  readonly segments: readonly ControllerParitySegmentReport[]
}

/** O id da plataforma móvel do trecho, na fase e no relatório. */
const PARITY_PLATFORM_ID = 'tabua'

function stageFor(segment: ParitySegment): GameKitCampaignStage {
  const entities: GameKitCampaignStage['entities'] = [
    { kind: 'hero', id: 'inicio', x: segment.hero[0], y: segment.hero[1] },
  ]
  if (segment.platform) {
    const { x, y, speed, range } = segment.platform
    entities.push({ kind: 'movingPlatform', id: PARITY_PLATFORM_ID, x, y, props: { speed, range } })
  }
  return { ...PARITY_STAGE, entities }
}

/** Uma ponta do trecho a cada tick: o canto do herói e, se o trecho tem, o da plataforma. */
interface Trajectory {
  readonly hero: [number, number][]
  readonly platform: [number, number][] | null
}

/** O que se compara a cada tick: o canto do herói, ou o canto dele em relação à plataforma. */
function measured(trajectory: Trajectory): [number, number][] {
  const platform = trajectory.platform
  if (!platform) return trajectory.hero
  return trajectory.hero.map((hero, tick) => [
    hero[0] - platform[tick]![0],
    hero[1] - platform[tick]![1],
  ])
}

/** Mede a paridade num modo (as regras da criança mudam só o modo da fase). */
export async function measureControllerParity(
  kernel: { bytes: Uint8Array; hash: string },
  mode: MultiplayerMode,
): Promise<ControllerParityReport> {
  const segments: ControllerParitySegmentReport[] = []
  for (const segment of PARITY_SEGMENTS) segments.push(await measureSegment(kernel, mode, segment))
  return {
    mode,
    tolerancePx: CONTROLLER_PARITY_TOLERANCE_PX,
    passed: segments.every((segment) => segment.passed),
    maxDx: Math.max(...segments.map((segment) => segment.maxDx)),
    maxDy: Math.max(...segments.map((segment) => segment.maxDy)),
    segments,
  }
}

async function measureSegment(
  kernel: { bytes: Uint8Array; hash: string },
  mode: MultiplayerMode,
  segment: ParitySegment,
): Promise<ControllerParitySegmentReport> {
  const stage = stageFor(segment)
  const campaignRun = await campaignTrajectory(stage, segment.script)
  const campaign = measured(campaignRun)
  const machine = measured(await kernelTrajectory(kernel, stage, segment.script, mode))
  let maxDx = 0
  let maxDy = 0
  let worst: ControllerParitySample | null = null
  const samples: ControllerParitySample[] = []
  for (let tick = 0; tick < segment.script.length; tick++) {
    const a = campaign[tick]!
    const b = machine[tick]!
    samples.push({ tick, campaign: a, kernel: b })
    const dx = Math.abs(a[0] - b[0])
    const dy = Math.abs(a[1] - b[1])
    if (Math.max(dx, dy) > Math.max(maxDx, maxDy)) worst = { tick, campaign: a, kernel: b }
    maxDx = Math.max(maxDx, dx)
    maxDy = Math.max(maxDy, dy)
  }
  // O quanto o herói andou na fase (na carona, é a plataforma que o leva).
  const path = campaignRun.hero
  const travelledPx = Math.max(
    Math.max(...path.map((p) => Math.abs(p[0] - path[0]![0]))),
    Math.max(...path.map((p) => Math.abs(p[1] - path[0]![1]))),
  )
  const end = { campaign: campaign[campaign.length - 1]!, kernel: machine[machine.length - 1]! }
  return {
    name: segment.name,
    kind: segment.kind,
    ticks: segment.script.length,
    maxDx,
    maxDy,
    worst,
    passed:
      travelledPx > PX &&
      maxDx <= CONTROLLER_PARITY_TOLERANCE_PX &&
      maxDy <= CONTROLLER_PARITY_TOLERANCE_PX,
    samples,
    travelledPx,
    end,
  }
}

/** O canto do herói (px da fase) a cada tick, na campanha individual do motor real. */
async function campaignTrajectory(
  stage: GameKitCampaignStage,
  script: readonly Step[],
): Promise<Trajectory> {
  const run = await playCampaign({
    build(api) {
      api.defineCampaign({
        id: 'paridade',
        version: 1,
        firstStage: stage.id,
        players: 1,
        seed: 1,
        requiredGems: 0,
      })
      api.defineCampaignStage(stage)
      api.startCampaign(stage.id)
    },
  })
  try {
    // O tick de abertura: o kernel anda os dois passos dele sem entrada (`kernelTrajectory`).
    run.run(2)
    const out: [number, number][] = []
    const platformOut: [number, number][] = []
    const hasPlatform = stage.entities.some((entity) => entity.kind === 'movingPlatform')
    let right = false
    let left = false
    let jump = false
    const set = (action: 'direita' | 'esquerda' | 'pular', wanted: boolean, current: boolean) => {
      if (wanted && !current) run.hold(action)
      if (!wanted && current) run.release(action)
      return wanted
    }
    for (const step of script) {
      right = set('direita', step.x === 1, right)
      left = set('esquerda', step.x === -1, left)
      // O aperto solta e aperta de novo (a borda é o que a campanha lê).
      if (step.press && jump) jump = set('pular', false, jump)
      jump = set('pular', step.press || step.hold, jump)
      run.run(2)
      const hero = run.snap().hero
      if (!hero) throw new Error('a campanha não tem herói')
      out.push([hero.x, hero.y])
      if (hasPlatform) {
        const platform = run.entity(PARITY_PLATFORM_ID)
        platformOut.push([platform.x, platform.y])
      }
    }
    if (run.avisos.length) throw new Error(`a campanha avisou: ${run.avisos.join(' | ')}`)
    return { hero: out, platform: hasPlatform ? platformOut : null }
  } finally {
    run.dispose()
  }
}

/** O canto do herói da vaga 1 (px da fase) a cada tick, no kernel qualificado, sem rede. */
async function kernelTrajectory(
  kernel: { bytes: Uint8Array; hash: string },
  stage: GameKitCampaignStage,
  script: readonly Step[],
  mode: MultiplayerMode,
): Promise<Trajectory> {
  const compiled = await withCampaignStages(authorRulesFor(mode), {
    campaign: { id: 'paridade', firstStage: stage.id },
    stages: [stage],
    start: stage.id,
  })
  if (!compiled.ok) throw new Error(JSON.stringify(compiled.issues))
  const layout = compiled.layout.stages[0]!
  // O kernel sozinho, sem rede, com os frames como a sala local da MP-32 os monta (o tick de
  // abertura vazio e depois a entrada de cada tick): a vez e a rodada são as de uma partida de
  // verdade, e cada trecho usa uma instância só do WASM.
  const simulation = await createSimulation({
    rules: compiled.rules,
    kernelHash: kernel.hash,
    kernelBytes: kernel.bytes,
    seed: { public: [1, 2, 3, 4], private: [5, 6, 7, 8, 9, 10, 11, 12] },
    simulationId: '00000000-0000-4000-8000-0000000000c5',
    players: [1, 2, 3, 4],
    hostSlot: 1,
  })
  try {
    const slot: PlayerSlot = 1
    const frame = (inputs: unknown[]) => ({
      version: 1,
      tick: simulation.state.tick + 1,
      hostSlot: 1,
      inputs,
      commands: [],
      events: [],
    })
    simulation.stepFrame(frame([]))
    const out: [number, number][] = []
    const platformOut: [number, number][] = []
    const hasPlatform = stage.entities.some((entity) => entity.kind === 'movingPlatform')
    /** O canto (px da fase) de uma entidade do kernel com o tamanho da campanha. */
    const corner = (
      position: readonly number[],
      size: { w: number; h: number },
    ): [number, number] => [
      (position[0]! - layout.offsetX) * PX - size.w / 2,
      (stage.height - position[1]!) * PX - size.h / 2,
    ]
    for (const [index, step] of script.entries()) {
      const epoch = simulation.state.seatEpochs.find((item) => item.playerSlot === slot)?.epoch ?? 1
      simulation.stepFrame(
        frame([
          {
            playerSlot: slot,
            seq: index + 1,
            tick: simulation.state.tick + 1,
            action: CAMPAIGN_MOVE_ACTION,
            values: [step.x, step.press ? 1 : 0],
            seatEpoch: epoch,
          },
        ]),
      )
      const hero = simulation.state.entities.find(
        (entity) => entity.definitionId === CAMPAIGN_HERO_DEFINITION && entity.ownerSlot === slot,
      )
      if (!hero) throw new Error('o kernel não tem o herói da vaga 1')
      out.push(corner(hero.position, CAMPAIGN_SIZES_PX.hero))
      if (hasPlatform) {
        const platform = simulation.state.entities.find(
          (entity) => entity.definitionId === CAMPAIGN_PLATFORM_DEFINITION,
        )
        if (!platform) throw new Error('o kernel não tem a plataforma móvel')
        platformOut.push(corner(platform.position, CAMPAIGN_SIZES_PX.movingPlatform))
      }
    }
    return { hero: out, platform: hasPlatform ? platformOut : null }
  } finally {
    simulation.dispose()
  }
}

/** As regras da criança: só o modo e uma fase (a aventura traz heróis, chão e ações). */
export function authorRulesFor(mode: MultiplayerMode) {
  return {
    version: 1,
    abiVersion: 1,
    protocolVersion: 1,
    limitsVersion: 1,
    compilerVersion: '1.0.0',
    dimension: '2d',
    mode,
    enabledModes: [mode],
    phases: [
      {
        id: 'play',
        mode,
        turnDurationTicks: mode === 'turn-based' ? 90 : null,
        joinPolicy: 'safe-checkpoint',
        nextPhaseId: null,
        transition: { kind: 'literal', value: false },
      },
    ],
    initialPhaseId: 'play',
    entities: [],
    globals: [],
    teams: [],
    objectives: [],
    actions: [],
    initialState: { entities: [], globals: [] },
    assets: [],
  }
}
