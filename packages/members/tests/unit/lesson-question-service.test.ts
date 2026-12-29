import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { videoTimeLabel } from '@sistemazero/core/lesson-questions'
import {
  type EditorialActor,
  EditorialService,
} from '../../src/application/editorial/editorial.service'
import { LessonQuestionService } from '../../src/application/editorial/lesson-question.service'
import { InMemoryEditorialRepository } from '../fakes/editorial-in-memory'
import { InMemoryLessonQuestionRepository } from '../fakes/lesson-question-in-memory'

/**
 * Dúvidas das aulas (melhoria do admin, Lote 10): agrupar pelo minuto e pelo assunto, decidir uma
 * vez e, em explicação ou correção, criar o item na Publicação ligado à aula.
 */
const julio: EditorialActor = { userId: randomUUID(), name: 'Júlio', role: 'staff' }
const lessonId = randomUUID()
const courseId = randomUUID()

function setup() {
  const repository = new InMemoryLessonQuestionRepository()
  const editorialRepository = new InMemoryEditorialRepository()
  const editorial = new EditorialService(editorialRepository)
  repository.lessonList.push({
    lessonId,
    lessonTitle: 'O laço de repetição',
    courseId,
    courseTitle: 'Vilão em aliado',
    audience: 'adult',
  })
  const question = (videoSecond: number | null) => {
    const messageId = randomUUID()
    repository.questionList.push({
      lessonId,
      messageId,
      conversationId: randomUUID(),
      sectionTitle: 'Repetir sem cansar',
      body: 'Não entendi por que ele repete.',
      videoSecond,
      createdAt: '2026-12-01T12:00:00.000Z',
      answered: false,
      groupId: null,
    })
    return messageId
  }
  return {
    repository,
    editorialRepository,
    service: new LessonQuestionService(repository, editorial),
    question,
  }
}

describe('dúvidas das aulas', () => {
  test('agrupa perguntas da aula, com a janela de minutos, e uma pergunta entra em um grupo só', async () => {
    const { service, question } = setup()
    const a = question(185)
    const b = question(201)
    const c = question(null)
    const group = await service.create(julio, {
      lessonId,
      subject: 'Por que o laço repete',
      messageIds: [a, b, c],
    })
    expect(group).toMatchObject({ startSecond: 185, endSecond: 201, questionCount: 3 })
    expect(videoTimeLabel(185)).toBe('3:05')
    await expect(
      service.create(julio, { lessonId, subject: 'De novo', messageIds: [a] }),
    ).rejects.toMatchObject({ code: 'LESSON_QUESTION_CONFLICT' })
    const detail = await service.detail(lessonId)
    expect(detail.lesson).toMatchObject({ total: 3, open: 0 })
    expect(detail.questions.every((q) => q.groupId === group.id)).toBe(true)
  })

  test('pergunta de outra aula não entra; versão velha vira conflito', async () => {
    const { repository, service, question } = setup()
    const a = question(30)
    const outra = randomUUID()
    repository.questionList.push({
      ...repository.questionList[0]!,
      messageId: outra,
      lessonId: randomUUID(),
    })
    await expect(
      service.create(julio, { lessonId, subject: 'Mistura', messageIds: [a, outra] }),
    ).rejects.toMatchObject({ code: 'LESSON_QUESTION_CONFLICT' })
    const group = await service.create(julio, { lessonId, subject: 'Só esta', messageIds: [a] })
    await service.update(julio, group.id, { version: group.version, subject: 'Outro assunto' })
    await expect(
      service.update(julio, group.id, { version: group.version, subject: 'Velho' }),
    ).rejects.toMatchObject({ code: 'LESSON_QUESTION_CONFLICT' })
  })

  test('explicação coletiva vira item na Publicação ligado à aula; a decisão é uma só', async () => {
    const { editorialRepository, service, question } = setup()
    const group = await service.create(julio, {
      lessonId,
      subject: 'Por que o laço repete',
      messageIds: [question(185), question(201)],
    })
    const decided = await service.decide(julio, group.id, {
      version: group.version,
      decision: 'explicacao',
    })
    expect(decided.decision).toBe('explicacao')
    expect(decided.decidedBy?.name).toBe('Júlio')
    const [item] = editorialRepository.items
    expect(decided.editorialItemId).toBe(item!.id)
    expect(item).toMatchObject({
      kind: 'explicacao',
      title: 'Por que o laço repete',
      audience: 'adult',
      target: { kind: 'lesson', id: lessonId, parentId: courseId },
      origin: 'Dúvidas da aula "O laço de repetição", de 3:05 a 3:21 (2 perguntas)',
    })
    await expect(
      service.decide(julio, group.id, { version: decided.version, decision: 'correcao' }),
    ).rejects.toMatchObject({ code: 'LESSON_QUESTION_CONFLICT' })
  })

  test('se a Publicação falhar, a decisão fica e o item sai na nova tentativa', async () => {
    const { repository, question } = setup()
    let fail = true
    const editorialRepository = new InMemoryEditorialRepository()
    const real = new EditorialService(editorialRepository)
    const flaky = {
      create: (actor: EditorialActor, body: unknown) => {
        if (fail) return Promise.reject(new Error('fora do ar'))
        return real.create(actor, body)
      },
    }
    const service = new LessonQuestionService(repository, flaky)
    const group = await service.create(julio, {
      lessonId,
      subject: 'O minuto 3',
      messageIds: [question(185)],
    })
    const decided = await service.decide(julio, group.id, {
      version: group.version,
      decision: 'correcao',
    })
    expect(decided).toMatchObject({ decision: 'correcao', editorialItemId: null })
    fail = false
    const retried = await service.ensureItem(julio, group.id)
    expect(retried.editorialItemId).toBe(editorialRepository.items[0]!.id)
    expect((await service.ensureItem(julio, group.id)).editorialItemId).toBe(
      retried.editorialItemId,
    )
    expect(editorialRepository.items).toHaveLength(1)
  })

  test('"Sem mudança" não cria item e não aceita pedir item depois', async () => {
    const { editorialRepository, service, question } = setup()
    const group = await service.create(julio, {
      lessonId,
      subject: 'Já respondido na aula',
      messageIds: [question(10)],
    })
    await service.decide(julio, group.id, { version: group.version, decision: 'sem_mudanca' })
    expect(editorialRepository.items).toEqual([])
    await expect(service.ensureItem(julio, group.id)).rejects.toMatchObject({
      code: 'LESSON_QUESTION_INPUT_INVALID',
    })
  })

  test('grupo decidido fica como estava, e nenhum grupo fica sem perguntas', async () => {
    const { service, question } = setup()
    const a = question(10)
    const b = question(20)
    const group = await service.create(julio, { lessonId, subject: 'Dois', messageIds: [a, b] })
    await expect(
      service.update(julio, group.id, { version: group.version, removeMessageIds: [a, b] }),
    ).rejects.toMatchObject({ code: 'LESSON_QUESTION_INPUT_INVALID' })
    const decided = await service.decide(julio, group.id, {
      version: group.version,
      decision: 'sem_mudanca',
    })
    await expect(
      service.update(julio, group.id, { version: decided.version, subject: 'Outro' }),
    ).rejects.toMatchObject({ code: 'LESSON_QUESTION_CONFLICT' })
  })

  test('duas tentativas ao mesmo tempo chegam ao mesmo item na Publicação', async () => {
    const { repository, question } = setup()
    const editorialRepository = new InMemoryEditorialRepository()
    const service = new LessonQuestionService(repository, new EditorialService(editorialRepository))
    const group = await service.create(julio, {
      lessonId,
      subject: 'O minuto 3',
      messageIds: [question(185)],
    })
    await repository.decide(group.id, group.version, 'correcao', julio, new Date())
    const [first, second] = await Promise.all([
      service.ensureItem(julio, group.id),
      service.ensureItem(julio, group.id),
    ])
    expect(editorialRepository.items).toHaveLength(1)
    expect(first.editorialItemId).toBe(editorialRepository.items[0]!.id)
    expect(second.editorialItemId).toBe(first.editorialItemId)
  })
  test('agrupar as primeiras 500 não impede chegar à pergunta 501 e ao fim da paginação', async () => {
    const { service, question } = setup()
    for (let index = 0; index < 500; index++) question(185)
    for (let index = 0; index < 5; index++) question(null)
    const first = await service.detail(lessonId, { limit: 500 })
    expect(first.questions).toHaveLength(500)
    if (!first.nextCursor) throw new Error('Missing next page')
    for (let index = 0; index < 500; index += 100)
      await service.create(julio, {
        lessonId,
        subject: `Grupo ${index}`,
        messageIds: first.questions.slice(index, index + 100).map((q) => q.messageId),
      })
    const reread = await service.detail(lessonId, { limit: 500 })
    expect(reread.questions.every((q) => q.groupId !== null)).toBe(true)
    expect(reread.nextCursor).toEqual(first.nextCursor)
    const next = await service.detail(lessonId, {
      limit: 500,
      after: JSON.stringify(first.nextCursor),
    })
    expect(next.questions).toHaveLength(5)
    expect(next.questions.every((q) => q.groupId === null && q.videoSecond === null)).toBe(true)
    expect(next.nextCursor).toBeNull()
    expect(next.lesson.open).toBe(5)
    expect(
      await service
        .detail(lessonId, {
          after: JSON.stringify({ ...first.nextCursor, lessonId: randomUUID() }),
        })
        .then(
          () => null,
          (error: unknown) => error,
        ),
    ).toMatchObject({ code: 'LESSON_QUESTION_INPUT_INVALID' })
  })
})
