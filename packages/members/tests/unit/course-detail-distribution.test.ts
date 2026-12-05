import { describe, expect, test } from 'bun:test'
import { toCourseDetailViewWithAccess } from '../../src/application/mappers/views'
import type { Course } from '../../src/domain/course/course'

// Revisão da A4 (Sistema Zero Escola): o app Escola mora o curso em duas áreas (a Jornada do
// professor, para o curso da Jornada compartilhada, e a Formação, para o curso com destino
// `escola`). O detalhe do curso diz de onde ele vem e para qual app vai, para o BFF levar o curso
// à área certa (e recusar o que não é de nenhuma das duas).

const base = {
  id: '44444444-4444-4444-8444-444444444444',
  version: 3,
  slug: 'mediador-de-criacao',
  title: 'Mediador de criação',
  subtitle: null,
  description: null,
  coverImageUrl: null,
  status: 'published',
  audience: 'adult',
  level: 'iniciante',
  track: '2d',
  careerSlot: null,
  metadata: null,
} as unknown as Course

const detail = (course: Course) =>
  toCourseDetailViewWithAccess(
    course,
    [],
    new Set(),
    { accessType: 'all_courses', expiresAt: null },
    { completedLessons: 0, totalLessons: 0, percent: 0, lastCompletedAt: null },
    null,
    null,
  )

describe('o detalhe do curso leva a distribuição (revisão da A4)', () => {
  test('a trilha da formação, o curso da Jornada e o curso sem distribuição conhecida', () => {
    expect(
      detail({ ...base, origin: 'app_specific', destination: 'escola' } as Course),
    ).toMatchObject({ origin: 'app_specific', destination: 'escola' })
    expect(
      detail({ ...base, audience: 'kids', origin: 'shared_journey', destination: null } as Course),
    ).toMatchObject({ origin: 'shared_journey', destination: null })
    expect(detail(base)).toMatchObject({ origin: null, destination: null })
  })
})
