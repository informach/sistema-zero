import type { PlayerSlot, SharedValue } from '@sistemazero/core/multiplayer'

/**
 * O contrato do SDK `mp` que o código da criança enxerga. A sessão (`session.ts`) e as
 * declarações de regra (`rules.ts`) o cumprem com `satisfies`: o compilador recusa um método a
 * mais, a menos ou com outra assinatura. Do mesmo arquivo saem os tipos do projeto Pro
 * (`packages/studio/scripts/gen-pro-runtime-declarations.ts`, MP-44); não manter uma cópia à mão.
 *
 * Os nomes com sublinhado (`define_shared`) são os mesmos métodos (`withAuthoringAliases`): o
 * contrato lista só os nomes do JavaScript.
 */

/** Um nó de regra montado por `mp.rules.*`: dado conferido, nunca uma função. */
export type MultiplayerRuleNode = Readonly<Record<string, unknown>>
/** O que a criança escreve numa declaração ou num construtor de regra. */
export type MultiplayerRuleData = Readonly<Record<string, unknown>>

/**
 * As declarações e os construtores de regra. Na partida, as declarações só conferem os dados que
 * o servidor aprovou; não instalam regra nem mudam a autoridade.
 */
export interface MultiplayerRulesSdk {
  configure(config: MultiplayerRuleData): void
  action(action: MultiplayerRuleData): void
  defineActionRule(action: MultiplayerRuleData): void
  defineShared(field: MultiplayerRuleData): void
  defineObjective(objective: MultiplayerRuleData): void
  myPlayer(options?: MultiplayerRuleData): MultiplayerRuleNode
  playerCount(options?: MultiplayerRuleData): MultiplayerRuleNode
  currentPlayer(options?: MultiplayerRuleData): MultiplayerRuleNode
  isMyTurn(options?: MultiplayerRuleData): MultiplayerRuleNode
  isConnected(options: MultiplayerRuleData): MultiplayerRuleNode
  sharedValue(options: MultiplayerRuleData): MultiplayerRuleNode
  teamScore(options: MultiplayerRuleData): MultiplayerRuleNode
  forEachPlayer(options: MultiplayerRuleData): MultiplayerRuleNode
  bindPlayer(options: MultiplayerRuleData): MultiplayerRuleNode
  spawnShared(options: MultiplayerRuleData): MultiplayerRuleNode
  setShared(options: MultiplayerRuleData): MultiplayerRuleNode
  setTeam(options: MultiplayerRuleData): MultiplayerRuleNode
  setTeamScore(options: MultiplayerRuleData): MultiplayerRuleNode
  confirmPoint(options: MultiplayerRuleData): MultiplayerRuleNode
  usePlayerControls(options: MultiplayerRuleData): MultiplayerRuleNode
  startRound(options?: MultiplayerRuleData): MultiplayerRuleNode
  endRound(options?: MultiplayerRuleData): MultiplayerRuleNode
  passTurn(options: MultiplayerRuleData): MultiplayerRuleNode
  declareWinner(options: MultiplayerRuleData): MultiplayerRuleNode
}

export interface MultiplayerRoundResult {
  readonly round: number
  readonly winner: PlayerSlot | null
  readonly winnerSeatEpoch: number | null
}

/** O `mp` da partida: leituras do estado confirmado, pedidos de ação e a apresentação local. */
export interface MultiplayerSdk<Handle = unknown> {
  readonly rules: MultiplayerRulesSdk
  myPlayer(): PlayerSlot
  playerCount(): number
  isConnected(player: number): boolean
  currentPlayer(): PlayerSlot | null
  isMyTurn(): boolean
  sharedValue(field: string): SharedValue
  teamScore(team: string): number
  roundResult(): Readonly<MultiplayerRoundResult> | null
  whenStarted(handler: () => void): () => void
  whenPlayerJoined(handler: () => void): () => void
  whenPlayerLeft(handler: () => void): () => void
  whenSharedChanged(field: string, handler: () => void): () => void
  whenObjectiveCompleted(objective: string, handler: () => void): () => void
  forEachPlayer(handler: (player: PlayerSlot) => void): void
  requestAction(action: string, values?: readonly number[]): Promise<boolean>
  submitTurn(action: string, values?: readonly number[]): Promise<boolean>
  bindPlayer(handle: Handle, player: number): void | Promise<void>
  usePlayerControls(handle: Handle): void | Promise<void>
  followPlayer(handle: Handle): void | Promise<void>
}
