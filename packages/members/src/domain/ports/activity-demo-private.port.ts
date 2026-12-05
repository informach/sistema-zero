import type { DemoPrivatePermit } from '@sistemazero/core/activity-demo-private'

/** Called only inside the native demo operation TX, after its account/quota and safety locks. */
export interface ActivityDemoPrivateObjects<Tx> {
  assertReady(tx: Tx, beforeSql: () => Promise<void>): Promise<void>
  issue(
    tx: Tx,
    input: Readonly<{
      accountId: string
      demoId: string
      stepId: string
      sha256: string
    }>,
    beforeSql: () => Promise<void>,
  ): Promise<DemoPrivatePermit>
  /** Validate the exact issued address and bind it to a successful commit in the SAME TX. */
  requireIssued(tx: Tx, permit: DemoPrivatePermit, beforeSql: () => Promise<void>): Promise<string>
}
