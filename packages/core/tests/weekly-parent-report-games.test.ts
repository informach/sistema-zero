import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  WeeklyParentReportGamesRequestSchema,
  WeeklyParentReportGamesResponseSchema,
} from '../src/hub-subject-report/weekly-parent'
import { weeklyParentReportGamesFixture } from './fixtures/weekly-parent-report-games'

function response() {
  const f = weeklyParentReportGamesFixture()
  return {
    request: f.request,
    checkedAt: f.request.window.checkedAt,
    validUntil: f.request.window.validUntil,
    snapshotHash: 'a'.repeat(64),
    result: f.request.scope.children.map((child) => ({
      subject: {
        subjectKind: 'learner_profile',
        subjectId: child.identity.profileId,
        creatorAccountSnapshotId: child.identity.creatorAccountSnapshotId,
        subjectCreatedAt: child.generationCreatedAt,
      },
      kind: 'showcase',
      legacyState: 'known',
      items: [
        { id: randomUUID(), title: 'Jogo', playId: null, createdAt: '2026-12-02T12:00:00.123456Z' },
      ],
      nextCursor: null,
      hasMore: false,
    })),
  }
}
test('batch exige coorte inteira, geração, período e nenhuma autoridade interativa', () => {
  const f = weeklyParentReportGamesFixture()
  expect(WeeklyParentReportGamesRequestSchema.safeParse(f.request).success).toBe(true)
  expect(
    WeeklyParentReportGamesRequestSchema.safeParse({
      ...f.request,
      pages: f.request.pages.slice(1),
    }).success,
  ).toBe(false)
  expect(
    WeeklyParentReportGamesRequestSchema.safeParse({ ...f.request, operator: {} }).success,
  ).toBe(false)
  expect(
    WeeklyParentReportGamesRequestSchema.safeParse({
      ...f.request,
      scope: {
        ...f.request.scope,
        report: { ...f.request.scope.report, observedAt: '2026-12-04T12:00:00.000Z' },
      },
    }).success,
  ).toBe(false)
  expect(WeeklyParentReportGamesResponseSchema.safeParse(response()).success).toBe(true)
})
test('resposta não pode afirmar jogo de fora do período ou fora da ordem paginada', () => {
  const outside = response()
  outside.result[0]!.items[0]!.createdAt = '2026-11-01T12:00:00.000000Z'
  expect(WeeklyParentReportGamesResponseSchema.safeParse(outside).success).toBe(false)
  const unordered = response()
  unordered.result[0]!.items.push({
    id: randomUUID(),
    title: 'Futuro',
    playId: null,
    createdAt: '2026-12-03T11:00:00.000000Z',
  })
  expect(WeeklyParentReportGamesResponseSchema.safeParse(unordered).success).toBe(false)
})

test('contrato máximo de100filhos e cursores cabe no teto privado64KiB; páginas não são inventário', () => {
  const f = weeklyParentReportGamesFixture(),
    children = Array.from({ length: 100 }, () => ({
      ...f.request.scope.children[0]!,
      identity: { ...f.request.scope.children[0]!.identity, profileId: randomUUID() },
    })).sort((a, b) => a.identity.profileId.localeCompare(b.identity.profileId)),
    request = WeeklyParentReportGamesRequestSchema.parse({
      ...f.request,
      scope: { ...f.request.scope, children },
      pages: children.map((child) => ({
        profileId: child.identity.profileId,
        after: { createdAt: '2026-12-02T12:00:00.123456Z', id: randomUUID() },
        limit: 100,
      })),
    })
  expect(Buffer.byteLength(JSON.stringify(request), 'utf8')).toBeLessThan(65536)
  const missing = response()
  missing.result.pop()
  expect(WeeklyParentReportGamesResponseSchema.safeParse(missing).success).toBe(false)
  const changed = response()
  changed.result[0]!.subject.subjectCreatedAt = '2026-01-02T00:00:00.123456Z'
  expect(WeeklyParentReportGamesResponseSchema.safeParse(changed).success).toBe(false)
  const inconsistent = response()
  inconsistent.result[0]!.hasMore = true
  expect(WeeklyParentReportGamesResponseSchema.safeParse(inconsistent).success).toBe(false)
})

test('limite observado com microssegundos inclui apenas o instante estritamente anterior', () => {
  const value = response()
  value.request = WeeklyParentReportGamesRequestSchema.parse({
    ...value.request,
    scope: {
      ...value.request.scope,
      report: { ...value.request.scope.report, observedAt: '2026-12-02T12:00:00.123457Z' },
    },
  })
  expect(WeeklyParentReportGamesResponseSchema.safeParse(value).success).toBe(true)
  value.result[0]!.items[0]!.createdAt = '2026-12-02T12:00:00.123457Z'
  expect(WeeklyParentReportGamesResponseSchema.safeParse(value).success).toBe(false)
})

test('datas malformadas ou além da precisão do banco são erros de contrato sem exceção do refinamento', () => {
  const f = weeklyParentReportGamesFixture()
  for (const observedAt of ['not-a-date', '2026-13-01T00:00:00Z', '2026-12-03T12:00:00.1234567Z'])
    expect(
      WeeklyParentReportGamesRequestSchema.safeParse({
        ...f.request,
        scope: { ...f.request.scope, report: { ...f.request.scope.report, observedAt } },
      }).success,
    ).toBe(false)
  const invalid = response()
  invalid.result[0]!.items[0]!.createdAt = 'not-a-date'
  expect(WeeklyParentReportGamesResponseSchema.safeParse(invalid).success).toBe(false)
})
