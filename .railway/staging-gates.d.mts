// Tipos de `staging-gates.mjs` para o `tsc` da IaC (`npm run --prefix .railway typecheck`).
export interface StagingGate {
  readonly env: string
  readonly repositoryVariable: string
  /** As variáveis que outros serviços só têm com este (serviço → nomes). */
  readonly variables?: Readonly<Record<string, readonly string[]>>
}

export type StagingGates = Readonly<Record<string, StagingGate>>

export type StagingGateState = 'sempre' | 'ativo' | 'inativo'

export type StagingGateEnv = Readonly<Record<string, string | undefined>> | undefined

export declare const STAGING_GATED_SERVICES: StagingGates

export declare function stagingGateState(
  name: string,
  env: StagingGateEnv,
  gates?: StagingGates,
): StagingGateState

export declare function declaredStagingServices(
  names: readonly string[],
  env: StagingGateEnv,
  gates?: StagingGates,
): string[]

export declare function stagingVariableGate(
  service: string,
  variable: string,
  gates?: StagingGates,
): string | undefined

export declare function gatedStagingVariables(
  service: string,
  env: StagingGateEnv,
  gates?: StagingGates,
): string[]
