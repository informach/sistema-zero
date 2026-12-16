import type { ExploradorLogica } from './base'
import { M1_CONFIGS, M1_LOGICA, M1_MECHANICS, M1_PLAYS, M1_SOLUTIONS } from './m1'
import { M2_CONFIGS, M2_LOGICA, M2_MECHANICS, M2_PLAYS, M2_SOLUTIONS } from './m2'
import { M3_CONFIGS, M3_LOGICA, M3_MECHANICS, M3_PLAYS, M3_SOLUTIONS } from './m3'
import { M4_CONFIGS, M4_LOGICA, M4_MECHANICS, M4_PLAYS, M4_SOLUTIONS } from './m4'
import { M5_CONFIGS, M5_LOGICA, M5_MECHANICS, M5_PLAYS, M5_SOLUTIONS } from './m5'

/**
 * As mecânicas do Explorador, juntas. `../schemas` espalha estas listas nas uniões do motor;
 * `../evaluate`, `../decides` e as funções de estado chamam a lógica por nome.
 */
export const EXPLORADOR_MECHANICS = [
  ...M1_MECHANICS,
  ...M2_MECHANICS,
  ...M3_MECHANICS,
  ...M4_MECHANICS,
  ...M5_MECHANICS,
] as const
export type ExploradorMechanic = (typeof EXPLORADOR_MECHANICS)[number]

export const EXPLORADOR_CONFIGS = [
  ...M1_CONFIGS,
  ...M2_CONFIGS,
  ...M3_CONFIGS,
  ...M4_CONFIGS,
  ...M5_CONFIGS,
] as const
export const EXPLORADOR_PLAYS = [
  ...M1_PLAYS,
  ...M2_PLAYS,
  ...M3_PLAYS,
  ...M4_PLAYS,
  ...M5_PLAYS,
] as const
export const EXPLORADOR_SOLUTIONS = [
  ...M1_SOLUTIONS,
  ...M2_SOLUTIONS,
  ...M3_SOLUTIONS,
  ...M4_SOLUTIONS,
  ...M5_SOLUTIONS,
] as const

/** A lógica de cada mecânica, pelo nome (tipada larga: quem chama já separou a mecânica). */
export const EXPLORADOR_LOGICA: Readonly<
  Record<ExploradorMechanic, ExploradorLogica<unknown, unknown, unknown>>
> = { ...M1_LOGICA, ...M2_LOGICA, ...M3_LOGICA, ...M4_LOGICA, ...M5_LOGICA }

export function isExploradorMechanic(mechanic: string): mechanic is ExploradorMechanic {
  return NOMES.includes(mechanic)
}

/** O que cada mecânica treina, para o adulto (entra no guia geral das mecânicas). */
const LOGICAS: Readonly<Record<string, ExploradorLogica<unknown, unknown, unknown>>> =
  EXPLORADOR_LOGICA
const NOMES: readonly string[] = EXPLORADOR_MECHANICS
export const EXPLORADOR_MECHANIC_GUIDE = Object.fromEntries(
  NOMES.map((mechanic) => [mechanic, LOGICAS[mechanic]?.guide]),
) as Readonly<Record<ExploradorMechanic, Readonly<{ skill: string; home: string }>>>

/** O nome de cada mecânica para a equipe (Admin). */
export const EXPLORADOR_MECHANIC_LABELS = Object.fromEntries(
  NOMES.map((mechanic) => [mechanic, LOGICAS[mechanic]?.label]),
) as Readonly<Record<ExploradorMechanic, string>>

export { defineExplorador, type ExploradorLogica } from './base'
