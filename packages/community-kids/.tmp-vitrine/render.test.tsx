import { mock, test } from 'bun:test'
import { mkdirSync, writeFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { CATALOG, JOGOS, VIEW } from './dados'

const OUT = process.env.VITRINE_OUT as string
mock.module('server-only', () => ({}))
mock.module('next/navigation', () => ({
  notFound: () => { throw new Error('not-found') },
  redirect: (p: string) => { throw new Error(`redirect:${p}`) },
  useRouter: () => ({ refresh() {}, push() {}, replace() {}, prefetch() {} }),
  usePathname: () => '/trilhas',
  useSearchParams: () => new URLSearchParams(),
}))
mock.module('@/server/session', () => ({ getSession: async () => ({ id: 'k', firstName: 'Raio', activeProfile: { name: 'Raio Azul' } }) }))
mock.module('@/server/members', () => ({
  bandTracksReadonly: async () => VIEW,
  ageBandsReadonly: async () => CATALOG,
  bandTrackReadonly: async (id: string) => [...VIEW.official, ...VIEW.review].find((t) => t.id === id) ?? 'not-found',
}))
const pagina = (titulo: string, corpo: string) =>
  `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><link rel="stylesheet" href="kids.css"><title>${titulo}</title></head><body class="bg-background text-foreground"><main style="max-width:1180px;margin:0 auto">${corpo}</main></body></html>`

test('vitrine', async () => {
  mkdirSync(OUT, { recursive: true })
  const trilhas = (await import('../src/app/(app)/trilhas/page')).default
  writeFileSync(`${OUT}/trilhas.html`, pagina('Trilhas', renderToStaticMarkup(await trilhas())))
  const trilha = (await import('../src/app/(app)/trilhas/[id]/page')).default
  writeFileSync(`${OUT}/trilha.html`, pagina('Trilha', renderToStaticMarkup(await trilha({ params: Promise.resolve({ id: JOGOS.id }) }))))
  const desafio = (await import('../src/app/(app)/trilhas/desafio/page')).default
  writeFileSync(`${OUT}/desafio.html`, pagina('Desafio', renderToStaticMarkup(await desafio({ searchParams: Promise.resolve({}) }))))
})
