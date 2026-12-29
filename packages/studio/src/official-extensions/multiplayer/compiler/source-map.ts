import type {
  MultiplayerSourceLocation,
  MultiplayerSourceMapping,
} from '@sistemazero/core/multiplayer'
export class CompilerProblem extends Error {
  constructor(
    message: string,
    readonly location?: MultiplayerSourceLocation,
  ) {
    super(message)
  }
}
export interface StaticCall {
  method: string
  rules: boolean
  value: unknown
  location: MultiplayerSourceLocation
}
/**
 * Uma chamada da aventura do Jogo 2D Avançado (`SZGameKit.defineCampaign`, …) vista no código
 * (MP-35). `value` só existe quando a chamada está no nível principal do arquivo e os argumentos são
 * literais JSON; senão `value` é `undefined` e o compilador recusa com o lugar.
 */
export interface EngineCall {
  method: string
  value: unknown
  topLevel: boolean
  location: MultiplayerSourceLocation
}
export interface LoweredSource {
  calls: StaticCall[]
  sourceMap: MultiplayerSourceMapping[]
  engineCalls?: EngineCall[]
}
export const compilerLimits = Object.freeze({
  files: 128,
  sourceBytes: 4_194_304,
  nodes: 20_000,
  depth: 64,
})
export const reservedKeys = new Set(['__proto__', 'prototype', 'constructor'])
export function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}
