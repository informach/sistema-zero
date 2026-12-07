import type { CreationAnchoringSelection } from '../creations/creation-subject-anchoring'

/** Virada, lote V3: o que a ancoragem lê do banco além da revisão reaproveitada. */
export interface CreationSubjectAnchoringStore {
  /** Uma fotografia (REPEATABLE READ, só leitura) dos donos V1 e do que cada um já tem. */
  select(): Promise<CreationAnchoringSelection>
  /**
   * O banco (nome e impressão: o identificador do cluster e o oid do banco), o modo da fonte, os
   * cortes começados e o `deadlock_timeout` (ms), numa leitura curta.
   */
  sourceState(): Promise<{
    database: string
    databaseFingerprint: string
    mode: string | null
    startedCuts: number
    deadlockTimeoutMs: number
  }>
  /**
   * Dentro da transação da revisão, depois das travas do sujeito: a trava compartilhada da fonte
   * (a mesma do gatilho 0219) e a regra do modo. Recusa com `CreationAnchoringSourceClosedError`.
   */
  assertSourceOn(tx: unknown, before: () => Promise<void>): Promise<void>
}
