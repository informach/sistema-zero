export type JournalEntry = { idx: number; tag: string; when: number }
export type AppliedMigration = { hash: string; createdAt: number }
export type JournalPreflight = {
  watermark: number | null
  appliedKnown: number
  pending: JournalEntry[]
  wouldSkip: JournalEntry[]
  unknownApplied: AppliedMigration[]
  ok: boolean
}

/** Strict migrator rule, independent of any reviewed historical lineage. */
export function classifyJournal(
  entries: readonly (JournalEntry & { hash: string })[],
  applied: readonly AppliedMigration[],
): JournalPreflight {
  const watermark = applied.length ? Math.max(...applied.map((row) => row.createdAt)) : null
  const appliedHashes = new Set(applied.map((row) => row.hash))
  const journalHashes = new Set(entries.map((entry) => entry.hash))
  const pending: JournalEntry[] = []
  const wouldSkip: JournalEntry[] = []
  let appliedKnown = 0
  for (const { hash, ...entry } of entries) {
    if (appliedHashes.has(hash)) appliedKnown++
    else if (watermark === null || entry.when > watermark) pending.push(entry)
    else wouldSkip.push(entry)
  }
  const unknownApplied = applied.filter((row) => !journalHashes.has(row.hash))
  return {
    watermark,
    appliedKnown,
    pending,
    wouldSkip,
    unknownApplied,
    ok: wouldSkip.length === 0 && unknownApplied.length === 0,
  }
}
