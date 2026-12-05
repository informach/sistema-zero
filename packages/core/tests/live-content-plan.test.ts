import { describe, expect, test } from 'bun:test'
import {
  LIVE_CONTENT_PLAN_MAX_PARTS,
  liveContentPlanFor,
  liveContentPlanSectionIds,
  liveContentPlanStale,
} from '../src/live'

const published = {
  lessonId: 'aula',
  structureRevision: 'rev-1',
  sections: [
    { id: 'a', title: 'Abertura' },
    { id: 'b', title: 'Construir' },
    { id: 'c', title: 'Desafio' },
  ],
}
const at = '2026-12-05T12:00:00.000Z'

describe('plano de conteúdo do encontro', () => {
  test('sem escolha: todas as partes, obrigatórias, com a revisão', () => {
    const result = liveContentPlanFor(published, undefined, at)
    expect(result).toEqual({
      ok: true,
      plan: {
        lessonId: 'aula',
        structureRevision: 'rev-1',
        pinnedAt: at,
        parts: [
          { sectionId: 'a', title: 'Abertura', purpose: 'required' },
          { sectionId: 'b', title: 'Construir', purpose: 'required' },
          { sectionId: 'c', title: 'Desafio', purpose: 'required' },
        ],
      },
    })
  })

  test('a ordem é sempre a da publicação (quem monta não reordena)', () => {
    const result = liveContentPlanFor(
      published,
      [
        { sectionId: 'c', purpose: 'enrichment' },
        { sectionId: 'a', purpose: 'required' },
      ],
      at,
    )
    expect(result.ok && liveContentPlanSectionIds(result.plan)).toEqual(['a', 'c'])
  })

  test('recusas', () => {
    const issue = (choice: unknown) => {
      const result = liveContentPlanFor(published, choice as never, at)
      return result.ok ? null : result.issue
    }
    expect(issue([])).toContain('ao menos uma parte')
    expect(issue([{ sectionId: 'a', purpose: 'enrichment' }])).toContain('obrigatória')
    expect(issue([{ sectionId: 'x', purpose: 'required' }])).toContain('não está na aula')
    expect(issue([{ sectionId: 'a', purpose: 'opcional' }])).toContain(
      'obrigatória ou de enriquecimento',
    )
    expect(
      issue([
        { sectionId: 'a', purpose: 'required' },
        { sectionId: 'a', purpose: 'enrichment' },
      ]),
    ).toContain('duas vezes')
    expect(
      issue(
        Array.from({ length: LIVE_CONTENT_PLAN_MAX_PARTS + 1 }, (_, i) => ({
          sectionId: String(i),
          purpose: 'required',
        })),
      ),
    ).toContain('demais')
    expect(liveContentPlanFor({ ...published, sections: [] }, undefined, at).ok).toBe(false)
  })

  test('desatualizado quando a revisão muda ou a aula sai do ar', () => {
    const result = liveContentPlanFor(published, undefined, at)
    if (!result.ok) throw new Error(result.issue)
    expect(liveContentPlanStale(result.plan, { structureRevision: 'rev-1' })).toBe(false)
    expect(liveContentPlanStale(result.plan, { structureRevision: 'rev-2' })).toBe(true)
    expect(liveContentPlanStale(result.plan, null)).toBe(true)
  })
})
