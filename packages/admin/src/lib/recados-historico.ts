const paths = [
  'plans',
  'cases/inspect',
  'decisions',
  'backups',
  'imports',
  'reconciliations',
  'source/freeze',
  'source/activate',
] as const

export type Operation = (typeof paths)[number]
export function historyPath(operation: unknown) {
  if (typeof operation !== 'string' || !paths.some((key) => key === operation)) return null
  return `/members/admin/conversation-history/${operation}`
}

export type Candidate = {
  id: string
  subjectId: string
  sourceHash: string
  messageCount: number
  staffReadCount: number
}
export type Plan = { id: string; sourceHash: string; after: string | null; candidates: Candidate[] }
export type Source = { mode: 'legacy' | 'frozen' | 'canonical'; version: number }
export type Report = {
  planId: string
  planHash: string
  source: Source
  wholeSourceMatches: boolean
  cohortMatches: boolean
  range: { hasMore: boolean; uncapturedTruncated: boolean; uncapturedIds: string[] }
  items: {
    conversationId: string
    messageCount: number
    staffReadCount: number
    issues: string[]
    erasure?: unknown
  }[]
}

// Esta tela atende uma captura completa e não vazia. A autoridade e o novo
// confronto integral, sob trava, pertencem ao Members no momento de ativar.
export function reconciled(plan: Plan, source: Source, report: Report) {
  // Uma passagem por lista. Remover a correspondência impede que uma conversa
  // repetida satisfaça duas linhas, mesmo quando os totais são iguais.
  const porConversa = new Map(report.items.map((row) => [row.conversationId, row]))
  return (
    source.mode === 'frozen' &&
    report.source.mode === 'frozen' &&
    report.source.version === source.version &&
    plan.after === null &&
    plan.candidates.length > 0 &&
    plan.candidates.length === report.items.length &&
    report.planId === plan.id &&
    report.planHash === plan.sourceHash &&
    report.wholeSourceMatches &&
    report.cohortMatches &&
    !report.range.hasMore &&
    !report.range.uncapturedTruncated &&
    report.range.uncapturedIds.length === 0 &&
    porConversa.size === report.items.length &&
    plan.candidates.every((candidate) => {
      const row = porConversa.get(candidate.id)
      if (!row) return false
      porConversa.delete(candidate.id)
      return (
        !row.erasure &&
        row.issues.length === 0 &&
        row.messageCount === candidate.messageCount &&
        row.staffReadCount === candidate.staffReadCount
      )
    })
  )
}

export function caseReference(plan: Plan, item: Candidate) {
  return {
    planId: plan.id,
    conversationId: item.id,
    subjectId: item.subjectId,
    expectedPlanHash: plan.sourceHash,
    expectedSourceHash: item.sourceHash,
  }
}
