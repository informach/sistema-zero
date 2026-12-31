import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  hash,
  withNeutralLegacyPosition,
  withoutLegacyPosition,
} from '../../src/domain/course-publication/course-sync'
import { readPublicationSource } from '../../src/domain/course-publication/jobs'
import { parsePublicationSource } from '../../src/interfaces/http/course-publication-source.dtos'

/**
 * Lote FC1 (07/12/2026): a captura entre ambientes (staging → produção) sem a posição na Jornada.
 * Por uma versão os dois campos ainda viajam: o ambiente anterior manda a posição de verdade e exige
 * os campos; o novo manda o neutro. Quem recebe aceita como veio (a impressão bate com a de quem
 * mandou) e descarta ao montar o curso (saem do contrato na versão seguinte).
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
  test('o ambiente anterior manda a posição: a impressão bate e o curso a gravar sai sem ela', () => {
    const raw = capture()
    raw.course.careerSlot = 2
    raw.course.journeyRole = 'positioned'
    const parsed = parsePublicationSource(raw)
    // A impressão de quem mandou (calculada sobre a captura dele) confere com a recebida.
    expect(hash({ environment: 'staging', source: parsed })).toBe(
      hash({ environment: 'staging', source: raw }),
    )
    const source = readPublicationSource(parsed)
    expect(source.course.slug).toBe('curso')
    // Ao montar o curso a gravar (planCourseSync), a posição sai: nada grava posição.
    const course = withoutLegacyPosition(source.course)
    expect('careerSlot' in course).toBe(false)
    expect('journeyRole' in course).toBe(false)
  })

  test('o ambiente novo manda o neutro que o ambiente anterior exige, e a impressão bate', () => {
    const raw = capture()
    raw.course = withNeutralLegacyPosition(raw.course)
    expect([raw.course.careerSlot, raw.course.journeyRole]).toEqual([null, 'reward'])
    const parsed = parsePublicationSource(raw)
    expect(hash({ environment: 'staging', source: parsed })).toBe(
      hash({ environment: 'staging', source: raw }),
    )
    expect(withoutLegacyPosition(parsed.course)).toMatchObject({
      slug: 'curso',
      level: 'iniciante',
    })
  })

  test('sem os campos (a versão seguinte) a captura também vale', () => {
    const parsed = parsePublicationSource(capture())
    expect(parsed.course).toMatchObject({ slug: 'curso', level: 'iniciante', track: '2d' })
  })

  test('valor inválido nos campos antigos ainda é recusado (não vira outro campo)', () => {
    const raw = capture()
    raw.course.journeyRole = 'qualquer'
    expect(() => parsePublicationSource(raw)).toThrow()
  })
})

test('A cópia entre ambientes leva o título e a ordem das ferramentas, sem fichas privadas', () => {
  const raw = capture()
  raw.course.courseTools = {
    title: 'Pra usar com seu filho',
    enabled: ['jogo'],
    release: { jogo: null },
  }
  const parsed = parsePublicationSource(raw)
  expect(withoutLegacyPosition(readPublicationSource(parsed).course)).toMatchObject({
    courseTools: raw.course.courseTools,
  })
  raw.course.courseTools = { title: 'Teste', enabled: ['em-breve'] }
  expect(() => parsePublicationSource(raw)).toThrow()
})
