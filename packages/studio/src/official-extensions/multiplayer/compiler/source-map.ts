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
export interface LoweredSource {
  calls: StaticCall[]
  sourceMap: MultiplayerSourceMapping[]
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
