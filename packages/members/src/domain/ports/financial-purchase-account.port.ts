/** Current Auth account check, outside SQL. Missing or inactive is false; uncertain is an error. */
export interface FinancialPurchaseAccountPort {
  isActive(accountId: string, options?: { signal?: AbortSignal }): Promise<boolean>
}
