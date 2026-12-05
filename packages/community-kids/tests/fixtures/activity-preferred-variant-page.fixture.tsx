import { expect, mock, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'

mock.module('server-only', () => ({}))
mock.module('next/navigation', () => ({
  notFound() {
    throw new Error('not-found')
  },
  redirect(path: string) {
    throw new Error(`redirect:${path}`)
  },
  useRouter: () => ({ push() {}, refresh() {} }),
}))
let authenticated = true
mock.module('@/server/session', () => ({
  getSession: async () => (authenticated ? { id: 'kid-subject' } : null),
}))
mock.module('../../src/app/(app)/bibliotecas/atividade/[activityId]/activity-sheet', () => ({
  ActivitySheet: (props: { subjectKey: string; initialVariantId: string | null }) => (
    <div
      data-subject={props.subjectKey}
      data-preferred-variant={props.initialVariantId ?? 'none'}
    />
  ),
}))
const { default: Page } = await import(
  '../../src/app/(app)/bibliotecas/atividade/[activityId]/page'
)
const activityId = '82000000-0000-4000-8000-000000000001',
  revisionId = '82000000-0000-4000-8000-000000000002',
  libraryId = '82000000-0000-4000-8000-000000000003',
  variantId = '82000000-0000-4000-8000-000000000004'
const page = (variante?: string) =>
  Page({
    params: Promise.resolve({ activityId }),
    searchParams: Promise.resolve({
      revisao: revisionId,
      biblioteca: libraryId,
      ...(variante !== undefined ? { variante } : {}),
    }),
  })
test('SSR real transporta preferência válida ou ausência, sem autoridade/material no navegador', async () => {
  const html = renderToStaticMarkup(await page(variantId))
  expect(html).toContain('data-subject="kid-subject"')
  expect(html).toContain(`data-preferred-variant="${variantId}"`)
  expect(renderToStaticMarkup(await page())).toContain('data-preferred-variant="none"')
})
test('preferência inválida e ausência de sessão não abrem ficha', async () => {
  expect(
    await page('not-a-variant').then(
      () => null,
      (e: Error) => e.message,
    ),
  ).toBe('not-found')
  authenticated = false
  try {
    expect(
      await page(variantId).then(
        () => null,
        (e: Error) => e.message,
      ),
    ).toBe('redirect:/login')
  } finally {
    authenticated = true
  }
})
