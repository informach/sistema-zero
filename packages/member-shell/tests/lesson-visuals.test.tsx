import { expect, test } from 'bun:test'
import { CENA_DRAWER_COLOURS as CORES } from '@sistemazero/core/cena-art/drawers'
import { renderToStaticMarkup } from 'react-dom/server'
import { CENA_DRAWERS } from '../../studio/src/official-extensions/cena-viva/catalog'
import { figurasDaCenaViva } from '../src/lib/figuras-cena-viva'
import { renderMarkdown, renderUgcMarkdown, stripImageMarkdown } from '../src/lib/markdown'
import { GET } from '../src/server/lesson-visuals'

test('reviewed lesson illustrations render with alt text, but UGC cannot embed them', async () => {
  const source = '![Dois saltos](/api/lesson-visuals/dino-impulso-v1.svg)'
  expect(renderToStaticMarkup(renderMarkdown(source))).toContain('alt="Dois saltos"')
  expect(renderToStaticMarkup(renderUgcMarkdown(source))).not.toContain('<img')
  expect(stripImageMarkdown(source)).toBe('Dois saltos')
  expect(renderToStaticMarkup(renderMarkdown('![x](//external.invalid/pixel)'))).not.toContain(
    '<img',
  )
  expect(
    renderToStaticMarkup(renderMarkdown('![x](/api/lesson-visuals/../../private.svg)')),
  ).not.toContain('<img')
  const response = await GET(new Request('http://localhost'), {
    params: Promise.resolve({ name: 'dino-impulso-v1.svg' }),
  })
  expect(response.status).toBe(200)
  expect(response.headers.get('content-type')).toContain('image/svg+xml')
  expect(
    (
      await GET(new Request('http://localhost'), {
        params: Promise.resolve({ name: '../../private.svg' }),
      })
    ).status,
  ).toBe(404)
})

test('as figuras do quiz ilustrado são servidas, leves e com movimento que respeita o aparelho', async () => {
  const figuras = figurasDaCenaViva()
  expect(new Set(figuras.map(([nome]) => nome)).size).toBe(figuras.length)
  for (const [name, svg] of figuras) {
    const response = await GET(new Request('http://localhost'), {
      params: Promise.resolve({ name }),
    })
    expect(response.status).toBe(200)
    expect(await response.text()).toBe(svg)
    expect(svg.length).toBeLessThan(12_000)
    if (name.includes('-roda-')) expect(svg).toContain('prefers-reduced-motion')
  }
})

test('os blocos desenhados no quiz têm a cor das gavetas do Estúdio', () => {
  expect(CORES).toEqual(
    Object.fromEntries(CENA_DRAWERS.map(({ id, colour }) => [id, colour])) as typeof CORES,
  )
})
