import { describe, expect, test } from 'bun:test'
import {
  COURSE_HELP_BODY_MAX,
  CourseHelpReceiptSchema,
  CourseHelpRequestSchema,
} from '../src/learning/course-help'
import {
  LessonTranscriptsSchema,
  vttToTranscriptParagraphs,
} from '../src/learning/lesson-transcripts'

const LESSON = '11111111-1111-4111-8111-111111111111'
const BLOCK = '22222222-2222-4222-8222-222222222222'

describe('Mesa da família, lote 4: transcrição da aula', () => {
  test('tira cabeçalho, tempos, ids, notas e marcação', () => {
    const vtt = [
      'WEBVTT',
      'Kind: captions',
      '',
      'NOTE comentário da equipe',
      '',
      'STYLE',
      '::cue { color: red }',
      '',
      '1',
      '00:00:01.000 --> 00:00:02.500 align:start',
      '<v Ana>Olá, <b>pessoal</b>!</v>',
      '',
      '2',
      '00:00:02.600 --> 00:00:04.000',
      'Vamos &amp; começar.',
    ].join('\n')
    expect(vttToTranscriptParagraphs(vtt)).toEqual(['Olá, pessoal! Vamos & começar.'])
  })

  test('pausa longa abre parágrafo e a legenda repetida entra uma vez', () => {
    const vtt = [
      'WEBVTT',
      '',
      '00:01.000 --> 00:02.000',
      'Primeira frase.',
      '',
      '00:02.000 --> 00:03.000',
      'Primeira frase.',
      '',
      '00:07.000 --> 00:08.000',
      'Depois da pausa.',
    ].join('\r\n')
    expect(vttToTranscriptParagraphs(vtt)).toEqual(['Primeira frase.', 'Depois da pausa.'])
  })

  test('texto longo fecha no fim de frase e nunca passa do teto', () => {
    const cues: string[] = ['WEBVTT', '']
    for (let i = 0; i < 80; i += 1) {
      const start = i * 2
      cues.push(
        `00:${String(Math.floor(start / 60)).padStart(2, '0')}:${String(start % 60).padStart(2, '0')}.000 --> 00:${String(Math.floor((start + 2) / 60)).padStart(2, '0')}:${String((start + 2) % 60).padStart(2, '0')}.000`,
        `Esta é a frase número ${i} da aula sobre jogos.`,
        '',
      )
    }
    const paragraphs = vttToTranscriptParagraphs(cues.join('\n'))
    expect(paragraphs.length).toBeGreaterThan(1)
    for (const paragraph of paragraphs) {
      expect(paragraph.length <= 1_200).toBe(true)
      expect(paragraph.endsWith('.')).toBe(true)
    }
    expect(paragraphs.join(' ')).toContain('frase número 79')
  })

  test('legenda vazia não tem transcrição', () => {
    expect(vttToTranscriptParagraphs('WEBVTT\n\n')).toEqual([])
    expect(vttToTranscriptParagraphs('')).toEqual([])
  })

  test('o contrato aceita lista vazia e recusa vídeo repetido ou campo a mais', () => {
    expect(LessonTranscriptsSchema.safeParse({ lessonId: LESSON, transcripts: [] }).success).toBe(
      true,
    )
    const item = { blockId: BLOCK, lang: 'pt-br', paragraphs: ['Olá.'] }
    expect(
      LessonTranscriptsSchema.safeParse({ lessonId: LESSON, transcripts: [item] }).success,
    ).toBe(true)
    expect(
      LessonTranscriptsSchema.safeParse({ lessonId: LESSON, transcripts: [item, item] }).success,
    ).toBe(false)
    expect(
      LessonTranscriptsSchema.safeParse({
        lessonId: LESSON,
        transcripts: [{ ...item, url: 'https://x' }],
      }).success,
    ).toBe(false)
    expect(
      LessonTranscriptsSchema.safeParse({
        lessonId: LESSON,
        transcripts: [{ ...item, paragraphs: [] }],
      }).success,
    ).toBe(false)
  })
})

describe('Mesa da família, lote 4: dúvida sobre o curso', () => {
  test('apara o texto e aceita os opcionais', () => {
    expect(CourseHelpRequestSchema.parse({ body: '  Travei no módulo 2  ' })).toEqual({
      body: 'Travei no módulo 2',
    })
    expect(
      CourseHelpRequestSchema.parse({
        body: 'Oi',
        requestId: '33333333-3333-4333-8333-333333333333',
        spoken: true,
      }),
    ).toEqual({ body: 'Oi', requestId: '33333333-3333-4333-8333-333333333333', spoken: true })
  })

  test('recusa vazio, longo demais, campo a mais e parte da aula', () => {
    expect(CourseHelpRequestSchema.safeParse({ body: '   ' }).success).toBe(false)
    expect(
      CourseHelpRequestSchema.safeParse({ body: 'a'.repeat(COURSE_HELP_BODY_MAX + 1) }).success,
    ).toBe(false)
    expect(CourseHelpRequestSchema.safeParse({ body: 'Oi', sectionId: BLOCK }).success).toBe(false)
    expect(CourseHelpRequestSchema.safeParse({ body: 'Oi', requestId: 'x' }).success).toBe(false)
  })

  test('o recibo é só a conversa', () => {
    expect(CourseHelpReceiptSchema.safeParse({ threadId: BLOCK }).success).toBe(true)
    expect(CourseHelpReceiptSchema.safeParse({ threadId: BLOCK, title: 'x' }).success).toBe(false)
  })
})
