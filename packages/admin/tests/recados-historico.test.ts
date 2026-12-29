import { expect, test } from 'bun:test'
import {
  caseReference,
  historyPath,
  type Plan,
  type Report,
  reconciled,
  type Source,
} from '../src/lib/recados-historico'

const item = { id: 't', subjectId: 'u', sourceHash: 's', messageCount: 2, staffReadCount: 1 }
const plan: Plan = { id: 'p', sourceHash: 'h', after: null, candidates: [item] }
const source: Source = { mode: 'frozen', version: 3 }
const row = { conversationId: 't', messageCount: 2, staffReadCount: 1, issues: [] }
const report: Report = {
  source,
  planId: 'p',
  planHash: 'h',
  cohortMatches: true,
  wholeSourceMatches: true,
  range: { hasMore: false, uncapturedTruncated: false, uncapturedIds: [] },
  items: [row],
}

test('operações fechadas e hashes independentes da captura e da conversa', () => {
  expect(historyPath('cases/inspect')).toBe('/members/admin/conversation-history/cases/inspect')
  for (const value of [
    undefined,
    null,
    '../teacher-threads',
    'plans?',
    'source/activate/',
    ['plans'],
    'toString',
  ])
    expect(historyPath(value)).toBeNull()
  expect(caseReference(plan, item)).toEqual({
    planId: 'p',
    conversationId: 't',
    subjectId: 'u',
    expectedPlanHash: 'h',
    expectedSourceHash: 's',
  })
})

test('ativação exige a fonte inteira, congelada e com os mesmos totais', () => {
  expect(reconciled(plan, source, report)).toBe(true)
  for (const patch of [
    { planId: 'q' },
    { planHash: 'x' },
    { source: { ...source, version: 4 } },
    { cohortMatches: false },
    { wholeSourceMatches: false },
    { items: [] },
    { range: { ...report.range, hasMore: true } },
    { range: { ...report.range, uncapturedIds: ['x'] } },
  ])
    expect(reconciled(plan, source, { ...report, ...patch })).toBe(false)
  for (const patch of [
    { conversationId: 'x' },
    { messageCount: 1 },
    { staffReadCount: 0 },
    { issues: ['source_changed'] },
    { erasure: {} },
  ])
    expect(reconciled(plan, source, { ...report, items: [{ ...row, ...patch }] })).toBe(false)
  expect(reconciled({ ...plan, candidates: [] }, source, { ...report, items: [] })).toBe(false)
  expect(reconciled(plan, { ...source, mode: 'canonical' }, report)).toBe(false)
})

test('a ordem não importa e uma conversa não pode valer por duas', () => {
  const dupla = { ...plan, candidates: [item, { ...item, id: 'outro' }] }
  const invertido = { ...report, items: [{ ...row, conversationId: 'outro' }, row] }
  expect(reconciled(dupla, source, invertido)).toBe(true)
  expect(reconciled(dupla, source, { ...report, items: [row, row] })).toBe(false)
  expect(reconciled({ ...plan, candidates: [item, item] }, source, invertido)).toBe(false)
  expect(reconciled(dupla, source, invertido)).toBe(true)
})
