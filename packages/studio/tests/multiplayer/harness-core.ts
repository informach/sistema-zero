/**
 * Núcleo do harness de adaptadores (MP-33), igual no Bun e no navegador.
 *
 * Cada cenário abre uma sala local da MP-32 (`createLocalRoom`, kernel WASM qualificado), quatro
 * janelas com o runtime real do motor (uma por vaga) e um adaptador por janela. A cada tick: o
 * adaptador devolve a entrada, a sala avança, cada janela recebe o estado da SUA participação e
 * as checagens de `contract.ts` comparam o kernel com o que o motor mostra.
 *
 * O ambiente fornece o kernel, as regras já compiladas e as janelas; o núcleo não lê disco nem
 * compila nada (isso fica em `adapter-harness.ts`, só no Bun, e na página do e2e).
 */
import type {
  EngineId,
  MultiplayerMode,
  PlayerSlot,
  PredictionRender,
} from '@sistemazero/core/multiplayer'
import {
  type Adapter,
  type AdapterPresentationDescriptor,
  type EngineRuntimeBridge,
  encodeParticipantState,
  encodePredictionRender,
  type ParticipantState,
  PresentationError,
} from '../../src/official-extensions/multiplayer/adapter-runtime-contract'
import { GAME_2D_PRESENTATION } from '../../src/official-extensions/multiplayer/adapters/game2d'
import {
  createGame2dRuntimeBridge,
  type Game2dReplicaAppearance,
} from '../../src/official-extensions/multiplayer/adapters/game2dRuntimeBridge'
import { createLocalRoom } from '../../src/official-extensions/multiplayer/simulator/controller'
import { simulatorControls } from '../../src/official-extensions/multiplayer/simulator/rulesControls'
import {
  type LocalRoomController,
  LocalRoomError,
  NETWORK_PRESETS,
  type NetworkProfile,
  type PlayerView,
} from '../../src/official-extensions/multiplayer/simulator/types'
import {
  type AdapterCheck,
  CHECK_NAMES,
  CheckLedger,
  type CheckName,
  guarded,
  inspectEffects,
  inspectSeat,
  PRO_TARGET_CHECKS,
  type PresentationHost,
  type PresentationObservation,
  presentationPicture,
  recordingBridge,
  SeatRecord,
} from './contract'
import { type Game2dWindow, observeRuntime } from './game2dWindow'

export type AdapterTarget = 'browser' | 'native-python' | 'web-export' | 'pro'
export type RulesVariant = MultiplayerMode | 'hybrid'
export const MODES: readonly MultiplayerMode[] = ['cooperative', 'turn-based', 'competitive-action']

export interface ScenarioHashes {
  /** SHA-256 do estado público confirmado da vaga 1 no fim do cenário. */
  readonly kernel: string
  /** SHA-256 do retrato da apresentação das quatro janelas no fim do cenário. */
  readonly presentation: string
}

export interface AdapterEvidence {
  readonly engineId: EngineId
  readonly mode: MultiplayerMode
  readonly target: AdapterTarget
  readonly passed: boolean
  readonly stateHashes: Readonly<Record<string, ScenarioHashes>>
  readonly checks: readonly AdapterCheck[]
  readonly artifactHashes: Readonly<Record<string, string>>
  /** Onde rodou: runtime real numa janela falsa do Bun ou no Chromium. */
  readonly environment: 'bun-window-falsa' | 'chromium' | 'firefox' | 'webkit'
  /** Sempre local: nenhuma destas verificações vale como homologação online. */
  readonly scope: 'local'
  /** `official` ou `fixture:<nome>`: o runner de release só aceita `official`. */
  readonly adapter: string
  /** O que esta evidência NÃO verifica. */
  readonly pending: readonly string[]
}

export const PENDING_VERIFICATIONS: readonly string[] = [
  'Servidor real, filas e deduplicação durável (MP-18).',
  'Ponte do Estúdio, SDK mp/sz e prévias reais (MP-21/22): o runtime não executa mp.*.',
  'Python nativo (MP-49). Pro e export web têm alvos próprios (MP-44 e MP-50).',
  'Homologação online e adapter-support.json assinado: não gerados por resultados locais.',
]

/**
 * O alvo `pro` (MP-44) roda os cenários com a cópia do motor que a conversão escreveu no projeto
 * Pro e as regras compiladas da árvore Pro. Ele não abre a prévia nem a sala do Pro no navegador.
 */
export const PRO_PENDING_VERIFICATIONS: readonly string[] = [
  'Servidor real, filas e deduplicação durável (MP-18).',
  'Prévia, laboratório e sala online do Pro no navegador: a troca das cópias pela porta nativa e pelo SDK no host (MP-50).',
  'Python nativo (MP-49). O export web tem alvo próprio (MP-50).',
  'Homologação online e adapter-support.json assinado: não gerados por resultados locais.',
]

/** Uma checagem que o ambiente de um alvo já fez antes dos cenários (o projeto Pro convertido). */
export interface TargetCheck {
  readonly name: CheckName
  readonly passed: boolean
  readonly detail: string | null
}

/** Aparência aprovada de cada definição das regras da família (cores da identidade Kids). */
export const FAMILY_APPEARANCE: Readonly<Record<string, Game2dReplicaAppearance>> = {
  hero: { w: 18, h: 18, color: '#38bdf8', ownColor: '#facc15' },
  coin: { w: 12, h: 12, color: '#fbbf24', hiddenWhen: 'field.taken' },
  spark: { w: 6, h: 6, color: '#f472b6' },
  ground: { w: 440, h: 6, color: '#475569' },
  ball: { w: 12, h: 12, color: '#a3e635' },
}

export type PresentationWindow = Pick<
  Game2dWindow,
  'key' | 'frame' | 'global' | 'listenerCount' | 'errors'
>
export interface HarnessPresentation {
  readonly controlAction: string | null
  readonly actionKey: string
  readonly window: PresentationWindow
  readonly observed: PresentationObservation
  readonly host: PresentationHost
  readonly baseline: number
  stage(): { width: number; height: number }
  restartProject(): void | Promise<void>
  release(): void
  /**
   * Espera o que a ponte já pediu chegar à tela do motor. Os motores JavaScript aplicam na hora; a
   * camada da partida dos motores Python recebe os lotes numa microtarefa (`flush`), e o jogo da
   * criança pinta o quadro dele aqui.
   */
  settle?(): Promise<void>
}

export interface HarnessEnvironment {
  readonly engineId?: EngineId
  /** O alvo para o qual o ambiente foi preparado (padrão: `browser`). */
  readonly target?: AdapterTarget
  /** As checagens do alvo feitas na preparação (só `pro`). */
  readonly targetChecks?: readonly TargetCheck[]
  /**
   * Checagens do motor que não dependem das telas, por modo: no Jogo 2D Avançado, a
   * `controller-parity` (MP-35), a trajetória do kernel contra a da campanha individual.
   */
  engineChecks?(mode: MultiplayerMode): Promise<readonly TargetCheck[]>
  readonly descriptor?: AdapterPresentationDescriptor
  createPresentation?(slot: PlayerSlot, rules: unknown): Promise<HarnessPresentation>
  readonly name: AdapterEvidence['environment']
  /**
   * `false` quando a tela do motor não mostra o giro das entidades (a camada do Raylib 3D é um
   * marcador de frente para a câmera; o giro é do jogo da criança). A posição continua conferida.
   */
  readonly rotationPresented?: boolean
  readonly kernel: { bytes: Uint8Array; hash: string }
  /** Regras compiladas pelo compilador real, por variante. */
  readonly rules: Readonly<Record<RulesVariant, unknown>>
  /** Uma janela nova com o runtime real e a parte individual do projeto. */
  createWindow(slot: PlayerSlot): Game2dWindow
  /** Devolve a janela depois do descarte (o navegador remove o iframe). */
  releaseWindow?(window: Game2dWindow): void
  readonly artifactHashes: Readonly<Record<string, string>>
}

/** Narrow a driver only after checking its actual engine identity. */
export function bridgeForEngine<E extends EngineId>(
  bridge: EngineRuntimeBridge<EngineId>,
  engineId: E,
): EngineRuntimeBridge<E> {
  if (bridge.engineId !== engineId)
    throw new PresentationError('ENGINE_MISMATCH', 'Ponte de outro motor no harness.')
  return { ...bridge, engineId }
}

export interface AdapterUnderTest {
  /** `official` ou `fixture:<nome>`. */
  readonly name: string
  create(bridge: EngineRuntimeBridge<EngineId>): Adapter
}

export interface VerificationRequest {
  readonly engineId: EngineId
  readonly mode: MultiplayerMode
  readonly target: AdapterTarget
  readonly adapter: AdapterUnderTest | null
  readonly environment: HarnessEnvironment
  /** Só para os testes do próprio harness: limita os cenários. */
  readonly scenarios?: readonly string[]
  /** A suíte longa pode liberar recursos da partida anterior antes de criar a próxima. */
  readonly beforeScenario?: () => Promise<void>
}

const SLOTS: readonly PlayerSlot[] = [1, 2, 3, 4]
const FLAKY: NetworkProfile = NETWORK_PRESETS['bad-wifi']

async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
}

function definitionIndex(rules: unknown): Map<string, number> {
  const entities = (rules as { entities?: readonly { id?: unknown }[] }).entities ?? []
  return new Map(
    entities.flatMap((entity, index) =>
      typeof entity.id === 'string' ? [[entity.id, index] as const] : [],
    ),
  )
}

function appearanceList(rules: unknown): Game2dReplicaAppearance[] {
  const entities = (rules as { entities?: readonly { id?: unknown }[] }).entities ?? []
  return entities.map(
    (entity) => FAMILY_APPEARANCE[String(entity.id)] ?? { w: 10, h: 10, color: '#94a3b8' },
  )
}

interface Seat {
  readonly slot: PlayerSlot
  readonly presentation: HarnessPresentation
  readonly window: PresentationWindow
  readonly observed: PresentationObservation
  readonly host: PresentationHost
  readonly record: SeatRecord
  readonly bridge: EngineRuntimeBridge<EngineId>
  readonly baseline: number
  adapter: Adapter | null
  view: PlayerView | null
  state: ParticipantState | null
  render: PredictionRender | null
  seen: Set<string>
}

/** Uma partida de um cenário: sala, janelas e adaptadores. */
class Match {
  readonly seats = new Map<PlayerSlot, Seat>()
  readonly definitions: Map<string, number>
  private closing: Promise<void> | null = null

  private constructor(
    readonly room: LocalRoomController,
    readonly rules: unknown,
    readonly scenario: string,
    readonly ledger: CheckLedger,
    private readonly request: VerificationRequest,
  ) {
    this.definitions = definitionIndex(rules)
  }

  static async open(
    request: VerificationRequest,
    variant: RulesVariant,
    scenario: string,
    ledger: CheckLedger,
    network: NetworkProfile = NETWORK_PRESETS.ideal,
  ) {
    const rules = request.environment.rules[variant]
    const room = await createLocalRoom({
      rules,
      kernel: request.environment.kernel,
      seed: { public: [11, 22, 55, 66], private: [33, 44, 77, 88, 99, 111, 222, 333] },
      simulationId: 'a0000000-0000-4000-8000-000000000033',
      network,
      networkSeed: 0x33,
    })
    const match = new Match(room, rules, scenario, ledger, request)
    try {
      for (const slot of SLOTS) await room.join(slot)
      await room.start()
      for (const slot of SLOTS) match.seats.set(slot, await match.createSeat(slot))
      for (const slot of SLOTS) await match.attach(slot)
      return match
    } catch (error) {
      await match.close()
      throw error
    }
  }

  private async createSeat(slot: PlayerSlot): Promise<Seat> {
    const env = this.request.environment
    const presentation = env.createPresentation
      ? await env.createPresentation(slot, this.rules)
      : this.createBasicPresentation(slot)
    const { window, observed, host, baseline } = presentation
    const record = new SeatRecord()
    const seat: Seat = {
      slot,
      presentation,
      window,
      observed,
      host,
      record,
      bridge: recordingBridge(host, record, observed, () => seat.state),
      baseline,
      adapter: null,
      view: null,
      state: null,
      render: null,
      seen: new Set(),
    }
    // O sprite do jogo individual existe antes do Multiplayer entrar.
    this.ledger.expect(
      'solo-intact',
      this.scenario,
      Boolean(window.global('cenario')),
      () => `vaga ${slot}: o jogo individual não criou o cenário`,
    )
    return seat
  }

  private createBasicPresentation(slot: PlayerSlot): HarnessPresentation {
    const env = this.request.environment
    if (!env.createWindow) throw new Error('O ambiente não fornece janelas do motor.')
    const window = env.createWindow(slot)
    const baseline = window.listenerCount()
    const observed = observeRuntime(window.api)
    const controls = simulatorControls(this.rules)
    const host = createGame2dRuntimeBridge({
      api: observed.api,
      events: window.events,
      context: () => window.context,
      appearance: appearanceList(this.rules),
      descriptor: GAME_2D_PRESENTATION,
      controls,
    })
    return {
      window,
      observed,
      host,
      baseline,
      controlAction: controls.movement?.action ?? null,
      actionKey: ' ',
      stage: () => ({ width: window.api.stageWidth(), height: window.api.stageHeight() }),
      restartProject: () => window.api.restart(),
      release: () => env.releaseWindow?.(window),
    }
  }

  async attach(slot: PlayerSlot) {
    const seat = this.seats.get(slot)!
    seat.view = this.room.view(slot)
    seat.adapter = this.request.adapter!.create(seat.bridge)
    await seat.adapter.attach({ playerSlot: slot, rules: this.rules })
  }

  seat(slot: PlayerSlot) {
    return this.seats.get(slot)!
  }

  /** Avança `count` ticks: entrada de cada adaptador, passo da sala e apresentação. */
  async advance(count = 1) {
    for (let index = 0; index < count; index++) {
      const tick = this.room.stats().tick + 1
      for (const seat of this.seats.values()) {
        if (!seat.adapter || !seat.view) continue
        guarded(this.ledger, this.scenario, `vaga ${seat.slot} collectInput`, () => {
          for (const input of seat.adapter!.collectInput(tick)) {
            const request = { action: input.action, values: input.values }
            if (input.action === seat.presentation.controlAction) seat.view!.sendInput(request)
            else seat.view!.sendAction(request)
          }
        })
      }
      await this.room.step()
      for (const seat of this.seats.values()) await this.present(seat)
    }
  }

  async present(seat: Seat) {
    if (!seat.adapter || !seat.view) return
    const state = seat.view.current()
    if (!state.confirmed) return
    seat.state = state.confirmed
    seat.render = state.render
    for (const effect of state.effects)
      if (effect.recipient === null || effect.recipient === seat.slot)
        seat.seen.add(effect.effectId)
    guarded(this.ledger, this.scenario, `vaga ${seat.slot} applyConfirmed`, () =>
      seat.adapter!.applyConfirmed(encodeParticipantState(state.confirmed!), state.effects),
    )
    if (state.render)
      guarded(this.ledger, this.scenario, `vaga ${seat.slot} applyPredicted`, () =>
        seat.adapter!.applyPredicted(encodePredictionRender(state.render!)),
      )
    await seat.presentation.settle?.()
    // Dois quadros do motor (60 Hz) por tick do kernel (30 Hz).
    seat.window.frame()
    seat.window.frame()
    this.inspect(seat, false)
  }

  inspect(seat: Seat, final: boolean) {
    if (!seat.state) return
    inspectSeat(
      {
        slot: seat.slot,
        state: seat.state,
        render: seat.render,
        record: seat.record,
        host: seat.host,
        observed: seat.observed,
        stage: seat.presentation.stage(),
        definitions: this.definitions,
        descriptor: this.request.environment.descriptor ?? GAME_2D_PRESENTATION,
        rotationPresented: this.request.environment.rotationPresented !== false,
      },
      this.ledger,
      this.scenario,
    )
    inspectEffects(seat.slot, seat.record, seat.seen, this.ledger, this.scenario, final)
  }

  /** Ticks até a condição valer (ou falha com o rótulo). */
  async until(label: string, condition: () => boolean, max = 90, realTimeMs = 0) {
    for (let index = 0; index < max; index++) {
      if (condition()) return true
      if (realTimeMs) await new Promise((done) => setTimeout(done, realTimeMs))
      await this.advance()
    }
    if (condition()) return true
    this.ledger.fail('adapter-errors', this.scenario, `esperou ${max} ticks por: ${label}`)
    return false
  }

  /** Solta o adaptador da vaga e confere que ele saiu limpo (`dispose`). */
  async detach(seat: Seat, reason: string) {
    if (!seat.adapter) return
    guarded(this.ledger, this.scenario, `vaga ${seat.slot} detach`, () => seat.adapter!.detach())
    await seat.presentation.settle?.()
    const replicas = seat.observed.liveReplicas().length
    this.ledger.expect(
      'dispose',
      this.scenario,
      replicas === 0 && seat.record.subscriptions === 0,
      () =>
        `vaga ${seat.slot} (${reason}): depois do detach ficaram ${replicas} réplicas e ` +
        `${seat.record.subscriptions} assinaturas`,
    )
    seat.adapter = null
    seat.view = null
  }

  /** Recomeço da sala: os adaptadores saem limpos, as pontes limpam e a rodada nova começa. */
  async resetRoom() {
    await this.room.reset()
    for (const seat of this.seats.values()) {
      await this.detach(seat, 'recomeço')
      seat.host.clear()
      seat.record.clearHandles()
      seat.record.resetEffects()
      seat.seen.clear()
      seat.state = null
    }
    await this.room.start()
    for (const slot of SLOTS) await this.attach(slot)
  }

  /** Repetir a limpeza conserva a mesma falha sem reinspecionar pontes já descartadas. */
  close(): Promise<void> {
    this.closing ??= this.closeOnce()
    return this.closing
  }

  /** Encerra a sala, solta os adaptadores e descarta as pontes. */
  private async closeOnce() {
    for (const seat of this.seats.values()) this.inspect(seat, true)
    await this.room.dispose()
    for (const seat of this.seats.values()) {
      if (seat.view) {
        let closed = false
        try {
          seat.view.current()
        } catch (error) {
          closed = error instanceof LocalRoomError
        }
        this.ledger.expect(
          'room-closed',
          this.scenario,
          closed,
          () => `vaga ${seat.slot}: a visão continuou respondendo depois do fim da sala`,
        )
      }
      await this.detach(seat, 'fim da sala')
      seat.host.dispose()
      await seat.presentation.settle?.()
      const sprites = seat.observed.liveSprites().length
      const listeners = seat.window.listenerCount()
      this.ledger.expect(
        'dispose',
        this.scenario,
        sprites === 0 && listeners === seat.baseline,
        () =>
          `vaga ${seat.slot}: depois do descarte ficaram ${sprites} sprites e ` +
          `${listeners - seat.baseline} listeners`,
      )
      const cenario = seat.window.global('cenario')
      this.ledger.expect(
        'solo-intact',
        this.scenario,
        Boolean(cenario) && !seat.observed.destroyed(cenario),
        () => `vaga ${seat.slot}: o sprite do jogo individual foi destruído pela ponte`,
      )
      const runtimeErrors = seat.window.errors.filter((message) => !message.startsWith('aviso:'))
      this.ledger.expect(
        'adapter-errors',
        this.scenario,
        runtimeErrors.length === 0,
        () => `vaga ${seat.slot}: o runtime registrou ${runtimeErrors[0]}`,
      )
      seat.presentation.release()
    }
    this.ledger.pass('adapter-errors', this.scenario)
  }

  async hashes(): Promise<ScenarioHashes> {
    const first = this.seat(1).state
    return {
      kernel: await sha256(JSON.stringify(first?.publicState ?? null)),
      presentation: await sha256(
        JSON.stringify(SLOTS.map((slot) => presentationPicture(this.seat(slot).record))),
      ),
    }
  }

  publicState(slot: PlayerSlot = 2) {
    return this.seat(slot).state?.publicState ?? null
  }
}

const heroOf = (match: Match, owner: PlayerSlot, viewer: PlayerSlot = 2) =>
  match
    .publicState(viewer)
    ?.entities.find((entity) => entity.definitionId === 'hero' && entity.ownerSlot === owner)

const actionState = (match: Match, slot: PlayerSlot, operationId: string) =>
  match
    .seat(slot)
    .view?.current()
    .actions.find((action) => action.operationId === operationId)

const COIN_10 = { action: 'collect', entityId: 10, values: [10, 0, 1, 0] }

// ------------------------------------------------------------------ cenários

type ScenarioRun = (match: Match) => Promise<void>

/** Partida com rede ruim: réplicas, dono, transformação, privado e teclado. */
const partida: ScenarioRun = async (match) => {
  await match.advance(3)
  const start1 = heroOf(match, 1)?.position[0] ?? 0
  const start2 = heroOf(match, 2)?.position[0] ?? 0
  // Para a esquerda, longe do herói 2: a física do kernel empurraria quem estivesse no caminho.
  match.seat(1).window.key('ArrowLeft', 'keydown')
  await match.advance(12)
  match.seat(1).window.key('ArrowLeft', 'keyup')
  // Passa do tick 30: o kernel revela o campo privado de cada herói só ao dono.
  await match.advance(25)
  const moved1 = (heroOf(match, 1)?.position[0] ?? 0) - start1
  const moved2 = (heroOf(match, 2)?.position[0] ?? 0) - start2
  match.ledger.expect(
    'input',
    match.scenario,
    moved1 < -0.5 && Math.abs(moved2) < 1e-9,
    () => `a seta na janela 1 moveu o herói 1 em ${moved1} e o herói 2 em ${moved2}`,
  )
}

/** A key-bound button must use the acknowledged action channel, even on a lossy network. */
const botoes: ScenarioRun = async (match) => {
  await match.advance(3)
  const seat = match.seat(1)
  seat.window.key(seat.presentation.actionKey, 'keydown')
  seat.window.key(seat.presentation.actionKey, 'keyup')
  const accepted = () => seat.view!.current().actions.some((action) => action.state === 'accepted')
  await match.until('o botão receber confirmação da ação', accepted)
  match.ledger.expect(
    'input',
    match.scenario,
    accepted(),
    () => 'O botão não recebeu confirmação pelo canal de ações.',
  )
}

/** Dois jogadores pegam a mesma moeda no mesmo tick: o kernel aceita um. */
const coleta: ScenarioRun = async (match) => {
  await match.advance(3)
  const one = match.seat(1).view!.sendAction(COIN_10)
  const two = match.seat(2).view!.sendAction(COIN_10)
  await match.until('as duas coletas responderem', () =>
    [actionState(match, 1, one), actionState(match, 2, two)].every(
      (action) => action && action.state !== 'pending',
    ),
  )
  await match.advance(5)
  const states = [actionState(match, 1, one), actionState(match, 2, two)]
  const accepted = states.filter((action) => action?.state === 'accepted').length
  const refused = states.filter((action) => action?.state === 'refused')
  const scores = SLOTS.map(
    (slot) => match.seat(slot).record.presentedKinds.filter((kind) => kind === 'score').length,
  )
  match.ledger.expect(
    'concurrent-collect',
    match.scenario,
    accepted === 1 &&
      refused.length === 1 &&
      match.publicState()?.teams[0]?.score === 1 &&
      scores.every((count) => count === 1),
    () =>
      `aceitas ${accepted}, recusadas ${refused.map((a) => a?.code).join(',')}, placar ` +
      `${match.publicState()?.teams[0]?.score}, pontos apresentados por janela ${scores.join(',')}`,
  )
}

/** Vez inválida: quem não está na vez é recusado e a tela não muda. */
const vez: ScenarioRun = async (match) => {
  await match.advance(3)
  const sparks = () =>
    match.publicState()?.entities.filter((entity) => entity.definitionId === 'spark').length ?? 0
  const current = match.publicState()?.currentPlayer
  const before = sparks()
  const replicasBefore = SLOTS.map((slot) => match.seat(slot).observed.liveReplicas().length)
  const outOfTurn = match.seat(2).view!.sendAction({ action: 'fire' })
  await match.until('a ação fora da vez responder', () => {
    const state = actionState(match, 2, outOfTurn)
    return Boolean(state && state.state !== 'pending')
  })
  const refused = actionState(match, 2, outOfTurn)
  const replicasAfter = SLOTS.map((slot) => match.seat(slot).observed.liveReplicas().length)
  match.ledger.expect(
    'invalid-turn',
    match.scenario,
    current === 1 &&
      refused?.state === 'refused' &&
      refused.code === 'RULES_INVALID' &&
      sparks() === before &&
      replicasAfter.every((count, index) => count === replicasBefore[index]),
    () =>
      `vez do jogador ${current}; ação do jogador 2: ${refused?.state}/${refused?.code}; ` +
      `réplicas antes ${replicasBefore.join(',')} e depois ${replicasAfter.join(',')}`,
  )
  // O jogador 1 passa a vez; agora o 2 pode agir e todas as janelas veem a faísca.
  match.seat(1).view!.sendAction({ action: 'pass' })
  await match.until('a vez passar ao jogador 2', () => match.publicState()?.currentPlayer === 2)
  const inTurn = match.seat(2).view!.sendAction({ action: 'fire' })
  await match.until('a faísca nascer', () => sparks() > before)
  await match.advance(2)
  match.ledger.expect(
    'invalid-turn',
    match.scenario,
    actionState(match, 2, inTurn)?.state === 'accepted' &&
      SLOTS.every((slot) => match.seat(slot).record.presentedKinds.includes('turn')),
    () => 'na própria vez a ação não foi aceita ou a troca de vez não apareceu em todas as janelas',
  )
}

/**
 * Valores `choice` e `entity-ref` pelo canal de ações (MP-33). Quem age é quem está na vez (nos
 * turnos) ou o jogador 1. Os inválidos são recusados e nada muda: a opção 7, que não existe, já na
 * borda (o formato das regras, `INVALID_INPUT`); a moeda 10 numa geração que ela não tem e o herói
 * no lugar de uma moeda, pelo kernel (`RULES_INVALID`). A cor válida chega ao kernel e a todas as
 * telas pela ponte.
 */
const valores: ScenarioRun = async (match) => {
  await match.advance(3)
  const slot = (match.publicState()?.currentPlayer ?? 1) as PlayerSlot
  const seat = match.seat(slot)
  const own = heroOf(match, slot)
  const choice = () =>
    heroOf(match, slot)?.fields.find((field) => field.fieldId === 'escolha')?.value
  const coin = () =>
    match.publicState()?.entities.find((entity) => entity.entityId === COIN_10.entityId)
  const coinTaken = () => coin()?.fields.find((field) => field.fieldId === 'taken')?.value
  const answered = (operationId: string) => () => {
    const state = actionState(match, slot, operationId)
    return Boolean(state && state.state !== 'pending')
  }
  const before = { choice: JSON.stringify(choice()), taken: coinTaken() }
  const refused: string[] = []
  for (const [label, request, where] of [
    ['opção que não existe', { action: 'escolher', values: [7] }, 'borda'],
    ['moeda numa geração que ela não tem', { action: 'collect', values: [10, 0, 2, 0] }, 'kernel'],
    [
      'herói no lugar de uma moeda',
      { action: 'collect', values: [own?.entityId ?? 1, 0, 1, 0] },
      'kernel',
    ],
  ] as const) {
    let operationId: string
    try {
      operationId = seat.view!.sendAction(request)
    } catch (error) {
      if (!(where === 'borda' && error instanceof LocalRoomError && error.code === 'INVALID_INPUT'))
        refused.push(`${label}: a borda recusou com ${String(error)}`)
      continue
    }
    if (where === 'borda') {
      refused.push(`${label}: a borda deixou passar`)
      continue
    }
    await match.until(`a ação inválida (${label}) responder`, answered(operationId))
    const state = actionState(match, slot, operationId)
    if (state?.state !== 'refused' || state.code !== 'RULES_INVALID')
      refused.push(`${label}: ${state?.state}/${state?.code}`)
  }
  await match.advance(2)
  const unchanged =
    JSON.stringify(choice()) === before.choice && coinTaken() === before.taken && own !== undefined
  const valid = seat.view!.sendAction({ action: 'escolher', values: [2] })
  await match.until('a cor válida responder', answered(valid))
  await match.advance(3)
  const shown = SLOTS.map(
    (viewer) =>
      match.seat(viewer).record.views.get(own?.entityId ?? -1)?.presentation['field.escolha'],
  )
  const confirmed = choice() as { kind?: string; id?: number } | undefined
  match.ledger.expect(
    'action-values',
    match.scenario,
    refused.length === 0 &&
      unchanged &&
      actionState(match, slot, valid)?.state === 'accepted' &&
      confirmed?.kind === 'choice' &&
      confirmed.id === 2 &&
      shown.every((value) => value === 2),
    () =>
      `inválidas não recusadas: ${refused.join('; ') || '-'}; estado igual: ${unchanged}; ` +
      `cor válida ${actionState(match, slot, valid)?.state} com ${JSON.stringify(confirmed)}; ` +
      `telas mostram ${JSON.stringify(shown)}`,
  )
}

/** Faísca nasce e some; a próxima reaproveita o id com geração nova. */
const nascerESumir: ScenarioRun = async (match) => {
  await match.advance(2)
  const spark = () =>
    match.publicState()?.entities.find((entity) => entity.definitionId === 'spark')
  match.seat(1).view!.sendAction({ action: 'fire' })
  const born = await match.until('a faísca nascer', () => Boolean(spark()))
  const first = spark()
  const shownEverywhere = SLOTS.every(
    (slot) => first && match.seat(slot).host.findBoundEntity(first.entityId) !== null,
  )
  await match.until('a faísca sumir', () => !spark(), 40)
  await match.advance(2)
  const goneEverywhere = SLOTS.every(
    (slot) => first && match.seat(slot).host.findBoundEntity(first.entityId) === null,
  )
  match.seat(1).view!.sendAction({ action: 'fire' })
  await match.until('a segunda faísca nascer', () => Boolean(spark()))
  await match.advance(2)
  const second = spark()
  match.ledger.expect(
    'spawn-despawn',
    match.scenario,
    born &&
      shownEverywhere &&
      goneEverywhere &&
      Boolean(second) &&
      (second!.entityId !== first!.entityId || second!.generation !== first!.generation),
    () =>
      `faísca ${first?.entityId}/g${first?.generation} apareceu em todas: ${shownEverywhere}; ` +
      `sumiu de todas: ${goneEverywhere}; segunda ${second?.entityId}/g${second?.generation}`,
  )
}

/** Sair e voltar no ponto seguro: época e geração novas, réplica trocada em todas as janelas. */
const reconexao: ScenarioRun = async (match) => {
  await match.advance(3)
  const seat3 = match.seat(3)
  const epoch = seat3.view!.current().seatEpoch
  const hero = heroOf(match, 3)
  await match.room.leave(3)
  await match.detach(seat3, 'saída')
  seat3.host.clear()
  seat3.record.clearHandles()
  seat3.state = null
  await match.advance(3)
  const goneEverywhere = ([1, 2, 4] as const).every(
    (slot) => hero && match.seat(slot).host.findBoundEntity(hero.entityId) === null,
  )
  await match.room.join(3)
  // The replay advances the same four ticks while the new prediction initializes.
  // Native compilation time must not choose how many authoritative frames are replayed.
  await match.advance(4)
  match.ledger.expect(
    'reconnect',
    match.scenario,
    match.room.stats().players.includes(3),
    () => 'a vaga 3 não foi admitida no ponto seguro dos quatro ticks previstos',
  )
  let connected = false
  for (let attempt = 0; attempt < 300; attempt++) {
    try {
      connected = match.room.view(3).current().confirmed !== null
    } catch {
      connected = false
    }
    if (connected) break
    // Preparation only: the kernel replay stays fixed. The six-second ceiling
    // is the same as the previous 300 attempts at 20 ms each.
    await new Promise((done) => setTimeout(done, 20))
  }
  if (!connected) throw new Error('A previsão da vaga 3 não ficou pronta no prazo de preparação.')
  await match.attach(3)
  await match.advance(5)
  const back = heroOf(match, 3)
  const newEpoch = seat3.view?.current().seatEpoch ?? 0
  match.ledger.expect(
    'reconnect',
    match.scenario,
    goneEverywhere &&
      newEpoch > epoch &&
      Boolean(back) &&
      back!.generation !== hero?.generation &&
      SLOTS.every((slot) => match.seat(slot).host.findBoundEntity(back!.entityId) !== null),
    () =>
      `herói 3 sumiu de todas: ${goneEverywhere}; época ${epoch}→${newEpoch}; geração ` +
      `${hero?.generation}→${back?.generation}`,
  )
}

/** Pausa, restart do jogo numa janela e recomeço da sala. */
const pausaReinicioRecomeco: ScenarioRun = async (match) => {
  await match.advance(5)
  // Pausa com a seta apertada: a sala recusa passo, nada muda na tela, a tecla apertada durante a
  // pausa não vale e, na volta, o personagem para (a entrada zero da pausa chega ao kernel).
  match.seat(1).window.key('ArrowLeft', 'keydown')
  await match.advance(3)
  match.room.pause()
  for (const seat of match.seats.values()) seat.host.stop()
  const frozen = JSON.stringify(SLOTS.map((slot) => presentationPicture(match.seat(slot).record)))
  match.seat(1).window.key('ArrowDown', 'keydown')
  let refused = false
  try {
    await match.room.step()
  } catch (error) {
    refused = error instanceof LocalRoomError && error.code === 'PAUSED'
  }
  for (const seat of match.seats.values()) await match.present(seat)
  const unchanged =
    JSON.stringify(SLOTS.map((slot) => presentationPicture(match.seat(slot).record))) === frozen
  match.seat(1).window.key('ArrowDown', 'keyup')
  match.seat(1).window.key('ArrowLeft', 'keyup')
  match.room.resume()
  for (const seat of match.seats.values()) seat.host.resume()
  await match.advance(8)
  const settled = heroOf(match, 1)?.position ?? null
  await match.advance(4)
  const later = heroOf(match, 1)?.position ?? null
  const stopped =
    settled !== null &&
    (later?.every((value, axis) => Math.abs(value - settled[axis]!) < 1e-9) ?? false)
  match.ledger.expect(
    'pause',
    match.scenario,
    refused && unchanged && stopped,
    () =>
      `passo recusado: ${refused}; tela igual na pausa: ${unchanged}; herói 1 parado depois ` +
      `da pausa: ${stopped} (${settled?.join(',')} → ${later?.join(',')})`,
  )

  // Restart do próprio jogo (bloco "reiniciar" do aluno): a partida é do kernel, as réplicas
  // continuam ligadas e o desenho volta; o cenário individual também.
  const seat2 = match.seat(2)
  const bound = seat2.record.handles.size
  await seat2.presentation.restartProject()
  await match.advance(2)
  match.ledger.expect(
    'solo-intact',
    match.scenario,
    seat2.record.handles.size === bound && Boolean(seat2.window.global('cenario')),
    () => `o restart do jogo mudou as réplicas (${bound} → ${seat2.record.handles.size})`,
  )

  // Restart da execução pela prévia: handles antigos morrem, réplicas voltam, o cenário fica.
  const old = [...seat2.record.handles.values()][0]
  const view = old ? seat2.record.views.get(old.entityId) : undefined
  await seat2.host.restart()
  let stale = false
  if (old && view)
    try {
      seat2.host.applyReplica(old.handle, view)
    } catch (error) {
      stale = error instanceof PresentationError && error.code === 'STALE_HANDLE'
    }
  match.ledger.expect(
    'stale-reference',
    match.scenario,
    stale,
    () => 'um handle anterior ao restart do jogo ainda foi aceito pela ponte',
  )
  await match.advance(3)
  const cenario = seat2.window.global('cenario')
  match.ledger.expect(
    'solo-intact',
    match.scenario,
    Boolean(cenario) && !seat2.observed.destroyed(cenario),
    () => 'o restart com o Multiplayer apagou o sprite do jogo individual',
  )

  // Recomeço da sala: adaptadores saem, as pontes limpam e tudo volta do zero, sem duplicata.
  const before = [...match.seat(1).record.handles.values()][0]
  const beforeView = before ? match.seat(1).record.views.get(before.entityId) : undefined
  await match.resetRoom()
  await match.advance(5)
  let rejected = false
  if (before && beforeView)
    try {
      match.seat(1).host.applyReplica(before.handle, beforeView)
    } catch (error) {
      rejected = error instanceof PresentationError && error.code === 'STALE_HANDLE'
    }
  const counts = SLOTS.map((slot) => [
    match.seat(slot).observed.liveReplicas().length,
    match
      .publicState(slot)
      ?.entities.filter(
        (entity) => !match.seat(slot).observed.publishedWorld?.entities.has(entity.entityId),
      ).length ?? -1,
  ])
  match.ledger.expect(
    'reset',
    match.scenario,
    rejected && counts.every(([replicas, entities]) => replicas === entities),
    () =>
      `handle anterior recusado: ${rejected}; réplicas/entidades por janela: ` +
      counts.map((pair) => pair.join('/')).join(' '),
  )
}

/** Híbrido: cooperação (coleta), turnos (vez inválida) e ação (teclado), na mesma sala. */
const hibrido: ScenarioRun = async (match) => {
  await coleta(match)
  await match.until('a fase de turnos', () => match.publicState()?.phaseId === 'turns', 60)
  await vez(match)
  await match.until('a fase de ação', () => match.publicState()?.phaseId === 'action', 120)
  const start = heroOf(match, 2)?.position[0] ?? 0
  match.seat(2).window.key('ArrowLeft', 'keydown')
  await match.advance(10)
  match.seat(2).window.key('ArrowLeft', 'keyup')
  await match.advance(3)
  const moved = (heroOf(match, 2, 1)?.position[0] ?? 0) - start
  match.ledger.expect(
    'input',
    match.scenario,
    moved < -0.5,
    () => `na fase de ação a seta na janela 2 moveu o herói 2 em ${moved}`,
  )
}

interface ScenarioDefinition {
  readonly name: string
  readonly modes: readonly MultiplayerMode[]
  readonly variant: (mode: MultiplayerMode) => RulesVariant
  readonly network?: NetworkProfile
  readonly run: ScenarioRun
}

export const SCENARIOS: readonly ScenarioDefinition[] = [
  { name: 'partida', modes: MODES, variant: (mode) => mode, network: FLAKY, run: partida },
  { name: 'botoes', modes: MODES, variant: (mode) => mode, network: FLAKY, run: botoes },
  { name: 'coleta', modes: MODES, variant: (mode) => mode, run: coleta },
  { name: 'vez', modes: ['turn-based'], variant: (mode) => mode, run: vez },
  { name: 'valores', modes: MODES, variant: (mode) => mode, run: valores },
  { name: 'nascer-e-sumir', modes: MODES, variant: (mode) => mode, run: nascerESumir },
  { name: 'reconexao', modes: MODES, variant: (mode) => mode, run: reconexao },
  {
    name: 'pausa-reinicio-recomeco',
    modes: MODES,
    variant: (mode) => mode,
    run: pausaReinicioRecomeco,
  },
  { name: 'hibrido', modes: MODES, variant: () => 'hybrid', run: hibrido },
]

async function runScenario(
  request: VerificationRequest,
  definition: ScenarioDefinition,
  ledger: CheckLedger,
  label = definition.name,
): Promise<ScenarioHashes> {
  await request.beforeScenario?.()
  let match: Match | undefined
  try {
    match = await Match.open(
      request,
      definition.variant(request.mode),
      label,
      ledger,
      definition.network,
    )
    await definition.run(match)
    for (const seat of match.seats.values()) match.inspect(seat, true)
    return await match.hashes()
  } catch (error) {
    ledger.fail(
      'adapter-errors',
      label,
      `o cenário parou: ${error instanceof Error ? error.message : String(error)}`,
    )
    return match
      ? await match.hashes()
      : { kernel: await sha256('null'), presentation: await sha256('[]') }
  } finally {
    await match?.close()
  }
}

function evidence(
  request: VerificationRequest,
  ledger: CheckLedger,
  stateHashes: Record<string, ScenarioHashes>,
): AdapterEvidence {
  const checks = ledger.list()
  return {
    engineId: request.engineId,
    mode: request.mode,
    target: request.target,
    passed: checks.length > 0 && checks.every((check) => check.passed),
    stateHashes,
    checks,
    artifactHashes: request.environment.artifactHashes,
    environment: request.environment.name,
    scope: 'local',
    adapter: request.adapter?.name ?? 'ausente',
    pending: request.target === 'pro' ? PRO_PENDING_VERIFICATIONS : PENDING_VERIFICATIONS,
  }
}

/** Roda os cenários do modo com o adaptador dado e devolve a evidência. */
export async function runAdapterVerification(
  request: VerificationRequest,
): Promise<AdapterEvidence> {
  const ledger = new CheckLedger()
  const stateHashes: Record<string, ScenarioHashes> = {}
  const prepared = request.environment.target ?? 'browser'
  if ((request.target !== 'browser' && request.target !== 'pro') || prepared !== request.target) {
    ledger.fail(
      'target-supported',
      'registro',
      request.target === 'browser' || request.target === 'pro'
        ? `O ambiente foi preparado para ${prepared}, não para ${request.target}; nada foi verificado.`
        : request.target === 'web-export'
          ? 'O alvo web-export roda em verifyWebExport (MP-50), sem cenários; nada foi verificado.'
          : `O alvo ${request.target} ainda não tem harness (MP-49); nada foi verificado.`,
    )
    return evidence(request, ledger, stateHashes)
  }
  ledger.pass('target-supported', 'registro')
  if (request.target === 'pro') {
    const checks = request.environment.targetChecks ?? []
    for (const name of PRO_TARGET_CHECKS) {
      const check = checks.find((item) => item.name === name)
      ledger.expect(
        name,
        'pro',
        check?.passed === true,
        () => check?.detail ?? 'O ambiente Pro não fez esta checagem.',
      )
    }
    if (checks.some((check) => !check.passed)) return evidence(request, ledger, stateHashes)
  }
  if (!request.adapter || request.engineId !== (request.environment.engineId ?? 'game-2d')) {
    ledger.fail(
      'adapter-registered',
      'registro',
      `Não há adaptador de ${request.engineId} registrado no harness (MP-35 a MP-43).`,
    )
    return evidence(request, ledger, stateHashes)
  }
  ledger.pass('adapter-registered', 'registro')
  const selected = SCENARIOS.filter(
    (scenario) =>
      scenario.modes.includes(request.mode) &&
      (!request.scenarios || request.scenarios.includes(scenario.name)),
  )
  if (
    !selected.length ||
    request.scenarios?.some((name) => !selected.some((scenario) => scenario.name === name))
  ) {
    ledger.fail(
      'checks-complete',
      'registro',
      'A seleção precisa conter cenários existentes para o modo solicitado.',
    )
    return evidence(request, ledger, stateHashes)
  }
  for (const scenario of selected)
    stateHashes[scenario.name] = await runScenario(request, scenario, ledger)
  if (!request.scenarios && request.environment.engineChecks)
    for (const check of await request.environment.engineChecks(request.mode))
      ledger.expect(check.name, 'campanha', check.passed, () => check.detail ?? 'reprovou')
  if (!request.scenarios) {
    // Evidência completa: toda checagem do contrato precisa ter sido exercida por algum cenário.
    const seen = new Set(ledger.list().map((check) => check.name))
    const missing = CHECK_NAMES.filter(
      (name) =>
        name !== 'checks-complete' &&
        name !== 'deterministic-replay' &&
        !(name === 'immutable-world-reset' && request.engineId !== 'world-3d') &&
        !(name === 'controller-parity' && request.engineId !== 'game-2d-advanced') &&
        !(request.target !== 'pro' && PRO_TARGET_CHECKS.some((check) => check === name)) &&
        !name.startsWith('export-') &&
        !seen.has(name),
    )
    ledger.expect(
      'checks-complete',
      'registro',
      missing.length === 0,
      () => `checagens que nenhum cenário exerceu: ${missing.join(', ')}`,
    )
  }
  // Reprodução: a mesma partida com as mesmas sementes dá os mesmos hashes.
  const first = selected.find((scenario) => scenario.name === 'partida')
  if (first) {
    const replay = new CheckLedger()
    const again = await runScenario(request, first, replay, 'partida')
    const failures = replay.list().filter((check) => !check.passed)
    for (const check of failures)
      ledger.fail(check.name, `replay:${check.scenario}`, check.detail ?? 'A reprodução reprovou.')
    const original = stateHashes.partida!
    ledger.expect(
      'deterministic-replay',
      'partida',
      failures.length === 0 &&
        again.kernel === original.kernel &&
        again.presentation === original.presentation,
      () =>
        failures.length
          ? `segunda rodada reprovou: ${failures.map((check) => check.name).join(', ')}`
          : `segunda rodada com hashes diferentes: kernel ${original.kernel.slice(0, 12)}→` +
            `${again.kernel.slice(0, 12)}, tela ${original.presentation.slice(0, 12)}→` +
            `${again.presentation.slice(0, 12)}`,
    )
  }
  return evidence(request, ledger, stateHashes)
}

export interface CycleSample {
  readonly cycle: number
  readonly kind: 'recomeço' | 'encerramento'
  readonly kernelInstances: number
  readonly entities: number
  /** Réplicas vivas por janela (deve ser igual a `entities`). */
  readonly replicas: readonly number[]
  /** Listeners a mais que a ponte deixou em cada janela (constante enquanto ligada). */
  readonly listenerDelta: readonly number[]
  readonly memory: number | null
}

/** The exported checks must reject a bad sample even outside the test assertion layer. */
export function inspectCycleSample(
  sample: CycleSample,
  baseline: { entities: number; listenerDelta: readonly number[] },
  ledger: CheckLedger,
) {
  const sameReplicas =
    sample.entities > 0 &&
    sample.entities === baseline.entities &&
    sample.replicas.length === SLOTS.length &&
    sample.replicas.every((count) => count === sample.entities)
  const sameListeners =
    sample.listenerDelta.length === SLOTS.length &&
    sample.listenerDelta.every((count, index) => count === baseline.listenerDelta[index])
  ledger.expect(
    'reset',
    'ciclos',
    sameReplicas && sameListeners && sample.kernelInstances === 5,
    () =>
      `ciclo ${sample.cycle}: ${sample.entities} entidades (esperado ${baseline.entities}); ` +
      `réplicas=${JSON.stringify(sample.replicas)}, listeners=${JSON.stringify(sample.listenerDelta)}, ` +
      `kernels=${sample.kernelInstances}`,
  )
}

/** Leitura de um ciclo, feita sobre a partida recebida (nunca sobre a variável do laço). */
function sampleCycle(
  match: Match,
  cycle: number,
  dispose: boolean,
  memory: (() => number | null) | undefined,
): CycleSample {
  const replicas: number[] = []
  const listenerDelta: number[] = []
  for (const slot of SLOTS) {
    const seat = match.seat(slot)
    replicas.push(seat.observed.liveReplicas().length)
    listenerDelta.push(seat.window.listenerCount() - seat.baseline)
  }
  return {
    cycle,
    kind: dispose ? 'encerramento' : 'recomeço',
    kernelInstances: match.room.stats().liveKernelInstances,
    entities: match.publicState(1)?.entities.length ?? -1,
    replicas,
    listenerDelta,
    memory: memory?.() ?? null,
  }
}

/**
 * Cem ciclos (ou o pedido) de recomeço da sala, com um encerramento completo a cada
 * `disposeEvery`: réplicas, listeners, instâncias do kernel e memória precisam ficar estáveis.
 */
export async function runResetCycles(
  request: VerificationRequest,
  options: { cycles: number; disposeEvery: number; memory?: () => number | null },
): Promise<{ samples: CycleSample[]; checks: AdapterCheck[] }> {
  const ledger = new CheckLedger()
  const samples: CycleSample[] = []
  let match = await Match.open(request, request.mode, 'ciclos', ledger)
  await match.advance(2)
  const baseline = sampleCycle(match, 0, false, undefined)
  inspectCycleSample(baseline, baseline, ledger)
  try {
    for (let cycle = 1; cycle <= options.cycles; cycle++) {
      const dispose = cycle % options.disposeEvery === 0
      if (dispose) {
        await match.close()
        match = await Match.open(request, request.mode, 'ciclos', ledger)
      } else await match.resetRoom()
      await match.advance(2)
      const sample = sampleCycle(match, cycle, dispose, options.memory)
      inspectCycleSample(sample, baseline, ledger)
      samples.push(sample)
    }
  } finally {
    await match.close()
  }
  return { samples, checks: ledger.list() }
}

/** Uma partida que o anfitrião dirige no próprio ritmo (a página do e2e, a 30 Hz). */
export interface LiveMatch {
  advance(): Promise<void>
  tick(): number
  /** Posição confirmada do herói de `owner`, vista pela janela de `viewer`. */
  heroPosition(owner: PlayerSlot, viewer?: PlayerSlot): readonly [number, number] | null
  /** Chaves privadas que cada janela recebeu, por entidade. */
  privateShown(slot: PlayerSlot): { entityId: number; ownerSlot: number | null; keys: string[] }[]
  replicas(slot: PlayerSlot): number
  close(): Promise<AdapterCheck[]>
}

export async function openLiveMatch(
  request: VerificationRequest,
  variant: RulesVariant = request.mode,
): Promise<LiveMatch> {
  const ledger = new CheckLedger()
  const match = await Match.open(request, variant, 'ao-vivo', ledger)
  let advances: Promise<void> = Promise.resolve()
  let closing: Promise<AdapterCheck[]> | null = null
  return {
    advance() {
      if (closing)
        return Promise.reject(new LocalRoomError('DISPOSED', 'A partida local foi encerrada.'))
      const pending = advances.then(() => match.advance())
      advances = pending.catch(() => undefined)
      return pending
    },
    tick: () => match.room.stats().tick,
    heroPosition(owner, viewer = owner) {
      const hero = heroOf(match, owner, viewer)
      return hero ? [hero.position[0], hero.position[1]] : null
    },
    privateShown(slot) {
      return [...match.seat(slot).record.views.values()].map((view) => ({
        entityId: view.entityId,
        ownerSlot: view.ownerSlot,
        keys: Object.keys(view.presentation).filter((key) => key.startsWith('private.')),
      }))
    },
    replicas: (slot) => match.seat(slot).observed.liveReplicas().length,
    close() {
      closing ??= advances.then(async () => {
        await match.close()
        return ledger.list()
      })
      return closing
    },
  }
}
