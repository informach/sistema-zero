import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { creatorCurriculumFixture } from '../../../core/tests/fixtures/creator-curriculum'
import {
  adultCopiesByCanonical,
  curriculumCourseIds,
  translateCreatorCurriculum,
} from '../../src/domain/journey-unification/curriculum-translation'

describe('Jornada única (J3): tradução do currículo para as cópias adultas', () => {
  const curriculum = creatorCurriculumFixture()
  const canonical = curriculumCourseIds(curriculum)
  const copies = new Map(canonical.map((id) => [id, randomUUID()]))

  test('com prova de todos os cursos, troca cada curso pela cópia e mantém a forma', () => {
    const result = translateCreatorCurriculum(curriculum, copies)
    if (!result.ok) throw new Error('Tradução recusada')
    const translated = curriculumCourseIds(result.curriculum)
    expect(translated.sort()).toEqual([...copies.values()].sort())
    expect(result.curriculum.stages.map((stage) => stage.title)).toEqual(
      curriculum.stages.map((stage) => stage.title),
    )
    expect(result.curriculum.masteries).toHaveLength(curriculum.masteries.length)
  })

  test('faltando a prova de um curso, não traduz nada e diz qual falta', () => {
    const missing = canonical[3]!
    const partial = new Map([...copies].filter(([id]) => id !== missing))
    expect(translateCreatorCurriculum(curriculum, partial)).toEqual({
      ok: false,
      missingCourseIds: [missing],
    })
  })

  test('canônico com duas cópias é ambíguo e fica sem tradução', () => {
    const [first, second] = canonical
    const map = adultCopiesByCanonical([
      { legacyCourseId: randomUUID(), canonicalCourseId: first! },
      { legacyCourseId: randomUUID(), canonicalCourseId: first! },
      { legacyCourseId: randomUUID(), canonicalCourseId: second! },
    ])
    expect(map.has(first!)).toBe(false)
    expect(map.has(second!)).toBe(true)
  })

  test('o curso de uma liberação "depois do curso" também precisa de prova', () => {
    const extra = randomUUID()
    const withCourseGrant = {
      ...curriculum,
      stages: curriculum.stages.map((stage, index) =>
        index === 0
          ? {
              ...stage,
              grants: [
                ...stage.grants,
                { after: 'course' as const, courseId: extra, capabilities: ['studio' as const] },
              ],
            }
          : stage,
      ),
    }
    expect(curriculumCourseIds(withCourseGrant)).toContain(extra)
    const result = translateCreatorCurriculum(withCourseGrant, copies)
    expect(result).toEqual({ ok: false, missingCourseIds: [extra] })
  })
})
