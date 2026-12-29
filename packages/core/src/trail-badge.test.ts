import { expect, test } from 'bun:test'
import { CreateActivityLibraryCommandSchema } from './activity-library/library'
import { suggestedTrailBadge, TRAIL_BADGES, TrailBadgeSchema } from './trail-badge'

test('selo opcional, galeria e upload com URL restrita ao Admin', () => {
  const id = 'ed6ec8c9-bb6a-46cc-8dec-a1453e283081'
  const url = `https://cdn.sistemazero.com.br/admin/badges/${id}.webp`
  for (const value of [...Object.keys(TRAIL_BADGES), null, undefined, url]) {
    expect(TrailBadgeSchema.safeParse(value).success).toBe(true)
    expect(
      CreateActivityLibraryCommandSchema.safeParse({
        requestId: id,
        title: 'Uma feira',
        slug: 'feira',
        description: '',
        curriculumFramework: null,
        trailBadge: value,
      }).success,
    ).toBe(true)
  }
  for (const value of [
    '__proto__',
    '../ficha',
    'data:image/png,',
    'javascript:alert(1)',
    url + '?id=1',
    url.replace('cdn.sistemazero.com.br', 'example.org'),
    url.replace('badges', 'courses'),
  ]) {
    expect(TrailBadgeSchema.safeParse(value).success).toBe(false)
  }
})
test('a ilustração automática diferencia níveis e simulados sem numerar as etapas', () => {
  const levels = ['Básico', 'Intermediário', 'Avançado', 'Simulado']
  expect(
    new Set(levels.map((level) => suggestedTrailBadge('Educação Financeira · ' + level, 'library')))
      .size,
  ).toBe(4)
  expect(suggestedTrailBadge('Matemática Olímpica', 'course')).toBe('maths')
})
