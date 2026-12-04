import { describe, expect, test } from 'bun:test'
import { createHash, randomUUID } from 'node:crypto'
import { RecordMaterialDownloadService } from '../../src/application/get-attachment-download/record-material-download.service'

/**
 * Saúde do curso (melhoria do admin, Lote 11): o registro do download conta quem baixou o
 * material, e uma falha na contagem nunca impede a família de baixar.
 */
const lessonId = randomUUID()
const courseId = randomUUID()
const attachmentId = randomUUID()
const blockId = randomUUID()
const itemId = randomUUID()
const storageRef = 'materiais/guia.pdf'

function service(downloads: { record: (input: unknown) => Promise<void> } | undefined) {
  const warnings: string[] = []
  const record = new RecordMaterialDownloadService(
    { execute: async () => ({ storageRef }) } as never,
    {
      findLessonWithContent: async () => ({
        id: lessonId,
        courseId,
        isPublished: true,
        blocks: [
          {
            id: blockId,
            content: { kind: 'materials', items: [{ id: itemId, kind: 'file', attachmentId }] },
          },
        ],
      }),
      // Jornada única (J2): o dono do download é o do público do curso.
      findCourseById: async () => ({ id: courseId, audience: 'kids', learner: 'child' }),
    } as never,
    { getStructure: async () => null } as never,
    {} as never,
    () => new Date('2026-12-04T12:00:00.000Z'),
    downloads as never,
    { warn: (event: string) => warnings.push(event) } as never,
  )
  return { record, warnings }
}

const input = {
  userId: randomUUID(),
  accountId: randomUUID(),
  courseSlug: 'vilao',
  lessonId,
  attachmentId,
  blockId,
  itemId,
  expectedRevision: 'rev',
  expectedStorageRefHash: createHash('sha256').update(storageRef).digest('hex'),
}

describe('contagem de downloads do material', () => {
  test('conta quem baixou, com a aula e o curso', async () => {
    const seen: unknown[] = []
    const { record } = service({
      record: async (value) => {
        seen.push(value)
      },
    })
    expect(await record.execute(input)).toEqual({ required: false })
    expect(seen).toEqual([
      {
        lessonId,
        courseId,
        attachmentId,
        userId: input.userId,
        subjectKind: 'learner_profile',
        at: new Date('2026-12-04T12:00:00.000Z'),
      },
    ])
  })

  test('falha na contagem fica registrada e o download segue', async () => {
    const { record, warnings } = service({
      record: () => Promise.reject(new Error('banco ocupado')),
    })
    expect(await record.execute(input)).toEqual({ required: false })
    expect(warnings).toEqual(['material_download.count_failed'])
  })
})
