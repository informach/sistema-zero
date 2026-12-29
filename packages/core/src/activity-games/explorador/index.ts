import { sonoraConfig, sonoraLogica, sonoraPlay, sonoraSolution } from '../sonora'
import { A1_CONFIGS, A1_LOGICA, A1_MECHANICS, A1_PLAYS, A1_SOLUTIONS } from './a1'
import { A2_CONFIGS, A2_LOGICA, A2_MECHANICS, A2_PLAYS, A2_SOLUTIONS } from './a2'
import { A3_CONFIGS, A3_LOGICA, A3_MECHANICS, A3_PLAYS, A3_SOLUTIONS } from './a3'
import { aqPcConfig, aqPcLogica, aqPcPlay, aqPcSolution } from './aula-aq-computacao'
import { pcConfig, pcLogica, pcPlay, pcSolution } from './aula-computacao'
import { conAnoConfig, conAnoLogica, conAnoPlay, conAnoSolution } from './aula-con-ano'
import { ctPcConfig, ctPcLogica, ctPcPlay, ctPcSolution } from './aula-ct-computacao'
import { ctConfig, ctLogica, ctPlay, ctSolution } from './aula-ct-financas'
import { anoConfig, anoLogica, anoPlay, anoSolution } from './aula-exp-ano'
import { pxConfig, pxLogica, pxPlay, pxSolution } from './aula-exp-computacao'
import { expFinConfig, expFinLogica, expFinPlay, expFinSolution } from './aula-exp-financas'
import { finConfig, finLogica, finPlay, finSolution } from './aula-financas'
import { ivPcConfig, ivPcLogica, ivPcPlay, ivPcSolution } from './aula-iv-computacao'
import { rlPcConfig, rlPcLogica, rlPcPlay, rlPcSolution } from './aula-rl-computacao'
import { vsPcConfig, vsPcLogica, vsPcPlay, vsPcSolution } from './aula-vs-computacao'
import type { ExploradorLogica } from './base'
import { I1_CONFIGS, I1_LOGICA, I1_MECHANICS, I1_PLAYS, I1_SOLUTIONS } from './i1'
import { I2_CONFIGS, I2_LOGICA, I2_MECHANICS, I2_PLAYS, I2_SOLUTIONS } from './i2'
import { I3_CONFIGS, I3_LOGICA, I3_MECHANICS, I3_PLAYS, I3_SOLUTIONS } from './i3'
import { I4_CONFIGS, I4_LOGICA, I4_MECHANICS, I4_PLAYS, I4_SOLUTIONS } from './i4'
import { I5_CONFIGS, I5_LOGICA, I5_MECHANICS, I5_PLAYS, I5_SOLUTIONS } from './i5'
import { K1_CONFIGS, K1_LOGICA, K1_MECHANICS, K1_PLAYS, K1_SOLUTIONS } from './k1'
import { K2_CONFIGS, K2_LOGICA, K2_MECHANICS, K2_PLAYS, K2_SOLUTIONS } from './k2'
import { K3_CONFIGS, K3_LOGICA, K3_MECHANICS, K3_PLAYS, K3_SOLUTIONS } from './k3'
import { K4_CONFIGS, K4_LOGICA, K4_MECHANICS, K4_PLAYS, K4_SOLUTIONS } from './k4'
import { K5_CONFIGS, K5_LOGICA, K5_MECHANICS, K5_PLAYS, K5_SOLUTIONS } from './k5'
import { M1_CONFIGS, M1_LOGICA, M1_MECHANICS, M1_PLAYS, M1_SOLUTIONS } from './m1'
import { M2_CONFIGS, M2_LOGICA, M2_MECHANICS, M2_PLAYS, M2_SOLUTIONS } from './m2'
import { M3_CONFIGS, M3_LOGICA, M3_MECHANICS, M3_PLAYS, M3_SOLUTIONS } from './m3'
import { M4_CONFIGS, M4_LOGICA, M4_MECHANICS, M4_PLAYS, M4_SOLUTIONS } from './m4'
import { M5_CONFIGS, M5_LOGICA, M5_MECHANICS, M5_PLAYS, M5_SOLUTIONS } from './m5'
import { N1_CONFIGS, N1_LOGICA, N1_MECHANICS, N1_PLAYS, N1_SOLUTIONS } from './n1'
import { N2_CONFIGS, N2_LOGICA, N2_MECHANICS, N2_PLAYS, N2_SOLUTIONS } from './n2'
import { N3_CONFIGS, N3_LOGICA, N3_MECHANICS, N3_PLAYS, N3_SOLUTIONS } from './n3'
import { perguntaConfig, perguntaLogica, perguntaPlay, perguntaSolution } from './pergunta'
import { Q1_CONFIGS, Q1_LOGICA, Q1_MECHANICS, Q1_PLAYS, Q1_SOLUTIONS } from './q1'
import { Q2_CONFIGS, Q2_LOGICA, Q2_MECHANICS, Q2_PLAYS, Q2_SOLUTIONS } from './q2'
import { simConfig, simLogica, simPlay, simSolution } from './simulador'
import { V1_CONFIGS, V1_LOGICA, V1_MECHANICS, V1_PLAYS, V1_SOLUTIONS } from './v1'
import { V2_CONFIGS, V2_LOGICA, V2_MECHANICS, V2_PLAYS, V2_SOLUTIONS } from './v2'
import { V3_CONFIGS, V3_LOGICA, V3_MECHANICS, V3_PLAYS, V3_SOLUTIONS } from './v3'
import { V4_CONFIGS, V4_LOGICA, V4_MECHANICS, V4_PLAYS, V4_SOLUTIONS } from './v4'
import { V5_CONFIGS, V5_LOGICA, V5_MECHANICS, V5_PLAYS, V5_SOLUTIONS } from './v5'
import { W1_CONFIGS, W1_LOGICA, W1_MECHANICS, W1_PLAYS, W1_SOLUTIONS } from './w1'
import { W2_CONFIGS, W2_LOGICA, W2_MECHANICS, W2_PLAYS, W2_SOLUTIONS } from './w2'
import { W3_CONFIGS, W3_LOGICA, W3_MECHANICS, W3_PLAYS, W3_SOLUTIONS } from './w3'
import { W4_CONFIGS, W4_LOGICA, W4_MECHANICS, W4_PLAYS, W4_SOLUTIONS } from './w4'
import { X1_CONFIGS, X1_LOGICA, X1_MECHANICS, X1_PLAYS, X1_SOLUTIONS } from './x1'
import { X2_CONFIGS, X2_LOGICA, X2_MECHANICS, X2_PLAYS, X2_SOLUTIONS } from './x2'
import { X3_CONFIGS, X3_LOGICA, X3_MECHANICS, X3_PLAYS, X3_SOLUTIONS } from './x3'
import { X4_CONFIGS, X4_LOGICA, X4_MECHANICS, X4_PLAYS, X4_SOLUTIONS } from './x4'
import { Y1_CONFIGS, Y1_LOGICA, Y1_MECHANICS, Y1_PLAYS, Y1_SOLUTIONS } from './y1'
import { Y2_CONFIGS, Y2_LOGICA, Y2_MECHANICS, Y2_PLAYS, Y2_SOLUTIONS } from './y2'
import { Y3_CONFIGS, Y3_LOGICA, Y3_MECHANICS, Y3_PLAYS, Y3_SOLUTIONS } from './y3'

/**
 * As mecânicas do Explorador (Básico `m1…m5`, Intermediário `i1…i5`, Avançado `v1…v5`) as experiências das aulas da Faísca (`a1…a3`) as das aulas do Explorador (`x1…x4`) as das aulas do Construtor (`k1…k5`) as novas das aulas do Inventor (`n1…n3`) as novas das aulas do Arquiteto (`q1`, `q2`) as novas das aulas do Visionário (`w1…w4`) e as novas das aulas do Realizador (`y1…y3`), juntas. `../schemas` espalha estas listas nas uniões do motor;
 * `../evaluate`, `../decides` e as funções de estado chamam a lógica por nome.
 */
export const EXPLORADOR_MECHANICS = [
  ...M1_MECHANICS,
  ...M2_MECHANICS,
  ...M3_MECHANICS,
  ...M4_MECHANICS,
  ...M5_MECHANICS,
  ...I1_MECHANICS,
  ...I2_MECHANICS,
  ...I3_MECHANICS,
  ...I4_MECHANICS,
  ...I5_MECHANICS,
  ...V1_MECHANICS,
  ...V2_MECHANICS,
  ...V3_MECHANICS,
  ...V4_MECHANICS,
  ...V5_MECHANICS,
  ...A1_MECHANICS,
  ...A2_MECHANICS,
  ...A3_MECHANICS,
  'aula_computacao',
  'aula_exp_computacao',
  'aula_rl_computacao',
  'aula_vs_computacao',
  'aula_aq_computacao',
  'aula_iv_computacao',
  'simulador',
  'sonora',
  'aula_ct_computacao',
  'aula_financas',
  'aula_exp_financas',
  'aula_exp_ano',
  'aula_con_ano',
  'pergunta',
  'aula_ct_financas',
  ...X1_MECHANICS,
  ...X2_MECHANICS,
  ...X3_MECHANICS,
  ...X4_MECHANICS,
  ...K1_MECHANICS,
  ...K2_MECHANICS,
  ...K3_MECHANICS,
  ...K4_MECHANICS,
  ...K5_MECHANICS,
  ...N1_MECHANICS,
  ...N2_MECHANICS,
  ...N3_MECHANICS,
  ...Q1_MECHANICS,
  ...Q2_MECHANICS,
  ...W1_MECHANICS,
  ...W2_MECHANICS,
  ...W3_MECHANICS,
  ...W4_MECHANICS,
  ...Y1_MECHANICS,
  ...Y2_MECHANICS,
  ...Y3_MECHANICS,
] as const
export type ExploradorMechanic = (typeof EXPLORADOR_MECHANICS)[number]

export const EXPLORADOR_CONFIGS = [
  ...M1_CONFIGS,
  ...M2_CONFIGS,
  ...M3_CONFIGS,
  ...M4_CONFIGS,
  ...M5_CONFIGS,
  ...I1_CONFIGS,
  ...I2_CONFIGS,
  ...I3_CONFIGS,
  ...I4_CONFIGS,
  ...I5_CONFIGS,
  ...V1_CONFIGS,
  ...V2_CONFIGS,
  ...V3_CONFIGS,
  ...V4_CONFIGS,
  ...V5_CONFIGS,
  ...A1_CONFIGS,
  ...A2_CONFIGS,
  ...A3_CONFIGS,
  pcConfig,
  pxConfig,
  rlPcConfig,
  vsPcConfig,
  aqPcConfig,
  ivPcConfig,
  simConfig,
  sonoraConfig,
  ctPcConfig,
  finConfig,
  expFinConfig,
  anoConfig,
  conAnoConfig,
  perguntaConfig,
  ctConfig,
  ...X1_CONFIGS,
  ...X2_CONFIGS,
  ...X3_CONFIGS,
  ...X4_CONFIGS,
  ...K1_CONFIGS,
  ...K2_CONFIGS,
  ...K3_CONFIGS,
  ...K4_CONFIGS,
  ...K5_CONFIGS,
  ...N1_CONFIGS,
  ...N2_CONFIGS,
  ...N3_CONFIGS,
  ...Q1_CONFIGS,
  ...Q2_CONFIGS,
  ...W1_CONFIGS,
  ...W2_CONFIGS,
  ...W3_CONFIGS,
  ...W4_CONFIGS,
  ...Y1_CONFIGS,
  ...Y2_CONFIGS,
  ...Y3_CONFIGS,
] as const
export const EXPLORADOR_PLAYS = [
  ...M1_PLAYS,
  ...M2_PLAYS,
  ...M3_PLAYS,
  ...M4_PLAYS,
  ...M5_PLAYS,
  ...I1_PLAYS,
  ...I2_PLAYS,
  ...I3_PLAYS,
  ...I4_PLAYS,
  ...I5_PLAYS,
  ...V1_PLAYS,
  ...V2_PLAYS,
  ...V3_PLAYS,
  ...V4_PLAYS,
  ...V5_PLAYS,
  ...A1_PLAYS,
  ...A2_PLAYS,
  ...A3_PLAYS,
  pcPlay,
  pxPlay,
  rlPcPlay,
  vsPcPlay,
  aqPcPlay,
  ivPcPlay,
  simPlay,
  sonoraPlay,
  ctPcPlay,
  finPlay,
  expFinPlay,
  anoPlay,
  conAnoPlay,
  perguntaPlay,
  ctPlay,
  ...X1_PLAYS,
  ...X2_PLAYS,
  ...X3_PLAYS,
  ...X4_PLAYS,
  ...K1_PLAYS,
  ...K2_PLAYS,
  ...K3_PLAYS,
  ...K4_PLAYS,
  ...K5_PLAYS,
  ...N1_PLAYS,
  ...N2_PLAYS,
  ...N3_PLAYS,
  ...Q1_PLAYS,
  ...Q2_PLAYS,
  ...W1_PLAYS,
  ...W2_PLAYS,
  ...W3_PLAYS,
  ...W4_PLAYS,
  ...Y1_PLAYS,
  ...Y2_PLAYS,
  ...Y3_PLAYS,
] as const
export const EXPLORADOR_SOLUTIONS = [
  ...M1_SOLUTIONS,
  ...M2_SOLUTIONS,
  ...M3_SOLUTIONS,
  ...M4_SOLUTIONS,
  ...M5_SOLUTIONS,
  ...I1_SOLUTIONS,
  ...I2_SOLUTIONS,
  ...I3_SOLUTIONS,
  ...I4_SOLUTIONS,
  ...I5_SOLUTIONS,
  ...V1_SOLUTIONS,
  ...V2_SOLUTIONS,
  ...V3_SOLUTIONS,
  ...V4_SOLUTIONS,
  ...V5_SOLUTIONS,
  ...A1_SOLUTIONS,
  ...A2_SOLUTIONS,
  ...A3_SOLUTIONS,
  pcSolution,
  pxSolution,
  rlPcSolution,
  vsPcSolution,
  aqPcSolution,
  ivPcSolution,
  simSolution,
  sonoraSolution,
  ctPcSolution,
  finSolution,
  expFinSolution,
  anoSolution,
  conAnoSolution,
  perguntaSolution,
  ctSolution,
  ...X1_SOLUTIONS,
  ...X2_SOLUTIONS,
  ...X3_SOLUTIONS,
  ...X4_SOLUTIONS,
  ...K1_SOLUTIONS,
  ...K2_SOLUTIONS,
  ...K3_SOLUTIONS,
  ...K4_SOLUTIONS,
  ...K5_SOLUTIONS,
  ...N1_SOLUTIONS,
  ...N2_SOLUTIONS,
  ...N3_SOLUTIONS,
  ...Q1_SOLUTIONS,
  ...Q2_SOLUTIONS,
  ...W1_SOLUTIONS,
  ...W2_SOLUTIONS,
  ...W3_SOLUTIONS,
  ...W4_SOLUTIONS,
  ...Y1_SOLUTIONS,
  ...Y2_SOLUTIONS,
  ...Y3_SOLUTIONS,
] as const

/** A lógica de cada mecânica, pelo nome (tipada larga: quem chama já separou a mecânica). */
export const EXPLORADOR_LOGICA: Readonly<
  Record<ExploradorMechanic, ExploradorLogica<unknown, unknown, unknown>>
> = {
  ...M1_LOGICA,
  ...M2_LOGICA,
  ...M3_LOGICA,
  ...M4_LOGICA,
  ...M5_LOGICA,
  ...I1_LOGICA,
  ...I2_LOGICA,
  ...I3_LOGICA,
  ...I4_LOGICA,
  ...I5_LOGICA,
  ...V1_LOGICA,
  ...V2_LOGICA,
  ...V3_LOGICA,
  ...V4_LOGICA,
  ...V5_LOGICA,
  ...A1_LOGICA,
  ...A2_LOGICA,
  ...A3_LOGICA,
  aula_computacao: pcLogica,
  aula_exp_computacao: pxLogica,
  aula_rl_computacao: rlPcLogica,
  aula_vs_computacao: vsPcLogica,
  aula_aq_computacao: aqPcLogica,
  aula_iv_computacao: ivPcLogica,
  simulador: simLogica,
  sonora: sonoraLogica,
  aula_ct_computacao: ctPcLogica,
  aula_financas: finLogica,
  aula_exp_financas: expFinLogica,
  aula_exp_ano: anoLogica,
  aula_con_ano: conAnoLogica,
  pergunta: perguntaLogica,
  aula_ct_financas: ctLogica,
  ...X1_LOGICA,
  ...X2_LOGICA,
  ...X3_LOGICA,
  ...X4_LOGICA,
  ...K1_LOGICA,
  ...K2_LOGICA,
  ...K3_LOGICA,
  ...K4_LOGICA,
  ...K5_LOGICA,
  ...N1_LOGICA,
  ...N2_LOGICA,
  ...N3_LOGICA,
  ...Q1_LOGICA,
  ...Q2_LOGICA,
  ...W1_LOGICA,
  ...W2_LOGICA,
  ...W3_LOGICA,
  ...W4_LOGICA,
  ...Y1_LOGICA,
  ...Y2_LOGICA,
  ...Y3_LOGICA,
}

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

/** As mecânicas das experiências das aulas da Faísca (`a1…a3`): mostram bolinhas, não algarismos. */
export function isAulaFaiscaMechanic(mechanic: string): boolean {
  return mechanic.startsWith('aula_') && !isAulaExploradorMechanic(mechanic)
}

/**
 * As mecânicas das experiências das aulas do Explorador (`x1…x4`), do Construtor (`k1…k5`), do
 * Inventor (`n1…n3`), do Arquiteto (`q1`, `q2`), do Visionário (`w1…w4`) e do Realizador (`y1…y3`):
 * algarismos, como na biblioteca.
 */
export function isAulaExploradorMechanic(mechanic: string): boolean {
  return (
    mechanic.startsWith('aula_exp_') ||
    mechanic.startsWith('aula_con_') ||
    mechanic.startsWith('aula_inv_') ||
    mechanic.startsWith('aula_arq_') ||
    mechanic.startsWith('aula_vis_') ||
    mechanic.startsWith('aula_rea_')
  )
}

/** As mecânicas das experiências das aulas do Construtor (`k1…k5`). */
export function isAulaConstrutorMechanic(mechanic: string): boolean {
  return mechanic.startsWith('aula_con_')
}
