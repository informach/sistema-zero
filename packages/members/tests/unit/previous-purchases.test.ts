import { describe, expect, test } from 'bun:test'
import {
  previousCourseItems,
  purchaseEntry,
} from '../../src/application/learning/previous-purchases'
import type { Course } from '../../src/domain/course/course'
import { EntitlementAggregate } from '../../src/domain/entitlement/entitlement.aggregate'

const at = new Date('2027-01-01T00:00:00Z')
const holder = crypto.randomUUID()
const kids = {
  id: crypto.randomUUID(),
  slug: 'caminho',
  title: 'Meu caminho',
  audience: 'kids',
  origin: 'shared_journey',
  destination: null,
  learner: 'child',
  modality: 'recorded',
  status: 'archived',
  metadata: { archivedJourneyTrackId: '2026' },
} as unknown as Course
const family = {
  ...kids,
  id: crypto.randomUUID(),
  slug: 'caminho-familia',
  audience: 'adult',
  destination: 'familia',
} as Course
const paymentId = crypto.randomUUID()
function grant(
  course: Course,
  overrides: Partial<ReturnType<EntitlementAggregate['toSnapshot']>> = {},
) {
  const item = EntitlementAggregate.virtualCourse(
    holder,
    course.slug,
    at,
    new Date(at.getTime() + 60000),
    'family-course',
  )
  return EntitlementAggregate.restore({
    ...item.toSnapshot(),
    id: crypto.randomUUID(),
    sourceKind: 'payment',
    sourceId: paymentId,
    ...overrides,
  })
}
describe('edição de 2026 em Minhas compras', () => {
  test('um pagamento com duas entregas abre no aplicativo de cada aluno', async () => {
    const one = grant(kids),
      two = grant(family)
    const rows = await previousCourseItems(holder, [one, two], [family, kids], at)
    expect(rows).toHaveLength(2)
    expect(rows[0]).toMatchObject({
      app: 'kids',
      paymentId,
      slug: kids.slug,
      entry: await purchaseEntry(kids.id, one.id),
    })
    expect(rows[1]).toMatchObject({ app: 'familia', paymentId, slug: family.slug })
    expect(rows[0]?.entry).not.toEqual(rows[1]?.entry)
    expect(await previousCourseItems(crypto.randomUUID(), [one, two], [kids, family], at)).toEqual(
      [],
    )
  })
  test('prazo exato, cancelamento, revogação, concessão, assinatura e chave geral não dão botão', async () => {
    const rights = [
      grant(kids, { expiresAt: at }),
      grant(kids, { revokedAt: at }),
      grant(kids, { status: 'revoked' }),
      grant(kids, { grantedAt: new Date(at.getTime() + 5) }),
      grant(kids, { sourceKind: 'manual' }),
      grant(kids, { subscriptionId: 'recorrente' }),
      EntitlementAggregate.virtualAllCourses(holder, at, 'kids'),
    ]
    expect(await previousCourseItems(holder, rights, [kids], at)).toEqual([])
  })
  test('o arquivo de outros cursos e os cursos publicados não entram', async () => {
    for (const row of [
      { ...kids, status: 'published' as const },
      { ...kids, metadata: null },
      { ...kids, metadata: {} },
    ]) {
      expect(await previousCourseItems(holder, [grant(kids)], [row], at)).toEqual([])
    }
  })
})
