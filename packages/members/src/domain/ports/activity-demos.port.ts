import type { ActivityDemoRecord, ActivityDemoRevisionRecord } from '../activity-demos/demo'

/**
 * Persistência das demonstrações do responsável ("Experimentar como adulto"). As escritas recebem
 * a transação da operação do responsável (`inGuardianOperation`: ledger, trava da revisão e prazo
 * da autorização) e o `beforeSql` dela, conferido antes de cada instrução.
 */
export interface ActivityDemoStore<Tx = unknown> {
  /** Idempotente: a demonstração da mesma conta, revisão e variante devolve a que já existe. */
  open(
    tx: Tx,
    demo: ActivityDemoRecord,
    beforeSql: () => Promise<void>,
  ): Promise<ActivityDemoRecord>
  find(id: string): Promise<ActivityDemoRecord | null>
  /** A revisão mais recente de cada etapa. */
  latest(demoId: string): Promise<readonly ActivityDemoRevisionRecord[]>
  /**
   * Nova revisão só sobre a esperada (duas abas na mesma revisão: a segunda recebe conflito). O
   * mesmo conteúdo da revisão mais recente não cria outra.
   */
  insertRevision(
    tx: Tx,
    input: Readonly<{
      id: string
      demoId: string
      stepId: string
      expectedRevision: number
      sha256: string
      bytes: number
      storageKey: string
      operationId: string
    }>,
    now: Date,
    beforeSql: () => Promise<void>,
  ): Promise<ActivityDemoRevisionRecord>
}
