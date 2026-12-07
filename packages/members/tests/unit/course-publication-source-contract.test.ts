import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { readPublicationSource } from '../../src/domain/course-publication/jobs'
import { parsePublicationSource } from '../../src/interfaces/http/course-publication-source.dtos'

/**
 * Lote FC1 (07/12/2026): a captura entre ambientes (staging → produção) sem a posição na Jornada.
 * O ambiente anterior ainda manda `careerSlot`/`journeyRole`: aceitos e descartados nesta versão
 * (saem do contrato na seguinte). O ambiente novo não manda: também aceito.
 */
function capture() {
  const courseId = randomUUID(),
    moduleId = randomUUID(),
    lessonId = randomUUID(),
    at = '2026-12-01T12:00:00.000Z'
  const document = {
    title: 'Aula',
    slug: 'aula',
    estimatedMinutes: null,
    blocks: [{ id: randomUUID(), content: { kind: 'rich_text', markdown: 'Olá' } }],
    sections: [],
    attachments: [],
    plannedVideos: [],
  }
  return {
    course: {
      createdAt: at,
      updatedAt: at,
      id: courseId,
      version: 3,
      slug: 'curso',
      title: 'Curso',
      subtitle: null,
      description: null,
      coverImageUrl: null,
      status: 'published',
      audience: 'kids',
      modality: 'recorded',
      learner: 'child',
      level: 'iniciante',
      track: '2d',
      sequentialLock: true,
      videoBeforeActivity: false,
      workloadHours: 1,
      metadata: null,
    } as Record<string, unknown>,
    modules: [
      {
        createdAt: at,
        updatedAt: at,
        archivedAt: null,
        id: moduleId,
        courseId,
        title: 'Módulo',
        summary: null,
        animation: null,
        sortOrder: 0,
      },
    ],
    lessons: [
      {
        row: {
          createdAt: at,
          updatedAt: at,
          archivedAt: null,
          id: lessonId,
          courseId,
          moduleId,
          title: 'Aula',
          slug: 'aula',
          sortOrder: 0,
          estimatedMinutes: null,
          isPublished: true,
        },
        published: document,
        publishedRevision: 'r1',
        draft: null,
      },
    ],
  }
}

describe('contrato da captura entre ambientes sem a Jornada (lote FC1)', () => {
  test('o ambiente anterior manda careerSlot/journeyRole: aceitos e descartados', () => {
    const raw = capture()
    raw.course.careerSlot = 2
    raw.course.journeyRole = 'positioned'
    const parsed = parsePublicationSource(raw)
    expect('careerSlot' in parsed.course).toBe(false)
    expect('journeyRole' in parsed.course).toBe(false)
    const source = readPublicationSource(parsed)
    expect('careerSlot' in source.course).toBe(false)
    expect(source.course.slug).toBe('curso')
  })

  test('o ambiente novo não manda os campos: a captura vale igual', () => {
    const parsed = parsePublicationSource(capture())
    expect(parsed.course).toMatchObject({ slug: 'curso', level: 'iniciante', track: '2d' })
    expect('careerSlot' in parsed.course).toBe(false)
  })

  test('valor inválido nos campos antigos ainda é recusado (não vira outro campo)', () => {
    const raw = capture()
    raw.course.journeyRole = 'qualquer'
    expect(() => parsePublicationSource(raw)).toThrow()
  })
})
