import { expect, test } from 'bun:test'
import { entradaDoMapa, linksDoMapa } from '../src/server/scripts-do-mapa'

const id = '11111111-2222-4333-8444-555555555555'
const edicao = 'b'.repeat(40)
const pagina = '/(app)/bibliotecas/[libraryId]/page'
const carregador = 'static/chunks/turbopack-abc.js'
const build = JSON.stringify({
  rootMainFiles: [carregador],
  polyfillFiles: ['static/chunks/antigo.js'],
})
function manifesto(arquivo = 'static/chunks/app_1.js') {
  const dados = {
    entryJSFiles: {
      '[project]/src/app/layout': [carregador],
      ['[project]/src/app' + pagina]: [carregador, arquivo],
      '[project]/src/app/(app)/estudio/page': ['static/chunks/editor.js'],
    },
    clientModules: { outro: { chunks: ['static/chunks/outra-faixa.js'] } },
  }
  return `globalThis.__RSC_MANIFEST = globalThis.__RSC_MANIFEST || {};
globalThis.__RSC_MANIFEST["${pagina}"] = ${JSON.stringify(dados)};`
}
test('só a navegação de documento para as duas entradas recebe prioridade', () => {
  const h = new Headers({ 'sec-fetch-dest': 'document', 'sec-fetch-mode': 'navigate' })
  const url = '/bibliotecas/' + id
  expect(entradaDoMapa(url, h)).toBe('direta')
  expect(entradaDoMapa('/trilhas/' + id + '/biblioteca/' + id, h)).toBe('trilha')
  for (const p of [url + '/avaliacoes', '/bibliotecas', '/api/bibliotecas/' + id, '/trilhas/' + id])
    expect(entradaDoMapa(p, h)).toBeUndefined()
  h.set('purpose', 'prefetch')
  expect(entradaDoMapa(url, h)).toBeUndefined()
  h.delete('purpose')
  h.set('rsc', '1')
  expect(entradaDoMapa(url, h)).toBeUndefined()
})
test('a edição do HTML só antecipa o carregador, layouts e página, sem repetição', () => {
  expect(linksDoMapa(build, manifesto(), edicao, 'direta')).toBe(
    [carregador, 'static/chunks/app_1.js']
      .map((f) => `</_next/${f}?dpl=${edicao}>; rel=preload; as=script; fetchpriority=high`)
      .join(', '),
  )
  expect(linksDoMapa(build, manifesto(), edicao, 'trilha')).toBeUndefined()
  expect(linksDoMapa(build, manifesto(), '', 'direta')).toBeUndefined()
  for (const f of [
    'static/chunks/../a.js',
    'static/chunks/a.js?b',
    'https://example.com/a.js',
    'static/chunks/a.js\r\n',
  ])
    expect(linksDoMapa(build, manifesto(f), edicao, 'direta')).toBeUndefined()
})
