import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { LearningAnswers } from '@sistemazero/core/learning'
import { readConhecaTemasFeitos } from '../../src/infrastructure/persistence/drizzle/learning-activity-store'
import {
  courses,
  learningLessonSubjects,
  lessonBlockProgress,
  lessonBlocks,
  lessons,
  modules,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

/**
 * Conheça a aula (11/12/2026): a leitura dos temas já feitos roda em Postgres de verdade. É ela que
 * faz o cartão aparecer como feito numa aula NOVA, sem pedir de novo o que a criança já conhece.
 * A marca é o tema em `answers.conheca` (conferido contra o bloco na gravação).
 */
describe.skipIf(!accessRightsDatabaseUrl)('Conheça a aula: temas já feitos', () => {
  test('lê os temas do dono em qualquer aula, sem misturar outro perfil nem outro progresso', async () => {
    const database = await openAccessRightsDatabase()
    try {
      const db = database.connection.db
      const now = new Date()
      const courseId = randomUUID()
      const moduleId = randomUUID()
      const revision = 'c'.repeat(32)
      const crianca = randomUUID()
      const outra = randomUUID()
      const conta = randomUUID()
      await db.insert(courses).values({
        id: courseId,
        slug: `conheca-${courseId}`,
        title: 'Conheça',
        status: 'published',
        audience: 'kids',
        createdAt: now,
        updatedAt: now,
      })
      await db.insert(modules).values({
        id: moduleId,
        courseId,
        title: 'Módulo',
        sortOrder: 0,
        createdAt: now,
        updatedAt: now,
      })
      const blocos: Array<{ lessonId: string; blockId: string; content: Record<string, unknown> }> =
        [
          { content: { kind: 'conheca', tema: 'video' } },
          { content: { kind: 'conheca', tema: 'botoes' } },
          { content: { kind: 'video', provider: 'vimeo', videoId: '1' } },
        ].map((b) => ({ ...b, lessonId: randomUUID(), blockId: randomUUID() }))
      for (const [index, bloco] of blocos.entries()) {
        await db.insert(lessons).values({
          id: bloco.lessonId,
          moduleId,
          courseId,
          slug: `aula-${index}`,
          title: `Aula ${index}`,
          sortOrder: index,
          isPublished: true,
          createdAt: now,
          updatedAt: now,
        })
        await db.insert(lessonBlocks).values({
          id: bloco.blockId,
          lessonId: bloco.lessonId,
          kind: String(bloco.content.kind) as 'conheca',
          sortOrder: 0,
          contentRevision: revision,
          content: bloco.content as never,
        })
      }
      const gravar = async (
        userId: string,
        bloco: (typeof blocos)[number],
        answers: LearningAnswers,
      ) => {
        await db
          .insert(learningLessonSubjects)
          .values({
            subjectId: userId,
            lessonId: bloco.lessonId,
            subjectKind: 'learner_profile',
            creatorAccountSnapshotId: conta,
            createdAt: now,
          })
          .onConflictDoNothing()
        await db.insert(lessonBlockProgress).values({
          userId,
          subjectKind: 'learner_profile',
          accountId: conta,
          lessonId: bloco.lessonId,
          blockId: bloco.blockId,
          revision,
          answers,
          updatedAt: now,
        })
      }
      const [video, botoes, videoDeVerdade] = blocos
      if (!video || !botoes || !videoDeVerdade) throw new Error('fixture incompleta')
      await gravar(crianca, video, { conheca: 'video' })
      await gravar(crianca, videoDeVerdade, { videoDuration: 60 })
      await gravar(outra, botoes, { conheca: 'botoes' })

      const dono = { userId: crianca, accountId: conta, subjectKind: 'learner_profile' as const }
      expect(await readConhecaTemasFeitos(db, dono)).toEqual(['video'])
      expect((await readConhecaTemasFeitos(db, { ...dono, userId: outra })).sort()).toEqual([
        'botoes',
      ])
      expect(await readConhecaTemasFeitos(db, { ...dono, userId: randomUUID() })).toEqual([])
    } finally {
      await database.close()
    }
  })
})
