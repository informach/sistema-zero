import type { AttemptObjectPermit } from '@sistemazero/core/activity-attempts'

/**
 * As licenças dos arquivos das tentativas (P1-11, F2), usadas DENTRO da transação da operação da
 * criança, depois das travas dela. Nunca fazem rede.
 */
export interface AttemptObjectLicenses<Tx = never> {
  issue(
    tx: Tx,
    input: Readonly<{
      owner: Readonly<{ kind: 'attempt' | 'shared'; id: string }>
      writerProfileId: string
      stepId: string
      sha256: string
    }>,
    beforeSql: () => Promise<void>,
  ): Promise<AttemptObjectPermit>
  requireIssued(
    tx: Tx,
    permit: AttemptObjectPermit,
    beforeSql: () => Promise<void>,
  ): Promise<string>
}
