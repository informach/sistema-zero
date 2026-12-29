import { expect, test } from 'bun:test'
import { buildPreviewDoc } from '../bootstrap'
import { preparePreviewPrelude, readPreviewPrelude } from '../executionPrelude'

test('uma cópia, um proxy ou um objeto do projeto não viram um início de execução preparado', () => {
  const prelude = preparePreviewPrelude('window.TRUSTED_PRELUDE = true;')
  expect(readPreviewPrelude(prelude)).toContain('TRUSTED_PRELUDE')
  expect(() => readPreviewPrelude({ ...prelude })).toThrow()
  let reads = 0
  const proxy = new Proxy(prelude, {
    get() {
      reads++
      throw new Error('leitura autoral')
    },
  })
  expect(() => buildPreviewDoc({ html: '', css: '', js: '', executionPrelude: proxy })).toThrow()
  expect(reads).toBe(0)
})

test('o início preparado é um clássico bloqueante antes dos HTML e scripts autorais', () => {
  const source = 'window.TRUSTED_PRELUDE = true;'
  const document = buildPreviewDoc({
    html: '<head><script>window.FIRST_AUTHOR_SCRIPT = true;</script></head><body></body>',
    css: '',
    js: 'window.MAIN_AUTHOR_SCRIPT = true;',
    extensionImports: { exemplo: 'https://esm.sh/exemplo@1.0.0' },
    executionPrelude: preparePreviewPrelude(source),
  })
  const scripts = [
    ...document.matchAll(
      /<script([^>]*src="data:text\/javascript;base64,([^"]+)"[^>]*)><\/script>/g,
    ),
  ]
  const values = scripts.map((script) => Buffer.from(script[2] ?? '', 'base64').toString('utf8'))
  const prepared = values.indexOf(source)
  expect(prepared).toBeGreaterThanOrEqual(0)
  expect(prepared).toBeLessThan(
    values.findIndex((script) => script.includes('FIRST_AUTHOR_SCRIPT')),
  )
  expect(prepared).toBeLessThan(values.findIndex((script) => script.includes('MAIN_AUTHOR_SCRIPT')))
  expect(scripts[prepared]?.[1]).not.toMatch(/module|defer|async|integrity/)
  expect(document.match(/script-src[^;]*/)?.[0]).not.toContain("'unsafe-inline'")
})
