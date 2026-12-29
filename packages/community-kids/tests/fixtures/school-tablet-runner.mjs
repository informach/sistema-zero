import assert from 'node:assert/strict'
import { join } from 'node:path'
import { runKidsComponentBrowser } from './kids-component-browser.mjs'

/**
 * Lote K: o executor comum das provas de navegador do tablet da escola (`tests/escola-*-browser.mjs`
 * e `tests/atividades-browser.mjs`). A tela real (`school-tablet-browser.tsx`), o CSS e as fontes do
 * Kids e um BFF falso do `/api/escola/*`. Captura a 1440, 1024, 768 e 390 px, sem rolagem lateral.
 */
export const ATIVIDADE = 'a1a1a1a1-a1a1-4a1a-8a1a-a1a1a1a1a1a1'
export const BIBLIOTECA = 'a2a2a2a2-a2a2-4a2a-8a2a-a2a2a2a2a2a2'
export const AULA = 'b1b1b1b1-b1b1-4b1b-8b1b-b1b1b1b1b1b1'
export const SESSAO = '33333333-aaaa-4333-8333-333333333333'
/**
 * C2: a aula do fixture, como o Members a devolve ao player (a mesma do `school-tablet-browser`).
 * Sem partes de autor: o player monta duas partes, o texto e "Faça o quiz" (com o "Começar!").
 * @type {import('../../src/lib/types').LessonDetailView}
 */
export const LESSON = {
  id: AULA,
  slug: AULA,
  title: 'A luz do farol',
  courseSlug: 'a-chave-do-farol',
  moduleId: 'unidade',
  estimatedMinutes: 40,
  completed: false,
  positionSeconds: null,
  attachments: [],
  blocks: [
    {
      id: 'b1',
      kind: 'rich_text',
      sortOrder: 1,
      content: { kind: 'rich_text', markdown: 'O farol acende quando a chave está com você.' },
    },
    {
      id: 'q1',
      kind: 'quiz',
      sortOrder: 2,
      blockRevision: 'a'.repeat(32),
      content: {
        kind: 'quiz',
        passingScore: 100,
        questions: [
          {
            id: 'p1',
            prompt: 'Quando o farol acende?',
            choices: [
              { id: 'com', label: 'Com a chave' },
              { id: 'sem', label: 'Sem a chave' },
            ],
          },
        ],
      },
    },
  ],
}

async function bodyOf(request) {
  let raw = ''
  for await (const chunk of request) raw += chunk
  return raw ? JSON.parse(raw) : null
}

/** O BFF falso de sempre; `overrides(path, method, body, search)` pode responder antes. */
export function schoolTabletApi(posts, overrides = () => null) {
  return async (request, url, send) => {
    const body = request.method === 'GET' ? null : await bodyOf(request)
    posts.push({
      method: request.method,
      path: url.pathname,
      body,
      session: request.headers['x-sz-session'] ?? null,
    })
    // C4: a busca vai junto (o mural lê `?visao=`).
    const custom = overrides(url.pathname, request.method, body, url.searchParams)
    if (custom) return send(custom.body, custom.status ?? 200)
    if (url.pathname === '/api/escola/tablet')
      return send(
        { device: { label: 'Tablet 07', location: null, institutionName: 'Escola Ipê Amarelo' } },
        201,
      )
    if (url.pathname === '/api/escola/cracha')
      return send({
        badge: {
          nickname: 'Raio Azul',
          className: '5º ano B',
          institutionName: 'Escola Ipê Amarelo',
        },
      })
    if (url.pathname === '/api/escola/entrar')
      return send({ profile: { nickname: 'Raio Azul' }, session: { sessionId: SESSAO } })
    if (url.pathname === '/api/escola/sair') return send({ ok: true, revoked: true })
    if (url.pathname === '/api/escola/sessao/renovar')
      return send({ session: { sessionId: SESSAO } })
    if (url.pathname.endsWith('/abrir')) return send({ error: { code: 'NOT_IN_FIXTURE' } }, 404)
    if (url.pathname.endsWith('/ajuda')) return send({ id: 'm-ajuda', kind: 'ajuda' }, 201)
    if (url.pathname.endsWith('/tentativa'))
      return send({ attempt: { attemptId: 't1', state: 'created', created: true } }, 201)
    if (url.pathname.endsWith('/recados') && request.method === 'GET')
      return send({
        activityId: ATIVIDADE,
        enrollmentId: 'e1',
        studentName: 'Raio',
        nextCursor: null,
        messages: [
          {
            id: 'm2',
            author: 'professor',
            kind: 'recado',
            authorName: 'Paula',
            body: 'Boa pergunta! O que o jogo precisa esquecer quando recomeça? Testa sem a chave e me conta.',
            createdAt: '2027-03-09T14:02:00.000Z',
            readAt: null,
          },
          {
            id: 'm1',
            author: 'aluno',
            kind: 'recado',
            authorName: 'Raio',
            body: 'Professora, o farol acende, mas não apaga quando eu começo de novo.',
            createdAt: '2027-03-09T13:38:00.000Z',
            readAt: '2027-03-09T13:50:00.000Z',
          },
        ],
      })
    if (url.pathname.endsWith('/recados'))
      return send(
        {
          id: 'm3',
          author: 'aluno',
          kind: 'recado',
          authorName: 'Raio',
          body: body?.body ?? '',
          createdAt: '2027-03-09T15:00:00.000Z',
          readAt: null,
        },
        201,
      )
    // C2: o player comum do tablet (`/api/escola/membros/*`).
    if (url.pathname === `/api/escola/membros/courses/a-chave-do-farol/lessons/${AULA}`)
      return send(LESSON)
    if (url.pathname.startsWith('/api/escola/membros/') && url.pathname.endsWith('/navigation'))
      return send({ sectionId: null })
    if (url.pathname.startsWith('/api/escola/membros/') && url.pathname.endsWith('/quiz-attempts'))
      return send({
        score: 100,
        passed: true,
        passingScore: 100,
        attemptsCount: 1,
        retryAvailableAt: null,
        questions: [
          { questionId: 'p1', correct: true, correctChoiceIds: ['com'], explanation: null },
        ],
        gamification: null,
      })
    if (url.pathname === `/api/escola/membros/lessons/${AULA}/complete`)
      return send({ completedLessons: 3, totalLessons: 5, percent: 60, lastCompletedAt: null })
    return send({ error: { code: 'SERVICE_UNAVAILABLE' } }, 503)
  }
}

export async function captureWidths(page, artifacts, assertFonts, name) {
  for (const width of [1440, 1024, 768, 390]) {
    await page.setViewportSize({ width, height: 1000 })
    await assertFonts()
    // A tela se rearruma logo depois de a janela mudar: só o que sobra depois disso é defeito.
    await page
      .waitForFunction(() => document.documentElement.scrollWidth <= innerWidth, undefined, {
        timeout: 3000,
      })
      .catch((error) => {
        if (error.name !== 'TimeoutError') throw error
      })
    // A rolagem pode vir de texto ou pseudoelementos, mesmo sem uma caixa fora da janela.
    const sobra = await page.evaluate(() => {
      const pixels = document.documentElement.scrollWidth - innerWidth
      if (pixels <= 0) return null
      const partes = [...document.querySelectorAll('body *')]
        .filter((parte) => parte.getBoundingClientRect().right > innerWidth)
        .slice(0, 8)
        .map((parte) => `${parte.tagName} ${parte.getAttribute('class') ?? ''}`.slice(0, 120))
      return { pixels, partes }
    })
    assert.equal(sobra, null, `rolagem lateral em ${name} com ${width}px: ${JSON.stringify(sobra)}`)
    await page.screenshot({
      path: join(artifacts, `${name}-${width}.png`),
      fullPage: true,
      animations: 'disabled',
    })
  }
}

export function runSchoolTabletBrowser({ artifacts, overrides }, verify) {
  const posts = []
  return runKidsComponentBrowser(
    {
      entry: 'tests/fixtures/school-tablet-browser.tsx',
      artifacts,
      sessionId: SESSAO,
      api: schoolTabletApi(posts, overrides),
    },
    (context) => verify({ ...context, posts }),
  )
}
