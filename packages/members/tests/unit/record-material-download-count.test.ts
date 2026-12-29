import { describe, expect, test } from 'bun:test'
import { createHash, randomUUID } from 'node:crypto'
import { GetAttachmentDownloadService } from '../../src/application/get-attachment-download/get-attachment-download.service'
import { RecordMaterialDownloadService } from '../../src/application/get-attachment-download/record-material-download.service'
import type { CourseAudience } from '../../src/domain/course/course'
import type { MaterialDownloadLog } from '../../src/domain/ports/course-health.port'
import { buildApp, grantLifetime, seedSampleCourse } from '../helpers'

/**
 * Saúde do curso (melhoria do admin, Lote 11): o registro do download conta quem baixou o
 * material, e uma falha na contagem nunca impede a família de baixar.
 */
function service(downloads: MaterialDownloadLog | undefined, audience: CourseAudience = 'kids') {
  const context = buildApp()
  const { courseId, slug, lessonIds } = seedSampleCourse(
    context.courses,
    'vilao',
    'published',
    audience,
  )
  const lessonId = lessonIds[0]
  const attachment = context.courses.attachments.find((entry) => entry.lessonId === lessonId)
  if (!attachment) throw new Error('O curso de teste precisa de um anexo publicado.')
  const blockId = randomUUID()
  const itemId = randomUUID()
  context.courses.blocks.push({
    id: blockId,
    lessonId,
    kind: 'materials',
    sortOrder: 4,
    content: {
      kind: 'materials',
      items: [{ id: itemId, kind: 'file', attachmentId: attachment.id }],
    },
  })
  const userId = randomUUID()
  const input = {
    userId,
    accountId: audience === 'adult' ? userId : randomUUID(),
    courseSlug: slug,
    lessonId,
    attachmentId: attachment.id,
    blockId,
    itemId,
    expectedRevision: 'rev',
    expectedStorageRefHash: createHash('sha256').update(attachment.url).digest('hex'),
  }
  grantLifetime(context.entitlements, { userId: input.accountId, courseRef: slug })
  // O perfil Kids admitido na conta (o acesso ao curso Kids confere o registro, lote FC1).
  if (audience === 'kids') context.kidsJourneySnapshots.owners.set(userId, input.accountId)
  const warnings: string[] = []
  const record = new RecordMaterialDownloadService(
    new GetAttachmentDownloadService(context.checkAccess, context.courses, context.progress),
    context.courses,
    context.learningRepository,
    context.sectionProgression,
    () => new Date('2026-12-04T12:00:00.000Z'),
    downloads,
    { warn: (event) => warnings.push(event) },
  )
  return { record, warnings, input, courseId }
}

describe('contagem de downloads do material', () => {
  for (const audience of ['kids', 'adult'] as const)
    test(`conta quem baixou em ${audience}, com a aula, o curso e o tipo de sujeito`, async () => {
      const seen: unknown[] = []
      const { record, input, courseId } = service(
        {
          record: async (value) => {
            seen.push(value)
          },
        },
        audience,
      )
      expect(await record.execute(input)).toEqual({ required: false })
      expect(seen).toEqual([
        {
          lessonId: input.lessonId,
          courseId,
          attachmentId: input.attachmentId,
          userId: input.userId,
          subjectKind: audience === 'kids' ? 'learner_profile' : 'adult_account',
          at: new Date('2026-12-04T12:00:00.000Z'),
        },
      ])
    })

  test('falha na contagem fica registrada e o download segue', async () => {
    const { record, warnings, input } = service({
      record: () => Promise.reject(new Error('banco ocupado')),
    })
    expect(await record.execute(input)).toEqual({ required: false })
    expect(warnings).toEqual(['material_download.count_failed'])
  })
})
