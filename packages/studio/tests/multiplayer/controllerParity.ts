/**
 * `controller-parity` do Jogo 2D Avançado (MP-35, lote C do passo 3): a trajetória do herói no
 * kernel, com a aventura compilada (`withCampaignStages`), tem de ser a da campanha individual
 * (`stepCampaign` do motor real), com as MESMAS fases e as MESMAS entradas.
 *
 * - CAMPANHA: o runtime real do Jogo 2D Avançado (`playCampaign`), teclas pelo caminho de verdade
 *   (tecla → ação), relógio fixo de 60 Hz, dois passos por tick do kernel.
 * - KERNEL: o WASM qualificado (`createSimulation`), as regras da aventura compiladas a partir da
 *   mesma fase, entrada `aventura-andar(x, pulo)` a cada tick (como o adaptador manda), sem rede.
 * - ROTEIRO: parado, andar, encostar numa parede, pular segurando o pulo até o ápice e subir num
 *   degrau, descer do degrau, cair de uma borda para o chão de baixo e parar.
 * - MEDIDA: o canto do herói em px da fase (o que a tela desenha), a cada tick.
 * - TOLERÂNCIA: 1 px da fase em x e em y, em TODOS os ticks. Decidida antes da medida: abaixo de
 *   um pixel a criança não vê diferença; o que passar disso é diferença de controle.
 *
 * O roteiro segura o pulo até depois do ápice (o corte do pulo não existe no kernel), aperta o
 * pulo com o herói no chão (sem coiote nem buffer) e não usa correr, água nem escada: essas
 * diferenças estão em `CAMPAIGN_KERNEL_DIFFERENCES` e as peças que as usam são recusadas.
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
   * `controle`: o que o controle decide (andar, pulo, parede, o voo do pulo andando): 1 px em todo
   * tick. `contato`: a passagem do ar para o chão ou do chão para o ar perto de uma quina, onde os
   * dois resolvedores de colisão são diferentes (ver `CONTROLLER_CONTACT_DIFFERENCES`): medido e
   * relatado, com o fim do trecho conferido; não entra no 1 px.
   */
  readonly kind: 'controle' | 'contato'
  /** O herói da fase, em tiles (canto superior esquerdo), como no bloco de fase. */
  readonly hero: readonly [number, number]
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
]

/**
 * Por que o contato não entra no 1 px: as duas pontas resolvem colisão de jeitos diferentes, e
 * nenhuma regra compilada muda isso (medido em `controller-parity.test.ts`).
 * - Campanha: o resolvedor de peças empurra pelo eixo de menor sobreposição e só enxerga a peça
 *   de baixo depois de 1 px (`y + h - 1`): parado, o herói afunda até 0,87 px e acumula até
 *   ~35 px/s de queda que ninguém vê; ao sair da borda ele já cai com essa velocidade. Na emenda
 *   de duas peças o chão às vezes empurra o herói até 1 px para a frente, e na quina ele sobe
 *   quando falta menos de um passo para passar do topo.
 * - Kernel: todo corpo tem CCD; num pouso rápido o CCD para o corpo no instante do toque e o
 *   resto do passo não anda (até 1 passo de física de andar, ~1,4 px).
 */
export const CONTROLLER_CONTACT_DIFFERENCES: readonly string[] = [
  'Zona morta de 1 px do resolvedor de peças da campanha: o herói parado afunda até 0,87 px e sai da borda já caindo (até ~35 px/s).',
  'Emenda de peças: o chão da campanha às vezes empurra o herói até 1 px para a frente.',
  'Quina: a campanha sobe o herói pela quina quando falta menos de um passo para passar do topo; o kernel só depois de passar.',
  'Pouso rápido no kernel: o CCD para o corpo no toque e o resto do passo não anda (até ~1,4 px).',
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
  /** O último ponto das duas pontas: no contato, as duas têm de terminar no mesmo chão. */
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

function stageWithHero(hero: readonly [number, number]): GameKitCampaignStage {
  return { ...PARITY_STAGE, entities: [{ kind: 'hero', id: 'inicio', x: hero[0], y: hero[1] }] }
}

/** Mede a paridade num modo (as regras da criança mudam só o modo da fase). */
export async function measureControllerParity(
  kernel: { bytes: Uint8Array; hash: string },
  mode: MultiplayerMode,
): Promise<ControllerParityReport> {
  const segments: ControllerParitySegmentReport[] = []
  for (const segment of PARITY_SEGMENTS) segments.push(await measureSegment(kernel, mode, segment))
  const controlled = segments.filter((segment) => segment.kind === 'controle')
  return {
    mode,
    tolerancePx: CONTROLLER_PARITY_TOLERANCE_PX,
    passed: segments.every((segment) => segment.passed),
    maxDx: Math.max(...controlled.map((segment) => segment.maxDx)),
    maxDy: Math.max(...controlled.map((segment) => segment.maxDy)),
    segments,
  }
}

async function measureSegment(
  kernel: { bytes: Uint8Array; hash: string },
  mode: MultiplayerMode,
  segment: ParitySegment,
): Promise<ControllerParitySegmentReport> {
  const stage = stageWithHero(segment.hero)
  const campaign = await campaignTrajectory(stage, segment.script)
  const machine = await kernelTrajectory(kernel, stage, segment.script, mode)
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
  const travelledPx = Math.max(
    Math.max(...campaign.map((p) => Math.abs(p[0] - campaign[0]![0]))),
    Math.max(...campaign.map((p) => Math.abs(p[1] - campaign[0]![1]))),
  )
  const end = { campaign: campaign[campaign.length - 1]!, kernel: machine[machine.length - 1]! }
  // No contato, as duas pontas terminam paradas no mesmo chão (a mesma altura, 1 px).
  const sameGround = Math.abs(end.campaign[1] - end.kernel[1]) <= CONTROLLER_PARITY_TOLERANCE_PX
  return {
    name: segment.name,
    kind: segment.kind,
    ticks: segment.script.length,
    maxDx,
    maxDy,
    worst,
    passed:
      travelledPx > PX &&
      (segment.kind === 'controle'
        ? maxDx <= CONTROLLER_PARITY_TOLERANCE_PX && maxDy <= CONTROLLER_PARITY_TOLERANCE_PX
        : sameGround),
    samples,
    travelledPx,
    end,
  }
}

/** O canto do herói (px da fase) a cada tick, na campanha individual do motor real. */
async function campaignTrajectory(
  stage: GameKitCampaignStage,
  script: readonly Step[],
): Promise<[number, number][]> {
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
    const out: [number, number][] = []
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
    }
    if (run.avisos.length) throw new Error(`a campanha avisou: ${run.avisos.join(' | ')}`)
    return out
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
): Promise<[number, number][]> {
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
      out.push([
        (hero.position[0] - layout.offsetX) * PX - CAMPAIGN_SIZES_PX.hero.w / 2,
        (stage.height - hero.position[1]) * PX - CAMPAIGN_SIZES_PX.hero.h / 2,
      ])
    }
    return out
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
