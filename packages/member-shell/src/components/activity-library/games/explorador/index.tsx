'use client'

import {
  type FaiscaGameConfig,
  type FaiscaGamePlay,
  isExploradorGame,
} from '@sistemazero/core/activity-games'
import { lazy, type ReactNode, Suspense } from 'react'
import { EsperaDaFaixa } from '../../../estados/estados-da-faixa'
import type { FaiscaRound } from '../faisca-av-kit'
import type { DizerNoBalao, FaiscaGameMode } from '../faisca-game-kit'
import { A1_FIGURAS, A1_JOGOS } from './a1-jogos'
import { A2_FIGURAS, A2_JOGOS } from './a2-jogos'
import { A3_FIGURAS, A3_JOGOS } from './a3-jogos'
import { AulaAqComputacao } from './aula-aq-computacao'
import { AulaComputacao } from './aula-computacao'
import { AulaConAno } from './aula-con-ano'
import { AulaCtComputacao } from './aula-ct-computacao'
import { AulaCtFinancas } from './aula-ct-financas'
import { AulaExpAno } from './aula-exp-ano'
import { AulaExpComputacao } from './aula-exp-computacao'
import { AulaFinancas } from './aula-financas'
import { AulaIvComputacao } from './aula-iv-computacao'
import { AulaRlComputacao } from './aula-rl-computacao'
import { AulaVsComputacao } from './aula-vs-computacao'
import { I1_FIGURAS, I1_JOGOS } from './i1-jogos'
import { I2_FIGURAS, I2_JOGOS } from './i2-jogos'
import { I3_FIGURAS, I3_JOGOS } from './i3-jogos'
import { I4_FIGURAS, I4_JOGOS } from './i4-jogos'
import { I5_FIGURAS, I5_JOGOS } from './i5-jogos'
import { K1_FIGURAS, K1_JOGOS } from './k1-jogos'
import { K2_FIGURAS, K2_JOGOS } from './k2-jogos'
import { K3_FIGURAS, K3_JOGOS } from './k3-jogos'
import { K4_FIGURAS, K4_JOGOS } from './k4-jogos'
import { K5_FIGURAS, K5_JOGOS } from './k5-jogos'
import { M1_FIGURAS, M1_JOGOS } from './m1-jogos'
import { M2_FIGURAS, M2_JOGOS } from './m2-jogos'
import { M3_FIGURAS, M3_JOGOS } from './m3-jogos'
import { M4_FIGURAS, M4_JOGOS } from './m4-jogos'
import { M5_FIGURAS, M5_JOGOS } from './m5-jogos'
import { N1_FIGURAS, N1_JOGOS } from './n1-jogos'
import { N2_FIGURAS, N2_JOGOS } from './n2-jogos'
import { N3_FIGURAS, N3_JOGOS } from './n3-jogos'
import { Pergunta } from './pergunta'
import { Q1_FIGURAS, Q1_JOGOS } from './q1-jogos'
import { Q2_FIGURAS, Q2_JOGOS } from './q2-jogos'
import type { ExploradorFiguras, ExploradorGameProps, ExploradorJogos } from './tipos'
import { V1_FIGURAS, V1_JOGOS } from './v1-jogos'
import { V2_FIGURAS, V2_JOGOS } from './v2-jogos'
import { V3_FIGURAS, V3_JOGOS } from './v3-jogos'
import { V4_FIGURAS, V4_JOGOS } from './v4-jogos'
import { V5_FIGURAS, V5_JOGOS } from './v5-jogos'
import { W1_FIGURAS, W1_JOGOS } from './w1-jogos'
import { W2_FIGURAS, W2_JOGOS } from './w2-jogos'
import { W3_FIGURAS, W3_JOGOS } from './w3-jogos'
import { W4_FIGURAS, W4_JOGOS } from './w4-jogos'
import { X1_FIGURAS, X1_JOGOS } from './x1-jogos'
import { X2_FIGURAS, X2_JOGOS } from './x2-jogos'
import { X3_FIGURAS, X3_JOGOS } from './x3-jogos'
import { X4_FIGURAS, X4_JOGOS } from './x4-jogos'
import { Y1_FIGURAS, Y1_JOGOS } from './y1-jogos'
import { Y2_FIGURAS, Y2_JOGOS } from './y2-jogos'
import { Y3_FIGURAS, Y3_JOGOS } from './y3-jogos'

type Common = Readonly<{
  id: string
  disabled: boolean
  marks: ReadonlySet<string>
  mode: FaiscaGameMode
  onSay: DizerNoBalao
  onPlay: (play: FaiscaGamePlay) => void
  onDecide: (play: FaiscaGamePlay) => void
  round: FaiscaRound
}>

// As ilustrações da Vila pertencem à aula de Finanças. A demonstração
// automática de outros jogos também usa este registro.
const FinancasDaVila = lazy(async () => ({
  default: (await import('./aula-exp-financas')).AulaExpFinancas,
}))

function AulaExpFinancas(props: ExploradorGameProps<'aula_exp_financas'>) {
  return (
    <Suspense fallback={<EsperaDaFaixa ferramenta="jogo" />}>
      <FinancasDaVila {...props} />
    </Suspense>
  )
}

const Sonora = lazy(() => import('../../../sonora'))
const MesaVirtual = lazy(() => import('../../../simulador'))
const JOGOS: ExploradorJogos = {
  sonora: (props) => (
    <Suspense fallback={<EsperaDaFaixa ferramenta="jogo" />}>
      <Sonora key={props.config.id} {...props} />
    </Suspense>
  ),
  simulador: (props) => (
    <Suspense fallback={<EsperaDaFaixa ferramenta="jogo" />}>
      <MesaVirtual key={props.config.id} {...props} />
    </Suspense>
  ),
  ...M1_JOGOS,
  ...M2_JOGOS,
  ...M3_JOGOS,
  ...M4_JOGOS,
  ...M5_JOGOS,
  ...I1_JOGOS,
  ...I2_JOGOS,
  ...I3_JOGOS,
  ...I4_JOGOS,
  ...I5_JOGOS,
  ...V1_JOGOS,
  ...V2_JOGOS,
  ...V3_JOGOS,
  ...V4_JOGOS,
  ...V5_JOGOS,
  ...A1_JOGOS,
  aula_computacao: AulaComputacao,
  aula_exp_computacao: AulaExpComputacao,
  aula_rl_computacao: AulaRlComputacao,
  aula_vs_computacao: AulaVsComputacao,
  aula_aq_computacao: AulaAqComputacao,
  aula_iv_computacao: AulaIvComputacao,
  aula_ct_computacao: AulaCtComputacao,
  aula_financas: AulaFinancas,
  aula_exp_financas: AulaExpFinancas,
  aula_exp_ano: AulaExpAno,
  aula_con_ano: AulaConAno,
  pergunta: Pergunta,
  aula_ct_financas: AulaCtFinancas,
  ...A2_JOGOS,
  ...A3_JOGOS,
  ...X1_JOGOS,
  ...X2_JOGOS,
  ...X3_JOGOS,
  ...X4_JOGOS,
  ...K1_JOGOS,
  ...K2_JOGOS,
  ...K3_JOGOS,
  ...K4_JOGOS,
  ...K5_JOGOS,
  ...N1_JOGOS,
  ...N2_JOGOS,
  ...N3_JOGOS,
  ...Q1_JOGOS,
  ...Q2_JOGOS,
  ...W1_JOGOS,
  ...W2_JOGOS,
  ...W3_JOGOS,
  ...W4_JOGOS,
  ...Y1_JOGOS,
  ...Y2_JOGOS,
  ...Y3_JOGOS,
}
const FIGURAS: ExploradorFiguras = {
  ...M1_FIGURAS,
  ...M2_FIGURAS,
  ...M3_FIGURAS,
  ...M4_FIGURAS,
  ...M5_FIGURAS,
  ...I1_FIGURAS,
  ...I2_FIGURAS,
  ...I3_FIGURAS,
  ...I4_FIGURAS,
  ...I5_FIGURAS,
  ...V1_FIGURAS,
  ...V2_FIGURAS,
  ...V3_FIGURAS,
  ...V4_FIGURAS,
  ...V5_FIGURAS,
  ...A1_FIGURAS,
  ...A2_FIGURAS,
  ...A3_FIGURAS,
  ...X1_FIGURAS,
  ...X2_FIGURAS,
  ...X3_FIGURAS,
  ...X4_FIGURAS,
  ...K1_FIGURAS,
  ...K2_FIGURAS,
  ...K3_FIGURAS,
  ...K4_FIGURAS,
  ...K5_FIGURAS,
  ...N1_FIGURAS,
  ...N2_FIGURAS,
  ...N3_FIGURAS,
  ...Q1_FIGURAS,
  ...Q2_FIGURAS,
  ...W1_FIGURAS,
  ...W2_FIGURAS,
  ...W3_FIGURAS,
  ...W4_FIGURAS,
  ...Y1_FIGURAS,
  ...Y2_FIGURAS,
  ...Y3_FIGURAS,
}

type AnyView = (props: Common & { config: FaiscaGameConfig; play: FaiscaGamePlay }) => ReactNode

/**
 * Despacho do Explorador: cada acampamento registra os seus jogos (`mN-jogos.tsx` no Básico,
 * `iN-jogos.tsx` no Intermediário, `vN-jogos.tsx` no Avançado). Fora do
 * Explorador devolve `undefined` e a Faísca segue como sempre.
 */
export function exploradorGame(
  config: FaiscaGameConfig,
  play: FaiscaGamePlay,
  common: Common,
): ReactNode | undefined {
  if (!isExploradorGame(config) || config.mechanic !== play.mechanic) return undefined
  const View = JOGOS[config.mechanic] as AnyView | undefined
  if (!View) return null
  return <View {...common} config={config} play={play} />
}

/** A figura do cartão A–E de um jogo do Explorador (`undefined` fora do Explorador). */
export function exploradorCardFigure(config: FaiscaGameConfig): ReactNode | undefined {
  if (!isExploradorGame(config)) return undefined
  const figura = FIGURAS[config.mechanic] as ((config: FaiscaGameConfig) => ReactNode) | undefined
  return figura ? figura(config) : null
}
