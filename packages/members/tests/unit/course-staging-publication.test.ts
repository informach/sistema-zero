import { expect, test } from 'bun:test'
import { CourseAdminService } from '../../src/application/content-admin/content-admin.service'
import type { CourseFields } from '../../src/domain/ports/content-admin-repository.port'
import { InMemoryCourseRepository } from '../fakes/in-memory'

const fields: CourseFields = {
  slug: 'homologacao-sem-gravacao',
  title: 'Curso de homologação',
  subtitle: null,
  description: null,
  coverImageUrl: null,
  salesPageUrl: null,
  status: 'published',
  audience: 'kids',
  sequentialLock: null,
  videoBeforeActivity: null,
  workloadHours: null,
  level: null,
  track: null,
  modality: null,
  learner: null,
}
test('staging publica catálogo de curso em preparação sem fabricar aulas ou vídeos', async () => {
  const repo = new InMemoryCourseRepository()
  const service = new CourseAdminService(repo, repo, undefined, {
    id: 'f634cff6-aafb-4804-8b69-172fad4e946e',
    name: 'staging',
  })
  const created = await service.create(fields)
  expect(created.status).toBe('published')
  expect(await repo.countPublishedLessons(created.id)).toBe(0)
  expect((await service.update(created.id, { ...fields, version: created.version })).status).toBe(
    'published',
  )
})
test('produção conserva recusa a curso sem aulas publicadas', async () => {
  const repo = new InMemoryCourseRepository()
  const service = new CourseAdminService(repo, repo)
  await expect(service.create(fields)).rejects.toMatchObject({ code: 'NO_PUBLISHED_LESSON' })
  const draft = await service.create({ ...fields, status: 'draft' })
  await expect(
    service.update(draft.id, { ...fields, version: draft.version }),
  ).rejects.toMatchObject({ code: 'NO_PUBLISHED_LESSON' })
})
