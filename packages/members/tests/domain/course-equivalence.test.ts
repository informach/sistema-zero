import { describe, expect, test } from 'bun:test'
import {
  type EquivalenceCourseInput,
  equivalenceProofHash,
  expectedCanonicalSlug,
  proveCourseEquivalence,
} from '../../src/domain/journey-unification/course-equivalence'

const KIDS = '11111111-1111-4111-8111-111111111111'
const ADULT = '22222222-2222-4222-8222-222222222222'
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`

const canonical: EquivalenceCourseInput = {
  id: KIDS,
  slug: 'nave-contra-asteroides',
  audience: 'kids',
  learner: 'child',
  metadata: null,
}
const mirror = (overrides: Record<string, unknown> = {}) => ({
  version: 1,
  sourceCourseId: KIDS,
  modules: { [id(1)]: id(101) },
  lessons: { [id(2)]: id(102), [id(3)]: id(103) },
  blocks: { [id(4)]: id(104) },
  sections: {},
  attachments: {},
  ...overrides,
})
const legacy = (contentMirror?: unknown): EquivalenceCourseInput => ({
  id: ADULT,
  slug: 'nave-contra-asteroides-adulto',
  audience: 'adult',
  learner: 'child',
  metadata: contentMirror === undefined ? null : { contentMirror },
})

describe('proveCourseEquivalence', () => {
  test('o mapa da cópia vira prova no sentido cópia → canônico', () => {
    const result = proveCourseEquivalence({
      legacy: legacy(mirror()),
      canonical,
      legacyLessonIds: [id(102), id(103)],
    })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.proof.maps.lessons).toEqual({ [id(102)]: id(2), [id(103)]: id(3) })
    expect(result.proof.maps.blocks).toEqual({ [id(104)]: id(4) })
    expect(result.proof.unmappedLegacyLessonIds).toEqual([])
    expect(result.proof.mirrorHash).toMatch(/^[0-9a-f]{64}$/)
  })

  test('aula da cópia sem mapa fica listada como pendente', () => {
    const result = proveCourseEquivalence({
      legacy: legacy(mirror()),
      canonical,
      legacyLessonIds: [id(102), id(103), id(199)],
    })
    expect(result.ok && result.proof.unmappedLegacyLessonIds).toEqual([id(199)])
  })

  test('sem mapa não há prova: título ou slug iguais não bastam', () => {
    expect(proveCourseEquivalence({ legacy: legacy(), canonical, legacyLessonIds: [] })).toEqual({
      ok: false,
      reason: 'mirror_missing',
    })
  })

  test('mapa de outra origem, versão diferente ou ids inválidos é recusado', () => {
    const other = '33333333-3333-4333-8333-333333333333'
    expect(
      proveCourseEquivalence({
        legacy: legacy(mirror({ sourceCourseId: other })),
        canonical,
        legacyLessonIds: [],
      }),
    ).toEqual({ ok: false, reason: 'source_mismatch' })
    expect(
      proveCourseEquivalence({
        legacy: legacy(mirror({ version: 2 })),
        canonical,
        legacyLessonIds: [],
      }),
    ).toEqual({ ok: false, reason: 'mirror_version' })
    expect(
      proveCourseEquivalence({
        legacy: legacy(mirror({ lessons: { [id(2)]: 'não-é-uuid' } })),
        canonical,
        legacyLessonIds: [],
      }),
    ).toEqual({ ok: false, reason: 'map_invalid' })
  })

  test('duas origens no mesmo destino deixam só aquele item de fora, listado', () => {
    const result = proveCourseEquivalence({
      legacy: legacy(
        mirror({ sections: { [id(5)]: id(105), [id(6)]: id(105), [id(7)]: id(107) } }),
      ),
      canonical,
      legacyLessonIds: [id(102), id(103)],
    })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.proof.ambiguousLegacyIds.sections).toEqual([id(105)])
    expect(result.proof.maps.sections).toEqual({ [id(107)]: id(7) })
    expect(result.proof.maps.lessons).toEqual({ [id(102)]: id(2), [id(103)]: id(3) })
  })

  test('entrada antiga cuja origem ou destino já não existe é descartada e contada', () => {
    const result = proveCourseEquivalence({
      // A aula 2 foi apagada no Kids e recriada como 9, que caiu no mesmo destino 102.
      legacy: legacy(mirror({ lessons: { [id(2)]: id(102), [id(9)]: id(102), [id(3)]: id(103) } })),
      canonical,
      legacyLessonIds: [id(102), id(103)],
      current: {
        canonical: { lessons: [id(9), id(3)], modules: [id(1)], blocks: [id(4)] },
        legacy: { lessons: [id(102), id(103)], modules: [id(101)], blocks: [id(104)] },
      },
    })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.proof.maps.lessons).toEqual({ [id(102)]: id(9), [id(103)]: id(3) })
    expect(result.proof.staleEntries.lessons).toBe(1)
    expect(result.proof.ambiguousLegacyIds.lessons).toEqual([])
  })

  test('curso de pais e direção errada ficam fora da Jornada', () => {
    expect(
      proveCourseEquivalence({
        legacy: legacy(mirror()),
        canonical: { ...canonical, learner: 'parents' },
        legacyLessonIds: [],
      }),
    ).toEqual({ ok: false, reason: 'parents_course' })
    expect(
      proveCourseEquivalence({
        legacy: { ...legacy(mirror()), audience: 'kids' },
        canonical,
        legacyLessonIds: [],
      }),
    ).toEqual({ ok: false, reason: 'legacy_not_adult' })
  })

  test('a mesma prova tem sempre o mesmo hash', () => {
    const a = proveCourseEquivalence({ legacy: legacy(mirror()), canonical, legacyLessonIds: [] })
    const b = proveCourseEquivalence({ legacy: legacy(mirror()), canonical, legacyLessonIds: [] })
    expect(a.ok && b.ok && equivalenceProofHash(a.proof) === equivalenceProofHash(b.proof)).toBe(
      true,
    )
  })

  test('o slug esperado só lista; não prova nada', () => {
    expect(expectedCanonicalSlug('corre-dino-adulto')).toBe('corre-dino')
    expect(expectedCanonicalSlug('tecnologia-para-pais')).toBeNull()
  })
})
