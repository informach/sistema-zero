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

async function bodyOf(request) {
  let raw = ''
  for await (const chunk of request) raw += chunk
  return raw ? JSON.parse(raw) : null
}

/** O BFF falso de sempre; `overrides(path, method)` pode responder antes. */
export function schoolTabletApi(posts, overrides = () => null) {
  return async (request, url, send) => {
    const body = request.method === 'GET' ? null : await bodyOf(request)
    posts.push({
      method: request.method,
      path: url.pathname,
      body,
      session: request.headers['x-sz-session'] ?? null,
    })
    const custom = overrides(url.pathname, request.method, body)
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
    if (url.pathname.endsWith('/posicao')) return send({ positionSeconds: 1 })
    if (url.pathname.endsWith('/concluir')) return send({ completedAt: '2027-03-09T15:00:00.000Z' })
    return send({ error: { code: 'SERVICE_UNAVAILABLE' } }, 503)
  }
}

export async function captureWidths(page, artifacts, assertFonts, name) {
  for (const width of [1440, 1024, 768, 390]) {
    await page.setViewportSize({ width, height: 1000 })
    await assertFonts()
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      true,
      `rolagem lateral em ${name} com ${width}px`,
    )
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
