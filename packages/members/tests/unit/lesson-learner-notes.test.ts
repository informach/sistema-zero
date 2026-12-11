import { describe, expect, test } from 'bun:test'
import { ForbiddenError } from '@sistemazero/core/http'
import { GetGuardianLessonNotesService } from '../../src/application/guardians/get-guardian-lesson-notes.service'
import type { NativeLearningExecutionRequest } from '../../src/application/learning/learning-execution-request'
import type { AuthorizedLearningLesson } from '../../src/application/learning/learning-lesson-authorization'
import { LessonLearnerNotesService } from '../../src/application/learning/lesson-learner-notes.service'
import { InMemoryLessonLearnerNoteRepository } from '../fakes/lesson-learner-notes-in-memory'

// O que a criança conta na aula (11/12/2026): a reflexão do Explorador, a previsão de cada parte e
// o "aprendi" do Construtor, guardados na conta; o responsável lê os recentes.

const PERFIL = '0b6c2f8e-3d4a-4e5b-9c7d-1f2a3b4c5d6e'
const OUTRO = '1b6c2f8e-3d4a-4e5b-9c7d-1f2a3b4c5d6e'
const CONTA = '2b6c2f8e-3d4a-4e5b-9c7d-1f2a3b4c5d6e'
const AULA = '3b6c2f8e-3d4a-4e5b-9c7d-1f2a3b4c5d6e'
const PARTE = '4b6c2f8e-3d4a-4e5b-9c7d-1f2a3b4c5d6e'
const PARTE_DE_FORA = '5b6c2f8e-3d4a-4e5b-9c7d-1f2a3b4c5d6e'

const casa = { actor: {}, storage: {} } as unknown as NativeLearningExecutionRequest
const escola = {
  actor: { kind: 'school_student' },
  storage: {},
  source: {},
} as unknown as NativeLearningExecutionRequest

function scope(
  options: { profileId?: string; adult?: boolean; privileged?: boolean; current?: boolean } = {},
) {
  return {
    context: options.adult
      ? { kind: 'adult_account', accountId: CONTA }
      : {
          kind: 'learner_profile',
          scope: {
            identity: {
              kind: 'learner_profile',
              profileId: options.profileId ?? PERFIL,
              creatorAccountSnapshotId: CONTA,
            },
          },
        },
    lesson: { id: AULA },
    course: {},
    privileged: options.privileged ?? false,
    commerceAccessSource: null,
    assertCurrent() {
      if (options.current === false) throw new Error('janela vencida')
      return 0
    },
  } as unknown as AuthorizedLearningLesson
}

function service(options: Parameters<typeof scope>[0] = {}) {
  const notes = new InMemoryLessonLearnerNoteRepository()
  const actions: string[] = []
  let now = new Date('2026-12-11T12:00:00.000Z')
  const notesService = new LessonLearnerNotesService({
    lessons: {
      async authorizeLesson(_request, lessonId, action) {
        actions.push(`${action}:${lessonId}`)
        return scope(options)
      },
    },
    content: {
      getStructure: async () => ({
        revision: 'r1',
        sections: [{ id: PARTE, title: 'Duas condições' }] as never,
      }),
    },
    notes,
    clock: () => now,
  })
  return {
    notes,
    actions,
    notesService,
    later() {
      now = new Date(now.getTime() + 60_000)
    },
  }
}

describe('a aula grava e lê o que a criança contou, na conta', () => {
  test('a previsão da parte e a reflexão da aula; gravar de novo troca o texto', async () => {
    const { notesService, notes, actions, later } = service()
    const previsao = await notesService.write(casa, AULA, {
      kind: 'previsao',
      sectionId: PARTE,
      text: '  A porta continua fechada.  ',
    })
    expect(previsao.note).toEqual({
      kind: 'previsao',
      sectionId: PARTE,
      text: 'A porta continua fechada.',
      spoken: false,
      updatedAt: '2026-12-11T12:00:00.000Z',
    })
    await notesService.write(casa, AULA, { kind: 'reflexao', text: 'Troquei o 3 por 5.' })
    later()
    await notesService.write(casa, AULA, {
      kind: 'reflexao',
      sectionId: null,
      text: 'Troquei o 3 por 5 e o gato andou mais.',
      spoken: true,
    })
    expect(notes.rows).toHaveLength(2)
    expect(notes.rows.every((row) => row.profileId === PERFIL)).toBe(true)
    const lidas = await notesService.list(casa, AULA)
    expect(lidas.lessonId).toBe(AULA)
    expect(lidas.notes.map((note) => [note.kind, note.text, note.spoken])).toEqual([
      ['reflexao', 'Troquei o 3 por 5 e o gato andou mais.', true],
      ['previsao', 'A porta continua fechada.', false],
    ])
    // Gravar pede a aula liberada para continuar; ler, só para abrir.
    expect(actions).toEqual([
      `continue:${AULA}`,
      `continue:${AULA}`,
      `continue:${AULA}`,
      `read:${AULA}`,
    ])
  })

  test('a previsão precisa da parte, e a parte tem de ser da aula', async () => {
    const { notesService, notes } = service()
    for (const input of [
      { kind: 'previsao', text: 'Sem parte' },
      { kind: 'aprendi', sectionId: PARTE, text: 'Com parte' },
      { kind: 'reflexao', text: '   ' },
      { kind: 'reflexao', text: 'x'.repeat(281) },
      { kind: 'outro', text: 'Tipo que não existe' },
      { kind: 'reflexao', text: 'Campo a mais', profileId: OUTRO },
    ])
      await expect(notesService.write(casa, AULA, input)).rejects.toMatchObject({
        code: 'VALIDATION_ERROR',
      })
    await expect(
      notesService.write(casa, AULA, {
        kind: 'previsao',
        sectionId: PARTE_DE_FORA,
        text: 'Parte de outra aula',
      }),
    ).rejects.toMatchObject({ code: 'LESSON_NOT_FOUND' })
    expect(notes.rows).toEqual([])
  })

  test('o adulto, a prévia da equipe e o tablet da escola não gravam; a leitura vem vazia', async () => {
    for (const options of [{ adult: true }, { privileged: true }]) {
      const { notesService, notes } = service(options)
      await expect(
        notesService.write(casa, AULA, { kind: 'aprendi', text: 'Usar "e".' }),
      ).rejects.toBeInstanceOf(ForbiddenError)
      expect((await notesService.list(casa, AULA)).notes).toEqual([])
      expect(notes.rows).toEqual([])
    }
    const { notesService, actions } = service()
    await expect(
      notesService.write(escola, AULA, { kind: 'aprendi', text: 'Usar "e".' }),
    ).rejects.toBeInstanceOf(ForbiddenError)
    expect(actions).toEqual([])
  })

  test('a janela da autorização vencida não grava', async () => {
    const { notesService, notes } = service({ current: false })
    await expect(
      notesService.write(casa, AULA, { kind: 'aprendi', text: 'Usar "e".' }),
    ).rejects.toThrow('janela vencida')
    expect(notes.rows).toEqual([])
  })
})

describe('o responsável lê os recentes com a guarda atual (read_progress)', () => {
  const actor = {
    userId: 'a1d2e3f4-5b6c-4d7e-8f90-1a2b3c4d5e6f',
    sessionId: 'b1d2e3f4-5b6c-4d7e-8f90-1a2b3c4d5e6f',
  }
  const now = new Date('2026-12-11T15:00:00.000Z')

  function guardian(allowed: boolean, notes: InMemoryLessonLearnerNoteRepository) {
    const requests: unknown[] = []
    return {
      requests,
      reader: new GetGuardianLessonNotesService({
        clock: () => now,
        authority: {
          async authorize(request) {
            requests.push(request)
            return {
              ...request,
              allowed,
              authorizationVersion: allowed ? 1 : null,
              validUntil: new Date(now.getTime() + 1000).toISOString(),
            }
          },
        },
        notes,
      }),
    }
  }

  async function filled() {
    const notes = new InMemoryLessonLearnerNoteRepository((_lessonId, sectionId) => ({
      lessonTitle: 'A chave e a porta',
      courseTitle: 'Construtor de Jogos',
      sectionTitle: sectionId ? 'Duas condições' : null,
    }))
    await notes.upsert({
      profileId: PERFIL,
      lessonId: AULA,
      sectionId: PARTE,
      kind: 'previsao',
      text: 'A porta abre.',
      spoken: false,
      now: new Date('2026-12-10T10:00:00.000Z'),
    })
    await notes.upsert({
      profileId: PERFIL,
      lessonId: AULA,
      sectionId: null,
      kind: 'aprendi',
      text: 'Usar "e" quando as duas coisas precisam valer.',
      spoken: true,
      now: new Date('2026-12-11T10:00:00.000Z'),
    })
    await notes.upsert({
      profileId: OUTRO,
      lessonId: AULA,
      sectionId: null,
      kind: 'aprendi',
      text: 'Do irmão',
      spoken: false,
      now: new Date('2026-12-11T11:00:00.000Z'),
    })
    return notes
  }

  test('com a guarda: a aula, o curso, a parte, o tipo e o texto, do mais novo ao mais velho', async () => {
    const { reader, requests } = guardian(true, await filled())
    expect(await reader.execute(actor, PERFIL)).toEqual({
      profileId: PERFIL,
      notes: [
        {
          lessonId: AULA,
          lessonTitle: 'A chave e a porta',
          courseTitle: 'Construtor de Jogos',
          sectionTitle: null,
          kind: 'aprendi',
          text: 'Usar "e" quando as duas coisas precisam valer.',
          spoken: true,
          updatedAt: '2026-12-11T10:00:00.000Z',
        },
        {
          lessonId: AULA,
          lessonTitle: 'A chave e a porta',
          courseTitle: 'Construtor de Jogos',
          sectionTitle: 'Duas condições',
          kind: 'previsao',
          text: 'A porta abre.',
          spoken: false,
          updatedAt: '2026-12-10T10:00:00.000Z',
        },
      ],
    })
    expect(requests).toEqual([{ actor, profileId: PERFIL, permission: 'read_progress' }])
  })

  test('sem a guarda, o perfil não aparece; sem o Auth, indisponível', async () => {
    const { reader } = guardian(false, await filled())
    await expect(reader.execute(actor, PERFIL)).rejects.toMatchObject({
      code: 'CONTENT_NOT_FOUND',
    })
    const semAuth = new GetGuardianLessonNotesService({
      clock: () => now,
      authority: undefined,
      notes: await filled(),
    })
    await expect(semAuth.execute(actor, PERFIL)).rejects.toBeInstanceOf(Error)
  })
})
