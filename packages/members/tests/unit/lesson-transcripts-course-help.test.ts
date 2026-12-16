import { describe, expect, test } from 'bun:test'
import { CourseHelpService } from '../../src/application/learning/course-help.service'
import type { LearningCourseRequest } from '../../src/application/learning/learning-course-authorization'
import {
  LessonTranscriptsService,
  preferredCaption,
} from '../../src/application/learning/lesson-transcripts.service'
import {
  captionUrlAllowed,
  HttpLessonCaptionsReader,
  isPrivateAddress,
  LESSON_CAPTION_MAX_BYTES,
} from '../../src/infrastructure/gateways/lesson-captions-http.reader'

const LESSON = '11111111-1111-4111-8111-111111111111'
const VIDEO_A = '22222222-2222-4222-8222-222222222222'
const VIDEO_B = '33333333-3333-4333-8333-333333333333'
const VIDEO_C = '44444444-4444-4444-8444-444444444444'
const USER = '55555555-5555-4555-8555-555555555555'
const COURSE = '66666666-6666-4666-8666-666666666666'
const THREAD = '77777777-7777-4777-8777-777777777777'
const REQUEST_ID = '88888888-8888-4888-8888-888888888888'

const VTT = 'WEBVTT\n\n00:01.000 --> 00:02.000\nOlá, <b>família</b>.\n'

describe('transcrição da aula: o serviço (Mesa da família, lote 4)', () => {
  test('usa a mesma leitura da aula e só os vídeos com legenda, português primeiro', async () => {
    const opened: unknown[] = []
    const asked: string[] = []
    const service = new LessonTranscriptsService({
      execution: {
        async open(...args: unknown[]) {
          opened.push(args.slice(1))
          return {
            blocks: [
              {
                id: VIDEO_A,
                kind: 'video',
                sortOrder: 0,
                content: {
                  captions: [
                    { lang: 'en', url: 'https://cdn.exemplo.com.br/a-en.vtt' },
                    { lang: 'pt-br', url: 'https://cdn.exemplo.com.br/a-pt.vtt' },
                  ],
                },
              },
              { id: VIDEO_B, kind: 'video', sortOrder: 1, content: { src: 'x' } },
              { id: 'texto', kind: 'rich_text', sortOrder: 2, content: {} },
              {
                id: VIDEO_C,
                kind: 'video',
                sortOrder: 3,
                content: { captions: [{ lang: 'pt', url: 'https://cdn.exemplo.com.br/fora.vtt' }] },
              },
            ],
          } as never
        },
      },
      captions: {
        async paragraphs(url) {
          asked.push(url)
          return url.endsWith('a-pt.vtt') ? ['Olá, família.'] : null
        },
      },
    })
    const result = await service.read({} as never, 'curso', LESSON, 'adult')
    expect(opened).toEqual([['curso', LESSON, 'adult']])
    expect(asked.sort()).toEqual([
      'https://cdn.exemplo.com.br/a-pt.vtt',
      'https://cdn.exemplo.com.br/fora.vtt',
    ])
    expect(result).toEqual({
      lessonId: LESSON,
      transcripts: [{ blockId: VIDEO_A, lang: 'pt-br', paragraphs: ['Olá, família.'] }],
    })
  })

  test('aula sem vídeo com legenda devolve lista vazia; o erro de acesso sobe', async () => {
    const empty = new LessonTranscriptsService({
      execution: { open: async () => ({ blocks: [] }) as never },
      captions: { paragraphs: async () => ['nunca'] },
    })
    expect(await empty.read({} as never, 'c', LESSON)).toEqual({
      lessonId: LESSON,
      transcripts: [],
    })
    const denied = new LessonTranscriptsService({
      execution: {
        open: async () => {
          throw new Error('sem acesso')
        },
      },
      captions: { paragraphs: async () => ['nunca'] },
    })
    await expect(denied.read({} as never, 'c', LESSON)).rejects.toThrow('sem acesso')
  })

  test('preferredCaption ignora legenda torta', () => {
    expect(preferredCaption(null)).toBeNull()
    expect(preferredCaption({ captions: [{ lang: '', url: 'x' }] })).toBeNull()
    expect(preferredCaption({ captions: [{ lang: 'es', url: 'u' }] })).toEqual({
      lang: 'es',
      url: 'u',
    })
  })
})

describe('transcrição da aula: a leitura da legenda', () => {
  const publicResolve = async () => ['104.18.2.3']
  const vttResponse = (body: string, init: ResponseInit = {}) =>
    new Response(body, { status: 200, headers: { 'content-type': 'text/vtt' }, ...init })

  test('a régua do endereço', () => {
    expect(
      captionUrlAllowed('https://cdn.sistemazero.com.br/admin/captions/1-pt.vtt'),
    ).not.toBeNull()
    for (const bad of [
      'http://cdn.sistemazero.com.br/a.vtt',
      'https://127.0.0.1/a.vtt',
      'https://[::1]/a.vtt',
      'https://localhost/a.vtt',
      'https://members.railway.internal/a.vtt',
      'https://intranet/a.vtt',
      'https://cdn.exemplo.com:8443/a.vtt',
      'https://user:senha@cdn.exemplo.com/a.vtt',
      'nao é url',
    ])
      expect(captionUrlAllowed(bad)).toBeNull()
    expect(isPrivateAddress('10.0.0.4')).toBe(true)
    expect(isPrivateAddress('169.254.169.254')).toBe(true)
    expect(isPrivateAddress('::ffff:192.168.0.1')).toBe(true)
    expect(isPrivateAddress('fd00::1')).toBe(true)
    expect(isPrivateAddress('104.18.2.3')).toBe(false)
    expect(isPrivateAddress('2606:4700::1')).toBe(false)
  })

  test('busca sem seguir redirecionamento, limpa o texto e guarda em memória', async () => {
    const calls: RequestInit[] = []
    let now = 0
    const reader = new HttpLessonCaptionsReader({
      resolve: publicResolve,
      clock: () => new Date(now),
      fetch: (async (_url: string | URL | Request, init?: RequestInit) => {
        calls.push(init ?? {})
        return vttResponse(VTT)
      }) as typeof fetch,
    })
    const url = 'https://cdn.exemplo.com.br/a.vtt'
    expect(await reader.paragraphs(url)).toEqual(['Olá, família.'])
    expect(await reader.paragraphs(url)).toEqual(['Olá, família.'])
    expect(calls.length).toBe(1)
    expect(calls[0]?.redirect).toBe('manual')
    now = 11 * 60 * 1000
    await reader.paragraphs(url)
    expect(calls.length).toBe(2)
  })

  test('recusa nome que resolve para rede local, redirecionamento, erro e arquivo grande', async () => {
    let fetched = 0
    const privateReader = new HttpLessonCaptionsReader({
      resolve: async () => ['10.1.2.3'],
      fetch: (async () => {
        fetched += 1
        return vttResponse(VTT)
      }) as unknown as typeof fetch,
    })
    expect(await privateReader.paragraphs('https://cdn.exemplo.com.br/a.vtt')).toBeNull()
    expect(fetched).toBe(0)

    const redirect = new HttpLessonCaptionsReader({
      resolve: publicResolve,
      fetch: (async () =>
        new Response(null, {
          status: 302,
          headers: { location: 'http://10.0.0.1/' },
        })) as unknown as typeof fetch,
    })
    expect(await redirect.paragraphs('https://cdn.exemplo.com.br/b.vtt')).toBeNull()

    const big = new HttpLessonCaptionsReader({
      resolve: publicResolve,
      fetch: (async () =>
        vttResponse(`WEBVTT\n\n00:01.000 --> 00:02.000\n${'a'.repeat(LESSON_CAPTION_MAX_BYTES)}`, {
          headers: {},
        })) as unknown as typeof fetch,
    })
    expect(await big.paragraphs('https://cdn.exemplo.com.br/c.vtt')).toBeNull()

    const failing = new HttpLessonCaptionsReader({
      resolve: publicResolve,
      fetch: (async () => {
        throw new Error('fora do ar')
      }) as unknown as typeof fetch,
    })
    expect(await failing.paragraphs('https://cdn.exemplo.com.br/d.vtt')).toBeNull()
  })
})

function courseRequest(privileged = false): LearningCourseRequest {
  return { actor: { userId: USER, privileged } } as unknown as LearningCourseRequest
}

function courseScope(overrides: Record<string, unknown> = {}) {
  return {
    mode: 'study',
    context: { kind: 'adult_account', accountId: USER },
    course: { id: COURSE, slug: 'curso', title: 'Criar jogos em família', audience: 'adult' },
    assertCurrent: () => 0,
    ...overrides,
  }
}

describe('dúvida sobre o curso: o serviço (Mesa da família, lote 4)', () => {
  test('vai a Recados como conversa geral do curso, com o título do curso', async () => {
    const posts: unknown[][] = []
    const service = new CourseHelpService({
      authorization: { course: async () => courseScope() as never },
      conversations: {
        async post(...args: unknown[]) {
          posts.push(args)
          return { conversationId: THREAD } as never
        },
      },
      id: () => '99999999-9999-4999-8999-999999999999',
    })
    expect(
      await service.ask(courseRequest(), 'curso', { body: '  Travei no módulo 2 ', spoken: true }),
    ).toEqual({ threadId: THREAD })
    expect(posts.length).toBe(1)
    const [context, scope, command, metadata] = posts[0] ?? []
    expect(context).toEqual({ kind: 'adult_account', accountId: USER })
    expect(scope).toEqual({ audience: 'adult', scopeKey: 'profile' })
    expect(command).toEqual({
      id: '99999999-9999-4999-8999-999999999999',
      target: { kind: 'context', contextType: 'general', contextRef: null },
      body: 'Travei no módulo 2',
      spoken: true,
      authorName: null,
      helpContext: null,
    })
    expect(metadata).toEqual({ courseId: COURSE, lessonId: null, title: 'Criar jogos em família' })
  })

  test('com requestId, o id da mensagem é o mesmo a cada tentativa', async () => {
    const ids: string[] = []
    const service = new CourseHelpService({
      authorization: { course: async () => courseScope() as never },
      conversations: {
        async post(_c: unknown, _s: unknown, command: { id: string }) {
          ids.push(command.id)
          return { conversationId: THREAD } as never
        },
      },
    })
    await service.ask(courseRequest(), 'curso', { body: 'Oi', requestId: REQUEST_ID })
    await service.ask(courseRequest(), 'curso', { body: 'Oi', requestId: REQUEST_ID })
    expect(ids[0]).toBe(ids[1])
    expect(ids[0]).not.toBe(REQUEST_ID)
  })

  test('recusa a prévia da equipe, a criança e o texto vazio, sem gravar', async () => {
    let posted = 0
    const make = (scope: Record<string, unknown>) =>
      new CourseHelpService({
        authorization: { course: async () => courseScope(scope) as never },
        conversations: {
          async post() {
            posted += 1
            return { conversationId: THREAD } as never
          },
        },
      })
    await expect(make({}).ask(courseRequest(true), 'curso', { body: 'Oi' })).rejects.toThrow()
    await expect(
      make({ mode: 'content_preview', context: null }).ask(courseRequest(), 'curso', {
        body: 'Oi',
      }),
    ).rejects.toThrow()
    await expect(
      make({ context: { kind: 'learner_profile' } }).ask(courseRequest(), 'curso', {
        body: 'Oi',
      }),
    ).rejects.toThrow('Preciso de ajuda')
    await expect(make({}).ask(courseRequest(), 'curso', { body: '   ' })).rejects.toThrow()
    expect(posted).toBe(0)
  })
})
